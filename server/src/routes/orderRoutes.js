import express from 'express';
import {
  createOrder,
  getOrders,
  updateOrder,
  deleteOrder,
  downloadOrderReceiptPdf,
} from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/').get(protect, getOrders).post(protect, createOrder);
router.route('/:id').put(protect, updateOrder).delete(protect, deleteOrder);
router.get('/:id/receipt', protect, downloadOrderReceiptPdf);

export default router;
