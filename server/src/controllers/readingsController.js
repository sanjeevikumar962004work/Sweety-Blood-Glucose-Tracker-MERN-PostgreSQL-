import { getDb } from '../db/index.js';
import {
  getTodayDateString,
  isValidDateString,
  parseTimezoneOffsetHeader,
} from '../utils/dateUtils.js';
import {
  formatDuplicateSlotError,
  MAX_READINGS_PER_DAY,
  validateReadingInput,
} from '../utils/validation.js';

export async function getReadings(req, res, next) {
  try {
    const userId = req.user.id;
    const rawDate = req.query.date !== undefined ? String(req.query.date).trim() : '';
    const rawStartDate = req.query.startDate !== undefined ? String(req.query.startDate).trim() : '';
    const rawEndDate = req.query.endDate !== undefined ? String(req.query.endDate).trim() : '';

    if (req.query.date !== undefined && !isValidDateString(rawDate)) {
      return res.status(400).json({ error: 'Please enter a valid date in YYYY-MM-DD format.' });
    }
    if (req.query.startDate !== undefined && !isValidDateString(rawStartDate)) {
      return res.status(400).json({ error: 'Please enter a valid startDate in YYYY-MM-DD format.' });
    }
    if (req.query.endDate !== undefined && !isValidDateString(rawEndDate)) {
      return res.status(400).json({ error: 'Please enter a valid endDate in YYYY-MM-DD format.' });
    }
    if (rawDate && (rawStartDate || rawEndDate)) {
      return res.status(400).json({
        error: 'Please provide either date or startDate/endDate, not both.',
      });
    }
    if (rawStartDate && rawEndDate && rawStartDate > rawEndDate) {
      return res.status(400).json({ error: 'startDate cannot be after endDate.' });
    }

    const rawPage = req.query.page !== undefined ? Number(req.query.page) : 1;
    const rawLimit = req.query.limit !== undefined ? Number(req.query.limit) : 20;

    if (!Number.isInteger(rawPage) || rawPage < 1) {
      return res.status(400).json({ error: 'Page must be a positive integer.' });
    }
    if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 100) {
      return res.status(400).json({ error: 'Limit must be an integer between 1 and 100.' });
    }

    const page = rawPage;
    const limit = rawLimit;
    const offset = (page - 1) * limit;
    const db = getDb();

    let whereClause = 'WHERE user_id = $1';
    const params = [userId];

    if (rawDate) {
      params.push(rawDate);
      whereClause += ` AND reading_date = $${params.length}`;
    } else {
      if (rawStartDate) {
        params.push(rawStartDate);
        whereClause += ` AND reading_date >= $${params.length}`;
      }
      if (rawEndDate) {
        params.push(rawEndDate);
        whereClause += ` AND reading_date <= $${params.length}`;
      }
    }

    const countQuery = `SELECT COUNT(*)::int AS total FROM glucose_readings ${whereClause}`;
    const countResult = await db.query(countQuery, params);
    const total = Number(countResult.rows[0]?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const dataParams = [...params, limit, offset];
    const dataQuery = `
      SELECT
        id,
        user_id,
        to_char(reading_date, 'YYYY-MM-DD') AS reading_date,
        slot,
        value,
        created_at,
        updated_at
      FROM glucose_readings
      ${whereClause}
      ORDER BY
        reading_date DESC,
        CASE slot
          WHEN 'Morning (fasting)' THEN 1
          WHEN 'After breakfast' THEN 2
          WHEN 'After lunch' THEN 3
          WHEN 'After dinner' THEN 4
          ELSE 5
        END ASC,
        id DESC
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}
    `;

    const result = await db.query(dataQuery, dataParams);

    return res.status(200).json({
      readings: result.rows,
      count: result.rows.length,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getReadingById(req, res, next) {
  try {
    const userId = req.user.id;
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const db = getDb();
    const result = await db.query(
      `SELECT
        id,
        user_id,
        to_char(reading_date, 'YYYY-MM-DD') AS reading_date,
        slot,
        value,
        created_at,
        updated_at
      FROM glucose_readings
      WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    return res.status(200).json({ reading: result.rows[0] });
  } catch (err) {
    return next(err);
  }
}

export async function createReading(req, res, next) {
  try {
    const userId = req.user.id;
    const tzOffset = parseTimezoneOffsetHeader(req.headers['x-timezone-offset']);
    const todayStr = getTodayDateString(tzOffset);

    // 1. Validate fields and values
    const validation = validateReadingInput(req.body, todayStr);
    if (!validation.valid) {
      return res.status(400).json({
        field: validation.field,
        error: validation.error,
      });
    }

    const { date, slot, value } = validation.data;
    const db = getDb();

    // Run inside a transaction with row lock on the user to prevent race conditions
    const result = await db.withTransaction(async (tx) => {
      await tx.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);

      const countCheck = await tx.query(
        `SELECT COUNT(*)::int AS count FROM glucose_readings
         WHERE user_id = $1 AND reading_date = $2`,
        [userId, date]
      );

      const totalReadings = Number(countCheck.rows[0]?.count || 0);
      if (totalReadings >= MAX_READINGS_PER_DAY) {
        return {
          errorStatus: 400,
          field: 'date',
          error: 'You can add only 4 readings per day.',
        };
      }

      const slotCheck = await tx.query(
        `SELECT id FROM glucose_readings
         WHERE user_id = $1 AND reading_date = $2 AND slot = $3`,
        [userId, date, slot]
      );

      if (slotCheck.rows.length > 0) {
        return {
          errorStatus: 409,
          field: 'slot',
          error: formatDuplicateSlotError(slot),
        };
      }

      const insertResult = await tx.query(
        `INSERT INTO glucose_readings (user_id, reading_date, slot, value)
         VALUES ($1, $2, $3, $4)
         RETURNING
           id,
           user_id,
           to_char(reading_date, 'YYYY-MM-DD') AS reading_date,
           slot,
           value,
           created_at,
           updated_at`,
        [userId, date, slot, value]
      );

      return { reading: insertResult.rows[0] };
    });

    if (result.errorStatus) {
      return res.status(result.errorStatus).json({
        field: result.field,
        error: result.error,
      });
    }

    return res.status(201).json({
      message: 'Reading recorded successfully.',
      reading: result.reading,
    });
  } catch (err) {
    if (err.code === '23505') {
      const slot = req.body?.slot || 'this';
      return res.status(409).json({
        field: 'slot',
        error: formatDuplicateSlotError(slot),
      });
    }
    if (err.code === 'P0001' || err.message?.includes('You can add only 4 readings per day.')) {
      return res.status(400).json({
        field: 'date',
        error: 'You can add only 4 readings per day.',
      });
    }
    return next(err);
  }
}

export async function updateReading(req, res, next) {
  try {
    const userId = req.user.id;
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const tzOffset = parseTimezoneOffsetHeader(req.headers['x-timezone-offset']);
    const todayStr = getTodayDateString(tzOffset);

    const validation = validateReadingInput(req.body, todayStr);
    if (!validation.valid) {
      return res.status(400).json({
        field: validation.field,
        error: validation.error,
      });
    }

    const { date, slot, value } = validation.data;
    const db = getDb();

    const result = await db.withTransaction(async (tx) => {
      await tx.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);

      const existingResult = await tx.query(
        `SELECT id, user_id, to_char(reading_date, 'YYYY-MM-DD') AS reading_date, slot, value
         FROM glucose_readings
         WHERE id = $1 AND user_id = $2`,
        [id, userId]
      );

      if (existingResult.rows.length === 0) {
        return { errorStatus: 404, error: 'Reading not found.' };
      }

      const existingReading = existingResult.rows[0];

      if (date !== existingReading.reading_date) {
        const countCheck = await tx.query(
          `SELECT COUNT(*)::int AS count FROM glucose_readings
           WHERE user_id = $1 AND reading_date = $2 AND id != $3`,
          [userId, date, id]
        );

        const totalOnNewDate = Number(countCheck.rows[0]?.count || 0);
        if (totalOnNewDate >= MAX_READINGS_PER_DAY) {
          return {
            errorStatus: 400,
            field: 'date',
            error: 'You can add only 4 readings per day.',
          };
        }
      }

      if (date !== existingReading.reading_date || slot !== existingReading.slot) {
        const duplicateCheck = await tx.query(
          `SELECT id FROM glucose_readings
           WHERE user_id = $1 AND reading_date = $2 AND slot = $3 AND id != $4`,
          [userId, date, slot, id]
        );

        if (duplicateCheck.rows.length > 0) {
          return {
            errorStatus: 409,
            field: 'slot',
            error: formatDuplicateSlotError(slot),
          };
        }
      }

      const updateResult = await tx.query(
        `UPDATE glucose_readings
         SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
         WHERE id = $4 AND user_id = $5
         RETURNING
           id,
           user_id,
           to_char(reading_date, 'YYYY-MM-DD') AS reading_date,
           slot,
           value,
           created_at,
           updated_at`,
        [date, slot, value, id, userId]
      );

      return { reading: updateResult.rows[0] };
    });

    if (result.errorStatus) {
      return res.status(result.errorStatus).json({
        ...(result.field ? { field: result.field } : {}),
        error: result.error,
      });
    }

    return res.status(200).json({
      message: 'Reading updated successfully.',
      reading: result.reading,
    });
  } catch (err) {
    if (err.code === '23505') {
      const slot = req.body?.slot || 'this';
      return res.status(409).json({
        field: 'slot',
        error: formatDuplicateSlotError(slot),
      });
    }
    if (err.code === 'P0001' || err.message?.includes('You can add only 4 readings per day.')) {
      return res.status(400).json({
        field: 'date',
        error: 'You can add only 4 readings per day.',
      });
    }
    return next(err);
  }
}

export async function deleteReading(req, res, next) {
  try {
    const userId = req.user.id;
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const db = getDb();
    const result = await db.query(
      'DELETE FROM glucose_readings WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    return res.status(200).json({
      message: 'Reading deleted successfully.',
      id,
    });
  } catch (err) {
    return next(err);
  }
}
