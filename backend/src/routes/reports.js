import express from 'express';
import {
  getProfitabilityReport,
  getSalesReport,
} from '../controllers/reportController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/profitability', requireAuth, getProfitabilityReport);
router.get('/sales', requireAuth, getSalesReport);

export default router;
