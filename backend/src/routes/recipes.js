import express from 'express';
import {
  getRecipes,
  getRecipeById,
  createRecipe,
  updateRecipe,
  deleteRecipe,
  getRecipeSensitivity,
  getRecipeCostAnalysis,
  recalculateRecipe,
  getRecipeRecommendedPrice,
} from '../controllers/recipeController.js';
import { validate } from '../middleware/validate.js';
import { recipeSchema } from '../utils/validationSchemas.js';
import { requireAuth, authorize } from '../middleware/auth.js';

const router = express.Router();

// Private recipe formulations, cost structures & sensitivity: all require authentication
router.get('/', requireAuth, getRecipes);
router.post('/', requireAuth, authorize('admin', 'manager', 'chef'), validate(recipeSchema), createRecipe);
router.get('/:id', requireAuth, getRecipeById);
router.get('/:id/cost-analysis', requireAuth, getRecipeCostAnalysis);
router.post('/:id/recalculate', requireAuth, recalculateRecipe);
router.get('/:id/recommended-price', requireAuth, getRecipeRecommendedPrice);
router.get('/:id/sensitivity', requireAuth, getRecipeSensitivity);
router.put('/:id', requireAuth, authorize('admin', 'manager', 'chef'), validate(recipeSchema.partial()), updateRecipe);
router.delete('/:id', requireAuth, authorize('admin', 'manager'), deleteRecipe);

export default router;
