import { Router } from 'express';
import {
  listDoctorAccess,
  respondToDoctorRequest,
  revokeDoctorAccess,
} from '../controllers/patientController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken);
router.use(requireRole('patient'));

router.get('/doctors', listDoctorAccess);
router.patch('/doctors/:assignmentId', respondToDoctorRequest);
router.delete('/doctors/:assignmentId', revokeDoctorAccess);

export default router;
