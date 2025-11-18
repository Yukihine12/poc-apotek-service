// src/index.js
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import allRoutes from './routes/index.js';
// Impor error handler
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Default Route
app.get('/', (req, res) => {
  res.json({ message: '🚀 API System Apoteker is Running!' });
});

// API Routes
app.use('/api', allRoutes);

// --- PASANG HANDLER DI SINI ---
// 404 Not Found Handler (jika rute tidak ada)
app.use(notFoundHandler);

// Global Error Handler (jika ada error di controller/handler)
app.use(errorHandler);
// ------------------------------

app.listen(PORT, () => {
  console.log(`🔥 Server berjalan di http://localhost:${PORT}`);
});