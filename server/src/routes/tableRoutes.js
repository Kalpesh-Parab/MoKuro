import express from 'express';
import {
  getTables,
  syncTableItems,
  billAndMergeTables,
  getDiscountSetting,
  updateDiscountSetting,
} from '../controllers/tableController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getTables);
router.get('/discount-setting', protect, getDiscountSetting);
router.put('/discount-setting', protect, updateDiscountSetting);
router.post('/bill', protect, billAndMergeTables);
router.put('/:code/items', protect, syncTableItems);

export default router;
