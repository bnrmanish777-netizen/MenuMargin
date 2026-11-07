import express from 'express';
import {
  getIngredients,
  getIngredientById,
  createIngredient,
  updateIngredient,
  deleteIngredient,
  getIngredientPriceHistory,
  getAllPriceHistories,
} from '../controllers/ingredientController.js';
import { validate } from '../middleware/validate.js';
import { ingredientSchema } from '../utils/validationSchemas.js';
import { requireAuth, authorize } from '../middleware/auth.js';

const router = express.Router();

// Private ingredient inventory & wholesale costs: all require authentication
router.get('/', requireAuth, getIngredients);
router.get('/price-history', requireAuth, getAllPriceHistories);
router.post('/', requireAuth, authorize('admin', 'manager'), validate(ingredientSchema), createIngredient);
router.get('/:id', requireAuth, getIngredientById);
router.get('/:id/price-history', requireAuth, getIngredientPriceHistory);
router.put('/:id', requireAuth, authorize('admin', 'manager'), validate(ingredientSchema.partial()), updateIngredient);
router.delete('/:id', requireAuth, authorize('admin'), deleteIngredient);

export default router;
