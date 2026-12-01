import { Router } from 'express';
import {
  createReading,
  deleteReading,
  getReadingById,
  getReadings,
  updateReading,
} from '../controllers/readingsController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// All reading routes require authentication
router.use(authenticateToken);

router.get('/', getReadings);
router.post('/', createReading);
router.get('/:id', getReadingById);
router.put('/:id', updateReading);
router.delete('/:id', deleteReading);

export default router;
