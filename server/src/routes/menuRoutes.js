import express from 'express';
import {
  getMenuItems,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getAddons,
} from '../controllers/menuController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/addons', protect, getAddons);
router.route('/').get(protect, getMenuItems).post(protect, createMenuItem);
router.route('/:id').put(protect, updateMenuItem).delete(protect, deleteMenuItem);

export default router;