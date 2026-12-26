import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import menuRoutes from './routes/menuRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import userRoutes from './routes/userRoutes.js';
import tableRoutes from './routes/tableRoutes.js';
import { getWhatsAppStatus, logoutWhatsApp } from './services/whatsappService.js';
import { protect } from './middleware/authMiddleware.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    cafe: 'Mo-Kuro Specialty Coffee',
    whatsapp: getWhatsAppStatus(),
  });
});
app.get('/api/whatsapp/status', protect, (req, res) => {
  res.json(getWhatsAppStatus());
});

app.post('/api/whatsapp/logout', protect, async (req, res) => {
  await logoutWhatsApp();
  res.json({ message: 'WhatsApp disconnected. Generating fresh QR...' });
});

app.use('/api/auth', authRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tables', tableRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;