import express from 'express';
import { getDashboardStats } from '../controllers/dashboardController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Private business metrics: requires valid authentication
router.get('/stats', requireAuth, getDashboardStats);

export default router;
