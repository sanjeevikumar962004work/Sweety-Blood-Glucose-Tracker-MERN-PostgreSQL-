import { getDb } from '../db/index.js';
import {
  getTodayDateString,
  isValidDateString,
  parseTimezoneOffsetHeader,
} from '../utils/dateUtils.js';
import { buildReportsPayload } from './reportsController.js';

export async function listAssignedPatients(req, res, next) {
  try {
    const doctorId = req.user.id;
    const db = getDb();

    const result = await db.query(
      `SELECT
         u.id,
         u.name,
         u.email,
         dpa.status,
         dpa.created_at AS assigned_at,
         CASE WHEN dpa.status = 'accepted' THEN COUNT(gr.id)::int ELSE 0 END AS total_readings,
         CASE WHEN dpa.status = 'accepted' THEN MAX(to_char(gr.reading_date, 'YYYY-MM-DD')) ELSE NULL END AS last_reading_date
       FROM doctor_patient_assignments dpa
       JOIN users u ON u.id = dpa.patient_id
       LEFT JOIN glucose_readings gr ON gr.user_id = u.id
       WHERE dpa.doctor_id = $1
       GROUP BY u.id, u.name, u.email, dpa.status, dpa.created_at
       ORDER BY dpa.status ASC, u.name ASC`,
      [doctorId]
    );

    return res.status(200).json({
      patients: result.rows,
    });
  } catch (err) {
    return next(err);
  }
}

export async function assignPatient(req, res, next) {
  try {
    const doctorId = req.user.id;
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid patient email address.' });
    }

    const db = getDb();
    const userResult = await db.query(
      'SELECT id, name, email, role FROM users WHERE email = $1',
      [email]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'No patient account found with this email.' });
    }

    const patient = userResult.rows[0];
    if (patient.id === doctorId || patient.role !== 'patient') {
      return res.status(400).json({ error: 'Only patient accounts can be assigned to a doctor.' });
    }

    const existing = await db.query(
      'SELECT id, status FROM doctor_patient_assignments WHERE doctor_id = $1 AND patient_id = $2',
      [doctorId, patient.id]
    );

    if (existing.rows.length > 0) {
      const msg =
        existing.rows[0].status === 'pending'
          ? 'An access request is already pending for this patient.'
          : 'This patient is already assigned to you.';
      return res.status(409).json({ error: msg });
    }

    const insertRes = await db.query(
      `INSERT INTO doctor_patient_assignments (doctor_id, patient_id, status)
       VALUES ($1, $2, 'pending')
       RETURNING status, created_at AS assigned_at`,
      [doctorId, patient.id]
    );

    return res.status(201).json({
      message: 'Access request sent. Waiting for patient approval.',
      patient: {
        id: patient.id,
        name: patient.name,
        email: patient.email,
        status: insertRes.rows[0].status,
        assigned_at: insertRes.rows[0].assigned_at,
      },
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'An access request already exists for this patient.' });
    }
    return next(err);
  }
}

export async function unassignPatient(req, res, next) {
  try {
    const doctorId = req.user.id;
    const patientId = Number(req.params.patientId);

    if (!Number.isInteger(patientId)) {
      return res.status(400).json({ error: 'Invalid patient ID.' });
    }

    const db = getDb();
    const result = await db.query(
      'DELETE FROM doctor_patient_assignments WHERE doctor_id = $1 AND patient_id = $2 RETURNING id',
      [doctorId, patientId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Patient assignment not found.' });
    }

    return res.status(200).json({
      message: 'Patient removed from your list.',
      patientId,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPatientReports(req, res, next) {
  try {
    const doctorId = req.user.id;
    const patientId = Number(req.params.patientId);

    if (!Number.isInteger(patientId)) {
      return res.status(400).json({ error: 'Invalid patient ID.' });
    }

    const tzOffset = parseTimezoneOffsetHeader(req.headers['x-timezone-offset']);
    const todayStr = getTodayDateString(tzOffset);
    const requestedDate = req.query.date ? String(req.query.date).trim() : todayStr;

    if (!isValidDateString(requestedDate)) {
      return res.status(400).json({
        error: 'Please enter a valid date in YYYY-MM-DD format.',
      });
    }

    const db = getDb();

    const assignmentCheck = await db.query(
      `SELECT u.id, u.name, u.email, dpa.status
       FROM doctor_patient_assignments dpa
       JOIN users u ON u.id = dpa.patient_id
       WHERE dpa.doctor_id = $1 AND dpa.patient_id = $2`,
      [doctorId, patientId]
    );

    if (assignmentCheck.rows.length === 0) {
      return res.status(403).json({
        error: "You are not assigned to view this patient's reports.",
      });
    }

    const assignment = assignmentCheck.rows[0];
    if (assignment.status !== 'accepted') {
      return res.status(403).json({
        error: 'Patient approval is required before viewing reports.',
      });
    }

    const reports = await buildReportsPayload(db, patientId, requestedDate);

    return res.status(200).json({
      patient: {
        id: assignment.id,
        name: assignment.name,
        email: assignment.email,
      },
      ...reports,
    });
  } catch (err) {
    return next(err);
  }
}
