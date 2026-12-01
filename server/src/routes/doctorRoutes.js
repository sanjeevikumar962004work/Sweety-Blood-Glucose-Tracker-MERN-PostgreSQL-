import { Router } from 'express';
import {
  assignPatient,
  getPatientReports,
  listAssignedPatients,
  unassignPatient,
} from '../controllers/doctorController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken);
router.use(requireRole('doctor'));

router.get('/patients', listAssignedPatients);
router.post('/patients', assignPatient);
router.delete('/patients/:patientId', unassignPatient);
router.get('/patients/:patientId/reports', getPatientReports);

export default router;
