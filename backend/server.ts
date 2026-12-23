import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env.local if present
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const normalizeOrigin = (url?: string) => url?.replace(/\/+$/, '');
const allowedOrigins = [
  normalizeOrigin(process.env.FRONTEND_URL),
  normalizeOrigin(process.env.NEXTAUTH_URL),
  'http://localhost:3000',
].filter(Boolean) as string[];

// Middleware
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(normalizeOrigin(origin) || '')) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json());

import { connectToDatabase } from './config/mongodb';
import './models/User';
import './models/GameSession';
import './models/Leaderboard';

connectToDatabase().catch((err) => {
  console.error('Initial MongoDB connection failed:', err?.message || err);
});

// API Routes
import gameRoutes from './routes/game.routes';
import leaderboardRoutes from './routes/leaderboard.routes';

app.use('/api/game', gameRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    message: 'API is running',
    dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Express server running on 0.0.0.0:${PORT}`);
});
