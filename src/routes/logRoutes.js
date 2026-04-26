import { Router } from 'express';
import {
  createLog,
  deleteLogById,
  getLogById,
  listLogs,
  updateLogById,
} from '../controllers/logController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// All logs routes require auth
router.use(requireAuth);

// Logs are USER-only in this design
router.use(requireRole('USER'));

router.post('/', createLog);
router.get('/', listLogs);
router.get('/:id', getLogById);
router.put('/:id', updateLogById);
router.delete('/:id', deleteLogById);

export default router;