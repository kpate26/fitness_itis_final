// import { Router } from 'express';
// import {
//   createExercise,
//   deleteExerciseById,
//   getExerciseById,
//   listExercises,
//   updateExerciseById,
// } from '../controllers/exerciseController.js';
// import { requireAuth, requireRole } from '../middleware/auth.js';

// const router = Router();

// // All exercise routes require login
// router.use(requireAuth);

// // Any authenticated user can list/read
// router.get('/', listExercises);
// router.get('/:id', getExerciseById);

// // Only trainers can create/update/delete
// router.post('/', requireRole('TRAINER'), createExercise);
// router.put('/:id', requireRole('TRAINER'), updateExerciseById);
// router.delete('/:id', requireRole('TRAINER'), deleteExerciseById);

// export default router;

import { Router } from 'express';
import { signup, login, me } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Public endpoints (no token required)
router.post('/signup', signup);
router.post('/login', login);

// Protected endpoint (token required)
router.get('/me', requireAuth, me);

export default router;