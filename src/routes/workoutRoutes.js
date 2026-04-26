import { Router } from 'express';
import {
  createWorkout,
  deleteWorkout,
  getWorkoutById,
  listWorkouts,
  updateWorkout,
} from '../controllers/workoutController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// All workout routes require authentication (401 if no/invalid token)
router.use(requireAuth);

// Any authenticated user can read
router.get('/', listWorkouts);
router.get('/:id', getWorkoutById);

// Trainer-only write routes (403 if non-trainer)
router.post('/', requireRole('TRAINER'), createWorkout);
router.put('/:id', requireRole('TRAINER'), updateWorkout);
router.delete('/:id', requireRole('TRAINER'), deleteWorkout);

export default router;