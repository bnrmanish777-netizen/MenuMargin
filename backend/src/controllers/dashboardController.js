import Ingredient from '../models/Ingredient.js';
import Recipe from '../models/Recipe.js';
import { calculateDashboardSummary } from '../services/calculationService.js';

/**
 * GET /api/dashboard/stats
 * Aggregates live metrics from the database for the dashboard.
 */
export const getDashboardStats = async (_req, res, next) => {
  try {
    const [recipes, ingredients] = await Promise.all([
      Recipe.find().populate('ingredients.ingredient').sort({ createdAt: -1 }),
      Ingredient.find().sort({ createdAt: -1 }),
    ]);

    const summary = calculateDashboardSummary(recipes, ingredients);

    // Return the summary metrics, recent recipes (top 4), and sample ingredients
    res.status(200).json({
      success: true,
      data: {
        totalRecipes: summary.totalRecipes,
        totalIngredients: summary.totalIngredients,
        avgGrossMargin: summary.avgGrossMargin,
        avgCostPerServing: summary.avgCostPerServing,
        recentRecipes: (summary.evaluatedRecipes || []).slice(0, 4),
        sampleIngredients: ingredients.slice(0, 8),
      },
    });
  } catch (err) {
    next(err);
  }
};

