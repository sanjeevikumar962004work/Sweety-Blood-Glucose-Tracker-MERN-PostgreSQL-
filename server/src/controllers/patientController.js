import { getDb } from '../db/index.js';

export async function listDoctorAccess(req, res, next) {
  try {
    const patientId = req.user.id;
    const db = getDb();

    const result = await db.query(
      `SELECT
         dpa.id,
         dpa.doctor_id,
         u.name AS doctor_name,
         u.email AS doctor_email,
         dpa.status,
         dpa.created_at
       FROM doctor_patient_assignments dpa
       JOIN users u ON u.id = dpa.doctor_id
       WHERE dpa.patient_id = $1
       ORDER BY dpa.status DESC, dpa.created_at DESC`,
      [patientId]
    );

    return res.status(200).json({
      doctors: result.rows,
    });
  } catch (err) {
    return next(err);
  }
}

export async function respondToDoctorRequest(req, res, next) {
  try {
    const patientId = req.user.id;
    const assignmentId = Number(req.params.assignmentId);
    const action = typeof req.body?.action === 'string' ? req.body.action.trim().toLowerCase() : '';

    if (!Number.isInteger(assignmentId)) {
      return res.status(400).json({ error: 'Invalid assignment ID.' });
    }

    if (!['accept', 'decline'].includes(action)) {
      return res.status(400).json({ error: 'Action must be "accept" or "decline".' });
    }

    const db = getDb();

    if (action === 'decline') {
      const deleted = await db.query(
        'DELETE FROM doctor_patient_assignments WHERE id = $1 AND patient_id = $2 RETURNING id',
        [assignmentId, patientId]
      );

      if (deleted.rows.length === 0) {
        return res.status(404).json({ error: 'Doctor access request not found.' });
      }

      return res.status(200).json({
        message: 'Doctor access request declined.',
        assignmentId,
      });
    }

    const updated = await db.query(
      `UPDATE doctor_patient_assignments
       SET status = 'accepted'
       WHERE id = $1 AND patient_id = $2
       RETURNING id, doctor_id, patient_id, status, created_at`,
      [assignmentId, patientId]
    );

    if (updated.rows.length === 0) {
      return res.status(404).json({ error: 'Doctor access request not found.' });
    }

    return res.status(200).json({
      message: 'Doctor access approved.',
      assignment: updated.rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

export async function revokeDoctorAccess(req, res, next) {
  try {
    const patientId = req.user.id;
    const assignmentId = Number(req.params.assignmentId);

    if (!Number.isInteger(assignmentId)) {
      return res.status(400).json({ error: 'Invalid assignment ID.' });
    }

    const db = getDb();
    const deleted = await db.query(
      'DELETE FROM doctor_patient_assignments WHERE id = $1 AND patient_id = $2 RETURNING id',
      [assignmentId, patientId]
    );

    if (deleted.rows.length === 0) {
      return res.status(404).json({ error: 'Doctor access assignment not found.' });
    }

    return res.status(200).json({
      message: 'Doctor access revoked.',
      assignmentId,
    });
  } catch (err) {
    return next(err);
  }
}
