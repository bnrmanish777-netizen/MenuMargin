import mongoose from 'mongoose';
import PriceHistory from '../models/PriceHistory.js';
import Ingredient from '../models/Ingredient.js';
import Recipe from '../models/Recipe.js';
import {
  calculateRecipeFinancials,
  calculateRecommendedSellingPrice,
} from './recipeCalculationService.js';

/**
 * Price Impact & Historical Analytics Service for MenuMargin.
 *
 * Responsibilities:
 * 1. Log immutable price history records when ingredient prices fluctuate.
 * 2. Analyze all recipes affected by ingredient price adjustments.
 * 3. Simulate price changes without database mutation (pure memory calculations).
 * 4. Generate structured smart business insights and historical trend data.
 */

/**
 * Records an immutable price history log entry in MongoDB.
 */
export async function recordPriceChange({
  ingredientId,
  ingredientName,
  unit,
  previousPrice,
  newPrice,
  supplier = 'Local Market',
  reason = 'Market Price Fluctuation',
  effectiveDate = new Date(),
}) {
  const prev = Number(previousPrice);
  const next = Number(newPrice);

  if (isNaN(prev) || isNaN(next) || prev < 0 || next < 0) {
    throw new Error('Previous and new prices must be valid non-negative numbers.');
  }

  // Only log if there is an actual price difference
  if (prev === next) {
    return null;
  }

  const priceDifference = Number((next - prev).toFixed(2));
  const percentageChange = prev > 0 ? Number((((next - prev) / prev) * 100).toFixed(2)) : 0;

  const historyRecord = await PriceHistory.create({
    ingredient: ingredientId,
    ingredientName,
    unit,
    previousPrice: prev,
    newPrice: next,
    priceDifference,
    percentageChange,
    supplier: supplier || 'Local Market',
    reason,
    effectiveDate,
  });

  return historyRecord;
}

/**
 * Identifies and recalculates all recipes referencing an ingredient.
 * Supports simulation overrides to calculate financial impacts without persisting changes.
 *
 * @param {string|ObjectId} ingredientId - MongoDB ID of the ingredient
 * @param {number|null} simulatedPrice - Optional simulated price override
 * @param {number} targetMargin - Desired gross margin percentage for price recommendations
 * @returns {Array<Object>} List of affected recipes with detailed before/after deltas
 */
export async function getAffectedRecipesForIngredient(ingredientId, simulatedPrice = null, targetMargin = 70) {
  const idStr = ingredientId.toString();

  const recipes = await Recipe.find({
    'ingredients.ingredient': ingredientId,
  }).populate('ingredients.ingredient');

  const affectedAnalysis = recipes.map((recipe) => {
    // 1. Current / Baseline financials
    const baseline = calculateRecipeFinancials(recipe, {}, targetMargin);

    // 2. New / Simulated financials
    const priceOverrides = simulatedPrice !== null && simulatedPrice !== undefined
      ? { [idStr]: Number(simulatedPrice) }
      : {};
    const simulated = calculateRecipeFinancials(recipe, priceOverrides, targetMargin);

    // 3. Deltas
    const deltaTotalCost = Number((simulated.totalCost - baseline.totalCost).toFixed(2));
    const deltaCostPerServing = Number((simulated.costPerServing - baseline.costPerServing).toFixed(2));
    const deltaGrossProfit = Number((simulated.grossProfit - baseline.grossProfit).toFixed(2));
    const deltaGrossMarginPercent = Number((simulated.grossMarginPercent - baseline.grossMarginPercent).toFixed(2));
    const deltaFoodCostPercent = Number((simulated.foodCostPercent - baseline.foodCostPercent).toFixed(2));

    // 4. Recommendation to preserve target margin
    const recommendedPrice = simulated.recommendedPrice?.recommendedSellingPrice || simulated.sellingPrice;
    const requiredPriceIncrease = Number((recommendedPrice - recipe.sellingPrice).toFixed(2));

    return {
      recipeId: recipe._id,
      recipeName: recipe.name,
      category: recipe.category,
      servings: recipe.servings,
      sellingPrice: recipe.sellingPrice,
      // Baseline metrics
      previousTotalCost: baseline.totalCost,
      previousCostPerServing: baseline.costPerServing,
      previousGrossProfit: baseline.grossProfit,
      previousGrossMarginPercent: baseline.grossMarginPercent,
      previousFoodCostPercent: baseline.foodCostPercent,
      // Simulated / Recalculated metrics
      simulatedTotalCost: simulated.totalCost,
      simulatedCostPerServing: simulated.costPerServing,
      simulatedGrossProfit: simulated.grossProfit,
      simulatedGrossMarginPercent: simulated.grossMarginPercent,
      simulatedFoodCostPercent: simulated.foodCostPercent,
      // Impact Deltas
      deltaTotalCost,
      deltaCostPerServing,
      deltaGrossProfit,
      deltaGrossMarginPercent,
      deltaFoodCostPercent,
      isLossMaking: simulated.grossProfit < 0,
      // Selling price recommendations
      targetMarginPercent: targetMargin,
      recommendedSellingPrice: recommendedPrice,
      requiredPriceIncrease,
    };
  });

  // Sort by largest cost per serving increase descending
  affectedAnalysis.sort((a, b) => b.deltaCostPerServing - a.deltaCostPerServing);

  return affectedAnalysis;
}

/**
 * Simulates an ingredient price change across all referencing recipes WITHOUT modifying the database.
 *
 * @param {string|ObjectId} ingredientId - ID of ingredient to simulate
 * @param {number} simulatedPrice - New hypothetical price
 * @param {number} targetMargin - Target gross margin percentage (0 < margin < 100)
 */
export async function simulateIngredientPriceChange(ingredientId, simulatedPrice, targetMargin = 70) {
  if (!mongoose.Types.ObjectId.isValid(ingredientId)) {
    throw new Error(`Invalid ingredient ID format: "${ingredientId}".`);
  }

  const newPrice = Number(simulatedPrice);
  if (isNaN(newPrice) || newPrice < 0) {
    throw new Error(`Invalid simulated price: "${simulatedPrice}". Must be a non-negative number.`);
  }

  const margin = Number(targetMargin);
  if (isNaN(margin) || margin <= 0 || margin >= 100) {
    throw new Error(`Invalid target margin: "${targetMargin}". Must be strictly between 0 and 100.`);
  }

  const ingredient = await Ingredient.findById(ingredientId);
  if (!ingredient) {
    throw new Error(`Ingredient not found with ID: ${ingredientId}`);
  }

  const currentPrice = ingredient.pricePerUnit;
  const priceDifference = Number((newPrice - currentPrice).toFixed(2));
  const percentageChange = currentPrice > 0 ? Number((((newPrice - currentPrice) / currentPrice) * 100).toFixed(2)) : 0;

  // Calculate simulated recipe impact in memory
  const affectedRecipes = await getAffectedRecipesForIngredient(ingredientId, newPrice, margin);

  const totalCostDeltaAcrossRecipes = affectedRecipes.reduce((sum, r) => sum + r.deltaTotalCost, 0);
  const avgMarginDrop = affectedRecipes.length > 0
    ? Number((affectedRecipes.reduce((sum, r) => sum + r.deltaGrossMarginPercent, 0) / affectedRecipes.length).toFixed(2))
    : 0;

  const recipesTurningUnprofitable = affectedRecipes.filter((r) => r.isLossMaking);

  return {
    isSimulation: true,
    simulationNotice: 'This simulation was computed in-memory. No database records or ingredient prices were modified.',
    ingredient: {
      id: ingredient._id,
      name: ingredient.name,
      category: ingredient.category,
      unit: ingredient.unit,
      currentPrice,
      simulatedPrice: newPrice,
      priceDifference,
      percentageChange,
    },
    targetMarginPercent: margin,
    affectedRecipesCount: affectedRecipes.length,
    totalBatchCostDelta: Number(totalCostDeltaAcrossRecipes.toFixed(2)),
    avgMarginDrop,
    dishesTurningUnprofitableCount: recipesTurningUnprofitable.length,
    affectedRecipes,
  };
}

/**
 * Aggregates complete Price Impact Dashboard metrics from MongoDB data.
 */
export async function getPriceImpactDashboardData(targetMargin = 70) {
  // 1. Fetch all price history sorted chronologically
  const priceHistories = await PriceHistory.find().sort({ effectiveDate: -1 });

  // 2. Fetch all ingredients and recipes for comprehensive analysis
  const [ingredients, recipes] = await Promise.all([
    Ingredient.find().sort({ name: 1 }),
    Recipe.find().populate('ingredients.ingredient'),
  ]);

  const totalIngredientsWithHistory = new Set(priceHistories.map((h) => h.ingredient.toString())).size;
  const totalPriceChanges = priceHistories.length;

  const avgPriceChangePercent =
    totalPriceChanges > 0
      ? Number((priceHistories.reduce((sum, h) => sum + h.percentageChange, 0) / totalPriceChanges).toFixed(2))
      : 0;

  // 3. Calculate recipe impact from recorded historical changes
  // Map of recipeId -> cumulative impact
  const recipeImpactMap = new Map();

  for (const recipe of recipes) {
    const currentFin = calculateRecipeFinancials(recipe);
    recipeImpactMap.set(recipe._id.toString(), {
      recipeId: recipe._id,
      name: recipe.name,
      category: recipe.category,
      servings: recipe.servings,
      sellingPrice: recipe.sellingPrice,
      currentCostPerServing: currentFin.costPerServing,
      currentGrossMargin: currentFin.grossMarginPercent,
      foodCostPercent: currentFin.foodCostPercent,
      costIncrease: 0,
      affectedByIngredients: [],
    });
  }

  // Find recipes affected by any historical price changes
  const affectedRecipeIds = new Set();
  let totalRecipeCostIncrease = 0;

  for (const history of priceHistories) {
    const ingIdStr = history.ingredient.toString();
    const usingRecipes = recipes.filter((r) =>
      r.ingredients.some((item) => item.ingredient?._id?.toString() === ingIdStr)
    );

    for (const r of usingRecipes) {
      affectedRecipeIds.add(r._id.toString());
      const record = recipeImpactMap.get(r._id.toString());
      if (record && !record.affectedByIngredients.includes(history.ingredientName)) {
        record.affectedByIngredients.push(history.ingredientName);
      }
    }
  }

  // Calculate cumulative cost difference for dishes by comparing against initial history prices
  const recipesWithLargestCostIncreases = [];
  for (const [id, rMeta] of recipeImpactMap.entries()) {
    if (rMeta.affectedByIngredients.length > 0) {
      // Find historical base prices for this recipe's ingredients
      const recipeDoc = recipes.find((r) => r._id.toString() === id);
      const initialPriceOverrides = {};
      for (const item of recipeDoc.ingredients) {
        const ingIdStr = item.ingredient?._id?.toString();
        // Oldest recorded price for this ingredient
        const oldestLog = priceHistories
          .filter((h) => h.ingredient.toString() === ingIdStr)
          .sort((a, b) => new Date(a.effectiveDate) - new Date(b.effectiveDate))[0];
        if (oldestLog) {
          initialPriceOverrides[ingIdStr] = oldestLog.previousPrice;
        }
      }

      if (Object.keys(initialPriceOverrides).length > 0) {
        const oldFin = calculateRecipeFinancials(recipeDoc, initialPriceOverrides);
        const curFin = calculateRecipeFinancials(recipeDoc);
        const costDiff = Number((curFin.costPerServing - oldFin.costPerServing).toFixed(2));
        const marginDelta = Number((curFin.grossMarginPercent - oldFin.grossMarginPercent).toFixed(2));

        rMeta.costIncrease = costDiff;
        rMeta.marginDelta = marginDelta;
        rMeta.initialCostPerServing = oldFin.costPerServing;
        rMeta.initialGrossMargin = oldFin.grossMarginPercent;

        totalRecipeCostIncrease += Math.max(0, costDiff);
        recipesWithLargestCostIncreases.push(rMeta);
      }
    }
  }

  recipesWithLargestCostIncreases.sort((a, b) => b.costIncrease - a.costIncrease);

  // 4. Generate Rule-Based Smart Business Insights
  const smartInsights = generateSmartInsights({
    priceHistories,
    recipesWithLargestCostIncreases,
    ingredients,
    targetMargin,
  });

  // 5. Monthly & Trend Aggregations for Charts
  const monthlyTrends = aggregateMonthlyTrends(priceHistories);

  return {
    totalIngredientsCount: ingredients.length,
    totalIngredientsWithHistory,
    totalPriceChanges,
    totalAffectedRecipes: affectedRecipeIds.size,
    avgPriceChangePercent,
    totalRecipeCostIncrease: Number(totalRecipeCostIncrease.toFixed(2)),
    recipesWithLargestCostIncreases: recipesWithLargestCostIncreases.slice(0, 10),
    recentPriceHistory: priceHistories.slice(0, 25),
    monthlyTrends,
    smartInsights,
  };
}

/**
 * Aggregates price change events by calendar month for chart visualizations.
 */
function aggregateMonthlyTrends(histories) {
  const monthMap = new Map();

  for (const h of histories) {
    const d = new Date(h.effectiveDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const monthLabel = d.toLocaleString('en-US', { month: 'short', year: 'numeric' });

    if (!monthMap.has(key)) {
      monthMap.set(key, {
        monthKey: key,
        label: monthLabel,
        totalIncreases: 0,
        totalDecreases: 0,
        netChangeSum: 0,
        count: 0,
      });
    }

    const entry = monthMap.get(key);
    entry.count += 1;
    entry.netChangeSum += h.priceDifference;
    if (h.priceDifference >= 0) {
      entry.totalIncreases += 1;
    } else {
      entry.totalDecreases += 1;
    }
  }

  // Convert to chronologically sorted array
  return Array.from(monthMap.values()).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
}

/**
 * Generates verified, rule-based business insights from actual historical data.
 */
function generateSmartInsights({ priceHistories, recipesWithLargestCostIncreases, ingredients, targetMargin }) {
  const insights = [];

  if (priceHistories.length === 0) {
    insights.push({
      type: 'INFO',
      title: 'Baseline Price Monitoring Active',
      message: 'All ingredient prices are currently at baseline. Future price adjustments will automatically generate margin impact insights.',
    });
    return insights;
  }

  // Insight 1: Largest single ingredient price spike
  const sortedByPercent = [...priceHistories].sort((a, b) => b.percentageChange - a.percentageChange);
  const highestHike = sortedByPercent[0];

  if (highestHike && highestHike.percentageChange > 0) {
    insights.push({
      type: 'ALERT',
      title: `Highest Raw Material Spike: ${highestHike.ingredientName}`,
      message: `${highestHike.ingredientName} experienced a ${highestHike.percentageChange}% price hike (from ₹${highestHike.previousPrice} to ₹${highestHike.newPrice}/${highestHike.unit}). Verify supplier pricing or evaluate alternate vendors.`,
    });
  }

  // Insight 2: Recipe with largest cost increase
  if (recipesWithLargestCostIncreases.length > 0) {
    const topAffected = recipesWithLargestCostIncreases[0];
    if (topAffected.costIncrease > 0) {
      const rec = calculateRecommendedSellingPrice(topAffected.currentCostPerServing, targetMargin);
      insights.push({
        type: 'WARNING',
        title: `Margin Erosion on "${topAffected.name}"`,
        message: `"${topAffected.name}" food cost increased by +₹${topAffected.costIncrease.toFixed(2)}/portion due to price changes in ${topAffected.affectedByIngredients.join(', ')}. Gross margin shifted by ${topAffected.marginDelta}%.`,
      });

      // Insight 3: Target selling price recommendation
      if (rec.recommendedSellingPrice > topAffected.sellingPrice) {
        const diff = Number((rec.recommendedSellingPrice - topAffected.sellingPrice).toFixed(2));
        insights.push({
          type: 'RECOMMENDATION',
          title: `Menu Price Adjustment for ${topAffected.name}`,
          message: `To maintain a target gross margin of ${targetMargin}%, adjust selling price from ₹${topAffected.sellingPrice.toFixed(2)} to ₹${rec.recommendedSellingPrice.toFixed(2)} (+₹${diff.toFixed(2)} adjustment).`,
        });
      }
    }
  }

  // Insight 4: General inflation summary
  const hikesCount = priceHistories.filter((h) => h.percentageChange > 0).length;
  const cutsCount = priceHistories.filter((h) => h.percentageChange < 0).length;
  insights.push({
    type: 'SUMMARY',
    title: 'Market Price Volatility Overview',
    message: `Recorded ${priceHistories.length} historical price events: ${hikesCount} price increases and ${cutsCount} price reductions tracked across the pantry catalog.`,
  });

  return insights;
}

