// import { Router } from 'express';
// import { createExercise, listExercises } from '../controllers/exerciseController.js';
// import { requireAuth, requireRole } from '../middleware/auth.js';

// const router = Router();

// // All exercise endpoints require authentication
// router.use(requireAuth);

// // Any authenticated user can list
// router.get('/', listExercises);

// // Only trainer can create
// router.post('/', requireRole('TRAINER'), createExercise);

// export default router;

import { Router } from 'express';
import {
  createExercise,
  deleteExerciseById,
  getExerciseById,
  listExercises,
  updateExerciseById,
} from '../controllers/exerciseController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// All exercise endpoints require login
router.use(requireAuth);

// Any authenticated user can list/read
router.get('/', listExercises);
router.get('/:id', getExerciseById);

// Only trainers can create/update/delete
router.post('/', requireRole('TRAINER'), createExercise);
router.put('/:id', requireRole('TRAINER'), updateExerciseById);
router.delete('/:id', requireRole('TRAINER'), deleteExerciseById);

export default router;