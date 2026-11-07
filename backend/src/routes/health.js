import express from 'express';
import { getHealth, getDbHealth } from '../controllers/healthController.js';

const router = express.Router();

// GET /api/health  – API + DB connection status
router.get('/health', getHealth);

// GET /api/health/db  – Active database ping
router.get('/health/db', getDbHealth);

export default router;
