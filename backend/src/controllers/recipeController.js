import mongoose from 'mongoose';
import Recipe from '../models/Recipe.js';
import Ingredient from '../models/Ingredient.js';
import {
  calculateRecipeFinancials,
  analyzeIngredientSensitivity,
  calculateRecommendedSellingPrice,
} from '../services/recipeCalculationService.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Validates that an array of recipe ingredient items reference existing Ingredient documents.
 * Throws an error or returns missing IDs.
 */
async function validateIngredientReferences(ingredientsArray) {
  const ingredientIds = [
    ...new Set(ingredientsArray.map((item) => item.ingredient.toString())),
  ];

  const foundDocs = await Ingredient.find({
    _id: { $in: ingredientIds },
  }).select('_id name');

  const foundIds = new Set(foundDocs.map((doc) => doc._id.toString()));
  const missingIds = ingredientIds.filter((id) => !foundIds.has(id));

  return { isValid: missingIds.length === 0, missingIds, foundDocs };
}

/**
 * GET /api/recipes
 * Supports pagination, search (?search=fried), and category filter (?category=Main Course).
 */
export const getRecipes = async (req, res, next) => {
  try {
    const { search, category, page = 1, limit = 20, sort = 'createdAt' } = req.query;

    const query = {};

    if (search && search.trim()) {
      query.name = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    if (category && category.trim() && category !== 'All') {
      query.category = category.trim();
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [totalRecords, recipes] = await Promise.all([
      Recipe.countDocuments(query),
      Recipe.find(query)
        .populate('ingredients.ingredient')
        .sort({ [sort]: -1 })
        .skip(skip)
        .limit(limitNum),
    ]);

    const enrichedRecipes = recipes.map((r) => calculateRecipeFinancials(r));
    const totalPages = Math.ceil(totalRecords / limitNum) || 1;

    res.status(200).json({
      success: true,
      count: enrichedRecipes.length,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalRecords,
        totalPages,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
      },
      data: enrichedRecipes,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/recipes/:id
 * Retrieves a single recipe populated with ingredient details and calculated financials.
 */
export const getRecipeById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid recipe ID format: "${id}". Must be a 24-character hexadecimal string.`,
      });
    }

    const recipe = await Recipe.findById(id).populate('ingredients.ingredient');
    if (!recipe) {
      return res.status(404).json({
        success: false,
        message: `Recipe not found with ID: ${id}`,
      });
    }

    const financials = calculateRecipeFinancials(recipe);

    res.status(200).json({
      success: true,
      data: financials,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/recipes
 * Creates a new recipe after verifying that all referenced ingredients exist.
 */
export const createRecipe = async (req, res, next) => {
  try {
    const trimmedName = req.body.name.trim();

    // Check duplicate recipe name
    const existing = await Recipe.findOne({
      name: { $regex: `^${escapeRegex(trimmedName)}$`, $options: 'i' },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `A recipe with name "${trimmedName}" already exists (ID: ${existing._id}).`,
      });
    }

    // Verify all ingredient references exist in DB
    const refCheck = await validateIngredientReferences(req.body.ingredients);
    if (!refCheck.isValid) {
      return res.status(400).json({
        success: false,
        message: `Validation failed: One or more referenced ingredients do not exist in the database.`,
        missingIngredientIds: refCheck.missingIds,
      });
    }

    const newRecipe = await Recipe.create({
      ...req.body,
      name: trimmedName,
      createdBy: req.user ? req.user._id : null,
    });

    // Populate and compute immediate financials
    const populated = await Recipe.findById(newRecipe._id).populate('ingredients.ingredient');
    const enriched = calculateRecipeFinancials(populated);

    res.status(201).json({
      success: true,
      message: `Recipe "${newRecipe.name}" created successfully`,
      data: enriched,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/recipes/:id
 * Updates a recipe and recalculates financial figures dynamically.
 */
export const updateRecipe = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid recipe ID format: "${id}".`,
      });
    }

    const recipe = await Recipe.findById(id);
    if (!recipe) {
      return res.status(404).json({
        success: false,
        message: `Recipe not found with ID: ${id}`,
      });
    }

    // Ownership check: If caller is a chef, they can only edit their own recipes
    if (
      req.user &&
      req.user.role === 'chef' &&
      recipe.createdBy &&
      !recipe.createdBy.equals(req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You are not authorized to modify recipes created by another user.',
      });
    }

    // Check duplicate name if changing
    if (req.body.name) {
      const trimmedName = req.body.name.trim();
      const duplicate = await Recipe.findOne({
        name: { $regex: `^${escapeRegex(trimmedName)}$`, $options: 'i' },
        _id: { $ne: id },
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: `Another recipe with name "${trimmedName}" already exists.`,
        });
      }
      req.body.name = trimmedName;
    }

    // If ingredients are updated, verify all exist
    if (req.body.ingredients) {
      const refCheck = await validateIngredientReferences(req.body.ingredients);
      if (!refCheck.isValid) {
        return res.status(400).json({
          success: false,
          message: `Validation failed: Missing ingredient references.`,
          missingIngredientIds: refCheck.missingIds,
        });
      }
    }

    const updated = await Recipe.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    }).populate('ingredients.ingredient');

    const enriched = calculateRecipeFinancials(updated);

    res.status(200).json({
      success: true,
      message: `Recipe "${updated.name}" updated successfully`,
      data: enriched,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/recipes/:id
 * Deletes a recipe by ID.
 */
export const deleteRecipe = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid recipe ID format: "${id}".`,
      });
    }

    const recipe = await Recipe.findById(id);
    if (!recipe) {
      return res.status(404).json({
        success: false,
        message: `Recipe not found with ID: ${id}`,
      });
    }

    // Ownership check: If caller is a chef, they can only edit their own recipes
    if (
      req.user &&
      req.user.role === 'chef' &&
      recipe.createdBy &&
      !recipe.createdBy.equals(req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You are not authorized to modify recipes created by another user.',
      });
    }

    await Recipe.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: `Recipe "${recipe.name}" deleted successfully.`,
      deletedId: id,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/recipes/:id/sensitivity
 * Performs an ingredient price sensitivity analysis for this recipe.
 */
export const getRecipeSensitivity = async (req, res, next) => {
  try {
    const { id } = req.params;
    const targetMargin = parseFloat(req.query.targetMargin) || 70;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid recipe ID format: "${id}".`,
      });
    }

    const recipe = await Recipe.findById(id).populate('ingredients.ingredient');
    if (!recipe) {
      return res.status(404).json({
        success: false,
        message: `Recipe not found with ID: ${id}`,
      });
    }

    const sensitivityData = analyzeIngredientSensitivity(recipe, targetMargin);

    res.status(200).json({
      success: true,
      data: sensitivityData,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/recipes/:id/cost-analysis
 * Returns comprehensive cost breakdown, ingredient conversions, margin metrics,
 * warnings, and target selling price recommendations.
 */
export const getRecipeCostAnalysis = async (req, res, next) => {
  try {
    const { id } = req.params;
    const targetMargin = req.query.targetMargin ? parseFloat(req.query.targetMargin) : 70;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid recipe ID format: "${id}".`,
      });
    }

    if (isNaN(targetMargin) || targetMargin <= 0 || targetMargin >= 100) {
      return res.status(400).json({
        success: false,
        message: `Invalid target margin "${req.query.targetMargin}". Target margin must be a number strictly between 0 and 100.`,
      });
    }

    const recipe = await Recipe.findById(id).populate('ingredients.ingredient');
    if (!recipe) {
      return res.status(404).json({
        success: false,
        message: `Recipe not found with ID: ${id}`,
      });
    }

    const analysis = calculateRecipeFinancials(recipe, {}, targetMargin);

    res.status(200).json({
      success: true,
      data: {
        recipeId: analysis._id,
        recipeName: analysis.name,
        category: analysis.category,
        servings: analysis.servings,
        sellingPrice: analysis.sellingPrice,
        totalCost: analysis.totalCost,
        costPerServing: analysis.costPerServing,
        grossProfit: analysis.grossProfit,
        grossMarginPercent: analysis.grossMarginPercent,
        foodCostPercent: analysis.foodCostPercent,
        isProfitable: analysis.isProfitable,
        warnings: analysis.warnings,
        recommendedPrice: analysis.recommendedPrice,
        ingredientBreakdown: analysis.ingredientBreakdown,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/recipes/:id/recalculate
 * Forces a fresh recalculation of recipe financials by reading the latest
 * ingredient market prices directly from MongoDB, ensuring zero stale data.
 */
export const recalculateRecipe = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid recipe ID format: "${id}".`,
      });
    }

    const recipe = await Recipe.findById(id).populate('ingredients.ingredient');
    if (!recipe) {
      return res.status(404).json({
        success: false,
        message: `Recipe not found with ID: ${id}`,
      });
    }

    const targetMargin = req.body?.targetMargin ? parseFloat(req.body.targetMargin) : 70;
    const freshFinancials = calculateRecipeFinancials(recipe, {}, targetMargin);

    res.status(200).json({
      success: true,
      message: `Recipe "${recipe.name}" successfully recalculated with current market ingredient prices.`,
      data: freshFinancials,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/recipes/:id/recommended-price?targetMargin=60
 * Computes the recommended menu selling price required to achieve a given target gross margin.
 */
export const getRecipeRecommendedPrice = async (req, res, next) => {
  try {
    const { id } = req.params;
    const targetMargin = req.query.targetMargin ? parseFloat(req.query.targetMargin) : 70;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid recipe ID format: "${id}".`,
      });
    }

    if (isNaN(targetMargin) || targetMargin <= 0 || targetMargin >= 100) {
      return res.status(400).json({
        success: false,
        message: `Invalid target margin "${req.query.targetMargin}". Target margin must be greater than 0 and less than 100.`,
      });
    }

    const recipe = await Recipe.findById(id).populate('ingredients.ingredient');
    if (!recipe) {
      return res.status(404).json({
        success: false,
        message: `Recipe not found with ID: ${id}`,
      });
    }

    const financials = calculateRecipeFinancials(recipe);
    const recommendation = calculateRecommendedSellingPrice(financials.costPerServing, targetMargin);

    const priceAdjustmentNeeded = Number((recommendation.recommendedSellingPrice - recipe.sellingPrice).toFixed(2));

    res.status(200).json({
      success: true,
      data: {
        recipeId: recipe._id,
        recipeName: recipe.name,
        servings: recipe.servings,
        costPerServing: financials.costPerServing,
        currentSellingPrice: recipe.sellingPrice,
        currentGrossMarginPercent: financials.grossMarginPercent,
        currentFoodCostPercent: financials.foodCostPercent,
        targetMarginPercent: targetMargin,
        recommendedSellingPrice: recommendation.recommendedSellingPrice,
        resultingProfit: recommendation.resultingProfit,
        resultingMarginPercent: recommendation.resultingMarginPercent,
        priceAdjustmentNeeded,
      },
    });
  } catch (err) {
    next(err);
  }
};
