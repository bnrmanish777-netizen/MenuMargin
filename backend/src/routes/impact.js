import express from 'express';
import {
  getImpactSummary,
  simulatePriceChange,
  getAffectedRecipes,
} from '../controllers/priceImpactController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Private wholesale sensitivity & impact simulation: requires valid authentication
router.get('/summary', requireAuth, getImpactSummary);
router.post('/simulate', requireAuth, simulatePriceChange);
router.get('/affected-recipes/:ingredientId', requireAuth, getAffectedRecipes);

export default router;
