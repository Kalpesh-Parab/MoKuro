import express from 'express';
import { getCustomers, broadcastOffer } from '../controllers/customerController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getCustomers);
router.post('/broadcast', protect, broadcastOffer);

export default router;