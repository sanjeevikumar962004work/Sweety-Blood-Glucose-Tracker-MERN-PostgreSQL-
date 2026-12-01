import { getDb } from '../db/index.js';
import {
  getReportDateRanges,
  getTodayDateString,
  isValidDateString,
  parseTimezoneOffsetHeader,
} from '../utils/dateUtils.js';

async function calculateStats(db, userId, startDate, endDate) {
  const result = await db.query(
    `SELECT
       COUNT(*)::int AS count,
       MAX(value)::int AS highest,
       MIN(value)::int AS lowest,
       ROUND(AVG(value)::numeric, 1)::float AS average
     FROM glucose_readings
     WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3`,
    [userId, startDate, endDate]
  );

  const row = result.rows[0] || {};
  const count = Number(row.count) || 0;

  if (count === 0) {
    return {
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    };
  }

  return {
    count,
    highest: row.highest !== null ? Number(row.highest) : null,
    lowest: row.lowest !== null ? Number(row.lowest) : null,
    average: row.average !== null ? Number(row.average) : null,
  };
}

/**
 * Builds daily, month-to-date, monthly reports, and chronological month chart series for a given user.
 */
export async function buildReportsPayload(db, userId, requestedDate) {
  const ranges = getReportDateRanges(requestedDate);
  const [year, month] = requestedDate.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthStart = `${year}-${String(month).padStart(2, '0')}-01`;
  const monthEnd = `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;

  const [dailyStats, mtdStats, monthlyStats, dailyReadingsResult, monthSeriesResult] =
    await Promise.all([
      calculateStats(db, userId, ranges.daily.start, ranges.daily.end),
      calculateStats(db, userId, ranges.monthToDate.start, ranges.monthToDate.end),
      calculateStats(db, userId, ranges.monthly.start, ranges.monthly.end),
      db.query(
        `SELECT
           id,
           user_id,
           to_char(reading_date, 'YYYY-MM-DD') AS reading_date,
           slot,
           value,
           created_at,
           updated_at
         FROM glucose_readings
         WHERE user_id = $1 AND reading_date = $2
         ORDER BY
           CASE slot
             WHEN 'Morning (fasting)' THEN 1
             WHEN 'After breakfast' THEN 2
             WHEN 'After lunch' THEN 3
             WHEN 'After dinner' THEN 4
             ELSE 5
           END ASC,
           id ASC`,
        [userId, requestedDate]
      ),
      db.query(
        `SELECT
           id,
           to_char(reading_date, 'YYYY-MM-DD') AS reading_date,
           slot,
           value
         FROM glucose_readings
         WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3
         ORDER BY
           reading_date ASC,
           CASE slot
             WHEN 'Morning (fasting)' THEN 1
             WHEN 'After breakfast' THEN 2
             WHEN 'After lunch' THEN 3
             WHEN 'After dinner' THEN 4
             ELSE 5
           END ASC`,
        [userId, monthStart, monthEnd]
      ),
    ]);

  return {
    selectedDate: requestedDate,
    daily: {
      ...dailyStats,
      startDate: ranges.daily.start,
      endDate: ranges.daily.end,
      dateRange: ranges.daily.label,
      readings: dailyReadingsResult.rows,
    },
    monthToDate: {
      ...mtdStats,
      startDate: ranges.monthToDate.start,
      endDate: ranges.monthToDate.end,
      dateRange: ranges.monthToDate.label,
    },
    monthly: {
      ...monthlyStats,
      startDate: ranges.monthly.start,
      endDate: ranges.monthly.end,
      dateRange: ranges.monthly.label,
    },
    monthlySeries: monthSeriesResult.rows,
  };
}

export async function getReports(req, res, next) {
  try {
    const userId = req.user.id;
    const tzOffset = parseTimezoneOffsetHeader(req.headers['x-timezone-offset']);
    const todayStr = getTodayDateString(tzOffset);

    const requestedDate = req.query.date ? String(req.query.date).trim() : todayStr;

    if (!isValidDateString(requestedDate)) {
      return res.status(400).json({
        error: 'Please enter a valid date in YYYY-MM-DD format.',
      });
    }

    const db = getDb();
    const payload = await buildReportsPayload(db, userId, requestedDate);

    return res.status(200).json(payload);
  } catch (err) {
    return next(err);
  }
}
