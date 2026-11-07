import mongoose from 'mongoose';
import {
  getPriceImpactDashboardData,
  simulateIngredientPriceChange,
  getAffectedRecipesForIngredient,
} from '../services/priceImpactService.js';
import Ingredient from '../models/Ingredient.js';

/**
 * GET /api/impact/summary
 * Returns comprehensive price impact analytics:
 * - ingredients with price changes
 * - total affected recipes
 * - average price change %
 * - total recipe cost increase
 * - recipes with largest cost increases
 * - monthly trends
 * - smart business insights
 */
export const getImpactSummary = async (req, res, next) => {
  try {
    const targetMargin = req.query.targetMargin ? parseFloat(req.query.targetMargin) : 70;
    const summary = await getPriceImpactDashboardData(targetMargin);

    res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/impact/simulate
 * Simulates a hypothetical ingredient price change across all referencing recipes
 * without writing anything to MongoDB.
 *
 * Request Body:
 * {
 *   "ingredientId": "6aeed...",
 *   "simulatedPrice": 400,
 *   "targetMargin": 70
 * }
 */
export const simulatePriceChange = async (req, res, next) => {
  try {
    const { ingredientId, simulatedPrice, targetMargin = 70 } = req.body;

    if (!ingredientId) {
      return res.status(400).json({
        success: false,
        message: 'Validation error: "ingredientId" is required for simulation.',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(ingredientId)) {
      return res.status(400).json({
        success: false,
        message: `Validation error: Invalid ingredient ID format "${ingredientId}".`,
      });
    }

    const price = Number(simulatedPrice);
    if (isNaN(price) || price < 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation error: "simulatedPrice" must be a non-negative number.',
      });
    }

    const margin = Number(targetMargin);
    if (isNaN(margin) || margin <= 0 || margin >= 100) {
      return res.status(400).json({
        success: false,
        message: 'Validation error: "targetMargin" must be strictly greater than 0 and less than 100.',
      });
    }

    const simulationResult = await simulateIngredientPriceChange(ingredientId, price, margin);

    res.status(200).json({
      success: true,
      data: simulationResult,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/impact/affected-recipes/:ingredientId
 * Returns all recipes referencing this ingredient with detailed before/after delta analysis.
 */
export const getAffectedRecipes = async (req, res, next) => {
  try {
    const { ingredientId } = req.params;
    const simulatedPrice = req.query.simulatedPrice ? parseFloat(req.query.simulatedPrice) : null;
    const targetMargin = req.query.targetMargin ? parseFloat(req.query.targetMargin) : 70;

    if (!mongoose.Types.ObjectId.isValid(ingredientId)) {
      return res.status(400).json({
        success: false,
        message: `Validation error: Invalid ingredient ID format "${ingredientId}".`,
      });
    }

    const ingredient = await Ingredient.findById(ingredientId);
    if (!ingredient) {
      return res.status(404).json({
        success: false,
        message: `Ingredient not found with ID: ${ingredientId}`,
      });
    }

    const affected = await getAffectedRecipesForIngredient(ingredientId, simulatedPrice, targetMargin);

    res.status(200).json({
      success: true,
      ingredient: {
        id: ingredient._id,
        name: ingredient.name,
        unit: ingredient.unit,
        currentPrice: ingredient.pricePerUnit,
        simulatedPrice: simulatedPrice !== null ? simulatedPrice : ingredient.pricePerUnit,
      },
      count: affected.length,
      data: affected,
    });
  } catch (err) {
    next(err);
  }
};

