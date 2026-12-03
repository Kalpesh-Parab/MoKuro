import express from 'express';
import {
  getUsers,
  createCaptain,
  toggleUserAccess,
  getAuditLogs,
} from '../controllers/userController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router
  .route('/')
  .get(protect, adminOnly, getUsers)
  .post(protect, adminOnly, createCaptain);
router.patch('/:id/toggle', protect, adminOnly, toggleUserAccess);
router.get('/audit-logs', protect, adminOnly, getAuditLogs);

export default router;
