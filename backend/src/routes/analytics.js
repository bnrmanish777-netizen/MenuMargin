import express from 'express';
import {
  getOverview,
  getProfitability,
  getSales,
  getMenuEngineering,
  getIngredientSpending,
  getTrends,
} from '../controllers/analyticsController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Private executive analytics, BCG matrix & trends: all require authentication
router.get('/overview', requireAuth, getOverview);
router.get('/profitability', requireAuth, getProfitability);
router.get('/sales', requireAuth, getSales);
router.get('/menu-engineering', requireAuth, getMenuEngineering);
router.get('/ingredients', requireAuth, getIngredientSpending);
router.get('/trends', requireAuth, getTrends);

export default router;
