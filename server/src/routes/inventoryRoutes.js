import express from 'express';
import {
  getIngredients,
  createIngredient,
  restockIngredient,
  deleteIngredient,
} from '../controllers/inventoryController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/').get(protect, getIngredients).post(protect, createIngredient);
router.patch('/:id/restock', protect, restockIngredient);
router.delete('/:id', protect, deleteIngredient);

export default router;