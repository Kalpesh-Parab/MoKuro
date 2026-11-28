import dotenv from 'dotenv';
import connectDB from './config/db.js';
import app from './app.js';
import { initWhatsApp } from './services/whatsappService.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Mo-Kuro POS Server running on port ${PORT}`);
    initWhatsApp();
  });
};

startServer();