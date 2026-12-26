import express from 'express';
import {
  getTables,
  addItemsToTable,
  removeTableItem,
  billAndMergeTables,
} from '../controllers/tableController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getTables);
router.post('/bill', protect, billAndMergeTables);
router.post('/:code/items', protect, addItemsToTable);
router.delete('/:code/items/:itemIndex', protect, removeTableItem);

export default router;
