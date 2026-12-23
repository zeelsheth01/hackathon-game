import express from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import {
  verifyRepo,
  linkRepo,
  getActiveSession,
  scoreGame,
} from '../controllers/game.controller';

const router = express.Router();

router.post('/verify-repo', verifyRepo);
router.get('/session', authMiddleware, getActiveSession);
router.post('/link-repo', authMiddleware, linkRepo);
router.post('/score', authMiddleware, scoreGame);

export default router;
