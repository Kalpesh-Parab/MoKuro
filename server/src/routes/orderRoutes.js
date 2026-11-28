import express from 'express';
import { createOrder, downloadOrderReceiptPdf, getOrders } from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/').get(protect, getOrders).post(protect, createOrder);
router.get('/:id/receipt', protect, downloadOrderReceiptPdf);

export default router;