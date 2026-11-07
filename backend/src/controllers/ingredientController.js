import mongoose from 'mongoose';
import Ingredient from '../models/Ingredient.js';
import Recipe from '../models/Recipe.js';
import PriceHistory from '../models/PriceHistory.js';
import { calculateRecipeFinancials } from '../services/recipeCalculationService.js';
import { recordPriceChange } from '../services/priceImpactService.js';

// Escape user inputs before embedding into RegExp
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * GET /api/ingredients
 * Supports pagination (?page=1&limit=10), search (?search=rice), and category filter (?category=Grains).
 */
export const getIngredients = async (req, res, next) => {
  try {
    const { search, category, page = 1, limit = 20, sort = 'name' } = req.query;

    const query = {};

    if (search && search.trim()) {
      query.name = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    if (category && category.trim() && category !== 'All') {
      query.category = category.trim();
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(1000, parseInt(limit, 10) || 200));
    const skip = (pageNum - 1) * limitNum;

    const [totalRecords, ingredients] = await Promise.all([
      Ingredient.countDocuments(query),
      Ingredient.find(query)
        .sort({ [sort]: 1 })
        .skip(skip)
        .limit(limitNum),
    ]);

    const totalPages = Math.ceil(totalRecords / limitNum) || 1;

    res.status(200).json({
      success: true,
      count: ingredients.length,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalRecords,
        totalPages,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
      },
      data: ingredients,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/ingredients/:id
 * Retrieves a single ingredient by its MongoDB ID.
 */
export const getIngredientById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid ingredient ID format: "${id}". Must be a 24-character hexadecimal string.`,
      });
    }

    const ingredient = await Ingredient.findById(id);
    if (!ingredient) {
      return res.status(404).json({
        success: false,
        message: `Ingredient not found with ID: ${id}`,
      });
    }

    res.status(200).json({
      success: true,
      data: ingredient,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/ingredients
 * Creates a new ingredient after checking for duplicate names.
 */
export const createIngredient = async (req, res, next) => {
  try {
    const trimmedName = req.body.name.trim();

    const existing = await Ingredient.findOne({
      name: { $regex: `^${escapeRegex(trimmedName)}$`, $options: 'i' },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `An ingredient with name "${trimmedName}" already exists (ID: ${existing._id}).`,
      });
    }

    const ingredient = await Ingredient.create({
      ...req.body,
      name: trimmedName,
    });

    res.status(201).json({
      success: true,
      message: `Ingredient "${ingredient.name}" created successfully`,
      data: ingredient,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/ingredients/:id
 * Updates an ingredient and handles duplicate name checks.
 */
export const updateIngredient = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid ingredient ID format: "${id}".`,
      });
    }

    const ingredient = await Ingredient.findById(id);
    if (!ingredient) {
      return res.status(404).json({
        success: false,
        message: `Ingredient not found with ID: ${id}`,
      });
    }

    if (req.body.name) {
      const trimmedName = req.body.name.trim();
      const duplicate = await Ingredient.findOne({
        name: { $regex: `^${escapeRegex(trimmedName)}$`, $options: 'i' },
        _id: { $ne: id },
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: `Another ingredient with name "${trimmedName}" already exists (ID: ${duplicate._id}).`,
        });
      }
      req.body.name = trimmedName;
    }

    // Step 6: Price History Tracking
    // If pricePerUnit has changed, record an immutable price history log entry
    let priceHistoryRecord = null;
    if (
      req.body.pricePerUnit !== undefined &&
      Number(req.body.pricePerUnit) !== ingredient.pricePerUnit
    ) {
      priceHistoryRecord = await recordPriceChange({
        ingredientId: id,
        ingredientName: req.body.name ? req.body.name.trim() : ingredient.name,
        unit: req.body.unit || ingredient.unit,
        previousPrice: ingredient.pricePerUnit,
        newPrice: Number(req.body.pricePerUnit),
        supplier: req.body.supplier || ingredient.supplier,
        reason: req.body.priceChangeReason || 'Market Price Fluctuation',
      });
    }

    const updated = await Ingredient.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });

    // Automatically detect and recalculate all recipes affected by this ingredient price change
    let affectedRecipes = [];
    if (req.body.pricePerUnit !== undefined || req.body.unit !== undefined) {
      const recipes = await Recipe.find({ 'ingredients.ingredient': id }).populate('ingredients.ingredient');
      affectedRecipes = recipes.map((r) => {
        const financials = calculateRecipeFinancials(r);
        return {
          recipeId: r._id,
          name: r.name,
          newCostPerServing: financials.costPerServing,
          newGrossMarginPercent: financials.grossMarginPercent,
        };
      });
    }

    res.status(200).json({
      success: true,
      message: `Ingredient "${updated.name}" updated successfully`,
      data: updated,
      priceHistoryLogged: Boolean(priceHistoryRecord),
      priceHistory: priceHistoryRecord,
      affectedRecipesCount: affectedRecipes.length,
      affectedRecipes,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/ingredients/:id
 * Deletes an ingredient, protecting against foreign key violation (HTTP 409 Conflict)
 * if any active recipe references it.
 */
export const deleteIngredient = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid ingredient ID format: "${id}".`,
      });
    }

    const ingredient = await Ingredient.findById(id);
    if (!ingredient) {
      return res.status(404).json({
        success: false,
        message: `Ingredient not found with ID: ${id}`,
      });
    }

    // Check if any recipe currently uses this ingredient
    const referencingRecipes = await Recipe.find({
      'ingredients.ingredient': id,
    }).select('name');

    if (referencingRecipes.length > 0) {
      const names = referencingRecipes.map((r) => `"${r.name}"`).join(', ');
      return res.status(409).json({
        success: false,
        message: `Conflict: Cannot delete ingredient "${ingredient.name}" because it is actively referenced in ${referencingRecipes.length} recipe(s): ${names}. Remove or replace it in those recipes before deleting.`,
        referencingRecipes: referencingRecipes.map((r) => ({ id: r._id, name: r.name })),
      });
    }

    await Ingredient.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: `Ingredient "${ingredient.name}" deleted successfully.`,
      deletedId: id,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/ingredients/:id/price-history
 * Retrieves chronological price changes recorded for a single ingredient.
 */
export const getIngredientPriceHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid ingredient ID format: "${id}".`,
      });
    }

    const ingredient = await Ingredient.findById(id);
    if (!ingredient) {
      return res.status(404).json({
        success: false,
        message: `Ingredient not found with ID: ${id}`,
      });
    }

    const history = await PriceHistory.find({ ingredient: id }).sort({ effectiveDate: -1 });

    res.status(200).json({
      success: true,
      count: history.length,
      ingredient: {
        id: ingredient._id,
        name: ingredient.name,
        unit: ingredient.unit,
        currentPrice: ingredient.pricePerUnit,
      },
      data: history,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/ingredients/price-history
 * Retrieves recent price history logs across all pantry items.
 */
export const getAllPriceHistories = async (req, res, next) => {
  try {
    const limit = Math.max(1, Math.min(200, parseInt(req.query.limit, 10) || 50));
    const history = await PriceHistory.find().sort({ effectiveDate: -1 }).limit(limit);

    res.status(200).json({
      success: true,
      count: history.length,
      data: history,
    });
  } catch (err) {
    next(err);
  }
};
