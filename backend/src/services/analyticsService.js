import mongoose from 'mongoose';
import Recipe from '../models/Recipe.js';
import Ingredient from '../models/Ingredient.js';
import Sale from '../models/Sale.js';
import PriceHistory from '../models/PriceHistory.js';
import {
  calculateRecipeFinancials,
  calculateRecommendedSellingPrice,
} from './recipeCalculationService.js';
import { convertQuantity } from '../utils/unitConverter.js';

/**
 * MenuMargin Advanced Analytics & Business Intelligence Engine
 * Handles financial intelligence, sales aggregations, menu engineering (BCG),
 * ingredient consumption tracking, and rule-based business recommendations.
 */

/**
 * Parses date period into standard MongoDB date filter bounds.
 */
export function getDateBounds(period = '30d', customStart = null, customEnd = null) {
  const now = new Date();
  let startDate = null;
  let endDate = new Date(now.setHours(23, 59, 59, 999));

  switch (period) {
    case 'today': {
      startDate = new Date();
      startDate.setHours(0, 0, 0, 0);
      break;
    }
    case '7d': {
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      startDate.setHours(0, 0, 0, 0);
      break;
    }
    case '30d': {
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
      startDate.setHours(0, 0, 0, 0);
      break;
    }
    case '90d': {
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 90);
      startDate.setHours(0, 0, 0, 0);
      break;
    }
    case 'custom': {
      if (customStart) {
        startDate = new Date(customStart);
        startDate.setHours(0, 0, 0, 0);
      }
      if (customEnd) {
        endDate = new Date(customEnd);
        endDate.setHours(23, 59, 59, 999);
      }
      break;
    }
    case 'all':
    default: {
      startDate = null;
      endDate = null;
      break;
    }
  }

  const query = {};
  if (startDate || endDate) {
    query.saleDate = {};
    if (startDate) query.saleDate.$gte = startDate;
    if (endDate) query.saleDate.$lte = endDate;
  }

  return {
    period,
    startDate,
    endDate,
    queryFilter: query,
    label:
      period === 'today'
        ? 'Today'
        : period === '7d'
          ? 'Last 7 Days'
          : period === '30d'
            ? 'Last 30 Days'
            : period === '90d'
              ? 'Last 90 Days'
              : period === 'custom'
                ? `${startDate ? startDate.toISOString().split('T')[0] : 'Start'} to ${endDate ? endDate.toISOString().split('T')[0] : 'End'
                }`
                : 'All Time',
  };
}

/**
 * GET /api/analytics/overview
 * Returns executive high-level metrics across the menu.
 */
export async function getAnalyticsOverview() {
  const [recipes, ingredients] = await Promise.all([
    Recipe.find().populate('ingredients.ingredient'),
    Ingredient.find(),
  ]);

  const totalRecipes = recipes.length;
  const totalIngredients = ingredients.length;

  if (totalRecipes === 0) {
    return {
      totalRecipes: 0,
      totalIngredients,
      avgGrossMargin: 0,
      avgFoodCostPercent: 0,
      avgCostPerServing: 0,
      highestMarginRecipe: null,
      lowestMarginRecipe: null,
      mostExpensiveRecipe: null,
      recipesRequiringAdjustmentCount: 0,
      recipesRequiringAdjustment: [],
    };
  }

  const evaluated = recipes.map((r) => calculateRecipeFinancials(r));

  // Compute averages
  const sumMargin = evaluated.reduce((sum, r) => sum + r.grossMarginPercent, 0);
  const sumFoodCostPct = evaluated.reduce((sum, r) => sum + r.foodCostPercent, 0);
  const sumCost = evaluated.reduce((sum, r) => sum + r.costPerServing, 0);

  const avgGrossMargin = Number((sumMargin / totalRecipes).toFixed(1));
  const avgFoodCostPercent = Number((sumFoodCostPct / totalRecipes).toFixed(1));
  const avgCostPerServing = Number((sumCost / totalRecipes).toFixed(2));

  // Extremes
  const sortedByMargin = [...evaluated].sort((a, b) => b.grossMarginPercent - a.grossMarginPercent);
  const highestMarginRecipe = sortedByMargin[0];
  const lowestMarginRecipe = sortedByMargin[sortedByMargin.length - 1];

  const sortedByCost = [...evaluated].sort((a, b) => b.costPerServing - a.costPerServing);
  const mostExpensiveRecipe = sortedByCost[0];

  // Recipes requiring price adjustment (margin < 60% or sellingPrice < costPerServing)
  const recipesRequiringAdjustment = evaluated.filter(
    (r) => r.grossMarginPercent < 60 || r.sellingPrice < r.costPerServing
  );

  return {
    totalRecipes,
    totalIngredients,
    avgGrossMargin,
    avgFoodCostPercent,
    avgCostPerServing,
    highestMarginRecipe: {
      id: highestMarginRecipe._id,
      name: highestMarginRecipe.name,
      category: highestMarginRecipe.category,
      sellingPrice: highestMarginRecipe.sellingPrice,
      costPerServing: highestMarginRecipe.costPerServing,
      grossMarginPercent: highestMarginRecipe.grossMarginPercent,
    },
    lowestMarginRecipe: {
      id: lowestMarginRecipe._id,
      name: lowestMarginRecipe.name,
      category: lowestMarginRecipe.category,
      sellingPrice: lowestMarginRecipe.sellingPrice,
      costPerServing: lowestMarginRecipe.costPerServing,
      grossMarginPercent: lowestMarginRecipe.grossMarginPercent,
    },
    mostExpensiveRecipe: {
      id: mostExpensiveRecipe._id,
      name: mostExpensiveRecipe.name,
      category: mostExpensiveRecipe.category,
      costPerServing: mostExpensiveRecipe.costPerServing,
      totalCost: mostExpensiveRecipe.totalCost,
      servings: mostExpensiveRecipe.servings,
    },
    recipesRequiringAdjustmentCount: recipesRequiringAdjustment.length,
    recipesRequiringAdjustment: recipesRequiringAdjustment.map((r) => ({
      id: r._id,
      name: r.name,
      category: r.category,
      sellingPrice: r.sellingPrice,
      costPerServing: r.costPerServing,
      grossMarginPercent: r.grossMarginPercent,
      recommendedPrice: r.recommendedPrice?.recommendedSellingPrice || r.sellingPrice,
      suggestedIncrease: Number(
        ((r.recommendedPrice?.recommendedSellingPrice || r.sellingPrice) - r.sellingPrice).toFixed(2)
      ),
    })),
  };
}

/**
 * GET /api/analytics/profitability
 * Detailed recipe profitability matrix with sorting, filtering, and warnings.
 */
export async function getRecipeProfitabilityAnalysis({
  category = 'All',
  status = 'All',
  search = '',
  sort = 'marginDesc',
}) {
  const recipes = await Recipe.find().populate('ingredients.ingredient');
  const evaluated = recipes.map((r) => calculateRecipeFinancials(r));

  // Enrich with status classification
  const enriched = evaluated.map((r) => {
    let marginStatus = 'High Margin';
    let statusVariant = 'green';

    if (r.grossProfit < 0) {
      marginStatus = 'Loss Making';
      statusVariant = 'rose';
    } else if (r.grossMarginPercent < 60) {
      marginStatus = 'Low Margin';
      statusVariant = 'amber';
    } else if (r.grossMarginPercent < 70) {
      marginStatus = 'Moderate Margin';
      statusVariant = 'blue';
    }

    return {
      recipeId: r._id,
      name: r.name,
      category: r.category,
      servings: r.servings,
      sellingPrice: r.sellingPrice,
      costPerServing: r.costPerServing,
      totalCost: r.totalCost,
      grossProfit: r.grossProfit,
      grossMarginPercent: r.grossMarginPercent,
      foodCostPercent: r.foodCostPercent,
      status: marginStatus,
      statusVariant,
      hasWarnings: r.warnings && r.warnings.length > 0,
      warnings: r.warnings || [],
      recommendedSellingPrice: r.recommendedPrice?.recommendedSellingPrice || r.sellingPrice,
    };
  });

  // Apply filters
  let filtered = enriched.filter((r) => {
    const matchesSearch =
      !search ||
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.category.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === 'All' || r.category === category;
    const matchesStatus = status === 'All' || r.status === status;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Apply sorting
  switch (sort) {
    case 'marginAsc':
      filtered.sort((a, b) => a.grossMarginPercent - b.grossMarginPercent);
      break;
    case 'costDesc':
      filtered.sort((a, b) => b.costPerServing - a.costPerServing);
      break;
    case 'costAsc':
      filtered.sort((a, b) => a.costPerServing - b.costPerServing);
      break;
    case 'profitDesc':
      filtered.sort((a, b) => b.grossProfit - a.grossProfit);
      break;
    case 'nameAsc':
      filtered.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'marginDesc':
    default:
      filtered.sort((a, b) => b.grossMarginPercent - a.grossMarginPercent);
      break;
  }

  // Summary tallies
  const highMarginCount = enriched.filter((r) => r.status === 'High Margin').length;
  const moderateMarginCount = enriched.filter((r) => r.status === 'Moderate Margin').length;
  const lowMarginCount = enriched.filter((r) => r.status === 'Low Margin').length;
  const lossMakingCount = enriched.filter((r) => r.status === 'Loss Making').length;

  return {
    totalEvaluated: enriched.length,
    filteredCount: filtered.length,
    statusCounts: {
      highMargin: highMarginCount,
      moderateMargin: moderateMarginCount,
      lowMargin: lowMarginCount,
      lossMaking: lossMakingCount,
    },
    recipes: filtered,
  };
}

/**
 * POST /api/sales
 * Records a verified dish sale transaction in MongoDB.
 */
export async function recordSaleTransaction({
  recipeId,
  quantitySold,
  saleDate = new Date(),
  unitPrice = null,
  notes = '',
}) {
  if (!mongoose.Types.ObjectId.isValid(recipeId)) {
    throw new Error(`Invalid recipe ID format: "${recipeId}".`);
  }

  const numQty = Number(quantitySold);
  if (!Number.isInteger(numQty) || numQty < 1) {
    throw new Error('Quantity sold must be a positive integer greater than or equal to 1.');
  }
  const qty = numQty;

  const recipe = await Recipe.findById(recipeId).populate('ingredients.ingredient');
  if (!recipe) {
    throw new Error(`Recipe not found with ID: ${recipeId}`);
  }

  // Calculate current ingredient-based preparation cost
  const financials = calculateRecipeFinancials(recipe);
  const costPerServing = financials.costPerServing;

  // Use provided selling price or current recipe menu price
  const sellingPricePerUnit =
    unitPrice !== null && unitPrice !== undefined && Number(unitPrice) >= 0
      ? Number(unitPrice)
      : recipe.sellingPrice;

  const totalRevenue = Number((sellingPricePerUnit * qty).toFixed(2));
  const totalCost = Number((costPerServing * qty).toFixed(2));
  const grossProfit = Number((totalRevenue - totalCost).toFixed(2));
  const grossMarginPercent =
    totalRevenue > 0 ? Number((((totalRevenue - totalCost) / totalRevenue) * 100).toFixed(2)) : 0;

  const saleRecord = await Sale.create({
    recipe: recipe._id,
    recipeName: recipe.name,
    category: recipe.category,
    quantitySold: qty,
    unitPrice: sellingPricePerUnit,
    unitCost: costPerServing,
    totalRevenue,
    totalCost,
    grossProfit,
    grossMarginPercent,
    saleDate: saleDate ? new Date(saleDate) : new Date(),
    notes: notes || '',
  });

  return saleRecord;
}

/**
 * GET /api/analytics/sales
 * Retrieves sales performance metrics, volume, revenue, and gross profit over a date range.
 */
export async function getSalesAnalytics(period = '30d', customStart = null, customEnd = null) {
  const bounds = getDateBounds(period, customStart, customEnd);
  const sales = await Sale.find(bounds.queryFilter).sort({ saleDate: -1 });

  if (sales.length === 0) {
    return {
      period: bounds.period,
      periodLabel: bounds.label,
      hasSalesData: false,
      totalSalesTransactions: 0,
      totalPortionsSold: 0,
      totalRevenue: 0,
      totalCost: 0,
      totalGrossProfit: 0,
      avgGrossMarginPercent: 0,
      salesByRecipe: [],
      dailyTrend: [],
      recentTransactions: [],
    };
  }

  const totalSalesTransactions = sales.length;
  const totalPortionsSold = sales.reduce((sum, s) => sum + s.quantitySold, 0);
  const totalRevenue = Number(sales.reduce((sum, s) => sum + s.totalRevenue, 0).toFixed(2));
  const totalCost = Number(sales.reduce((sum, s) => sum + s.totalCost, 0).toFixed(2));
  const totalGrossProfit = Number((totalRevenue - totalCost).toFixed(2));
  const avgGrossMarginPercent =
    totalRevenue > 0 ? Number((((totalRevenue - totalCost) / totalRevenue) * 100).toFixed(1)) : 0;

  // Breakdown by Recipe
  const recipeMap = new Map();
  for (const s of sales) {
    const id = s.recipe.toString();
    if (!recipeMap.has(id)) {
      recipeMap.set(id, {
        recipeId: id,
        name: s.recipeName,
        category: s.category,
        portionsSold: 0,
        revenue: 0,
        cost: 0,
        profit: 0,
      });
    }
    const r = recipeMap.get(id);
    r.portionsSold += s.quantitySold;
    r.revenue += s.totalRevenue;
    r.cost += s.totalCost;
    r.profit += s.grossProfit;
  }

  const salesByRecipe = Array.from(recipeMap.values()).map((r) => ({
    ...r,
    revenue: Number(r.revenue.toFixed(2)),
    cost: Number(r.cost.toFixed(2)),
    profit: Number(r.profit.toFixed(2)),
    grossMarginPercent: r.revenue > 0 ? Number((((r.revenue - r.cost) / r.revenue) * 100).toFixed(1)) : 0,
    revenueShare: totalRevenue > 0 ? Number(((r.revenue / totalRevenue) * 100).toFixed(1)) : 0,
  }));
  salesByRecipe.sort((a, b) => b.revenue - a.revenue);

  // Daily Trend Aggregation
  const dayMap = new Map();
  for (const s of sales) {
    const dayKey = s.saleDate.toISOString().split('T')[0];
    if (!dayMap.has(dayKey)) {
      dayMap.set(dayKey, { date: dayKey, portionsSold: 0, revenue: 0, cost: 0, profit: 0 });
    }
    const d = dayMap.get(dayKey);
    d.portionsSold += s.quantitySold;
    d.revenue += s.totalRevenue;
    d.cost += s.totalCost;
    d.profit += s.grossProfit;
  }

  const dailyTrend = Array.from(dayMap.values())
    .map((d) => ({
      ...d,
      revenue: Number(d.revenue.toFixed(2)),
      cost: Number(d.cost.toFixed(2)),
      profit: Number(d.profit.toFixed(2)),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    period: bounds.period,
    periodLabel: bounds.label,
    hasSalesData: true,
    totalSalesTransactions,
    totalPortionsSold,
    totalRevenue,
    totalCost,
    totalGrossProfit,
    avgGrossMarginPercent,
    salesByRecipe,
    dailyTrend,
    recentTransactions: sales.slice(0, 20),
  };
}

/**
 * GET /api/analytics/menu-engineering
 * Generates the empirical 4-quadrant Menu Engineering Matrix using actual sales volumes.
 *
 * Quadrants:
 * STAR: High Popularity (Sales Quantity >= threshold) AND High Profitability (Gross Profit >= threshold)
 * PLOWHORSE: High Popularity AND Low Profitability
 * PUZZLE: Low Popularity AND High Profitability
 * DOG: Low Popularity AND Low Profitability
 */
export async function getMenuEngineeringMatrix(
  period = '30d',
  customStart = null,
  customEnd = null,
  profitBenchmark = null,
  popularityBenchmark = null
) {
  const bounds = getDateBounds(period, customStart, customEnd);

  const [recipes, sales] = await Promise.all([
    Recipe.find().populate('ingredients.ingredient'),
    Sale.find(bounds.queryFilter),
  ]);

  if (recipes.length === 0) {
    return {
      hasSalesData: false,
      message: 'No recipes found in catalog.',
      recipes: [],
      benchmarks: { avgProfitPerServing: 0, avgPortionsSold: 0 },
      counts: { star: 0, plowhorse: 0, puzzle: 0, dog: 0 },
    };
  }

  // Check if actual sales data exists in this period
  if (sales.length === 0) {
    return {
      period: bounds.period,
      periodLabel: bounds.label,
      hasSalesData: false,
      message: `No sales transactions recorded for the selected period (${bounds.label}). Please record sales to populate the empirical Menu Engineering Matrix.`,
      recipes: [],
      benchmarks: { avgProfitPerServing: 0, avgPortionsSold: 0 },
      counts: { star: 0, plowhorse: 0, puzzle: 0, dog: 0 },
    };
  }

  // Calculate actual portions sold per recipe
  const salesCountMap = new Map();
  for (const s of sales) {
    const id = s.recipe.toString();
    salesCountMap.set(id, (salesCountMap.get(id) || 0) + s.quantitySold);
  }

  const evaluated = recipes.map((r) => {
    const fin = calculateRecipeFinancials(r);
    const portionsSold = salesCountMap.get(r._id.toString()) || 0;
    return {
      recipeId: r._id,
      name: r.name,
      category: r.category,
      sellingPrice: r.sellingPrice,
      costPerServing: fin.costPerServing,
      grossProfit: fin.grossProfit,
      grossMarginPercent: fin.grossMarginPercent,
      foodCostPercent: fin.foodCostPercent,
      portionsSold,
    };
  });

  // Calculate benchmarks
  const totalPortionsSold = evaluated.reduce((sum, r) => sum + r.portionsSold, 0);
  const calculatedAvgPortions = totalPortionsSold / evaluated.length;
  // Standard restaurant threshold: 70% of average sales mix
  const defaultPopularityThreshold = Number((calculatedAvgPortions * 0.7).toFixed(1));
  const effectivePopularityThreshold =
    popularityBenchmark !== null && Number(popularityBenchmark) > 0
      ? Number(popularityBenchmark)
      : defaultPopularityThreshold;

  const totalGrossProfit = evaluated.reduce((sum, r) => sum + r.grossProfit, 0);
  const defaultProfitThreshold = Number((totalGrossProfit / evaluated.length).toFixed(2));
  const effectiveProfitThreshold =
    profitBenchmark !== null && Number(profitBenchmark) > 0
      ? Number(profitBenchmark)
      : defaultProfitThreshold;

  // Classify each recipe
  let starCount = 0;
  let plowhorseCount = 0;
  let puzzleCount = 0;
  let dogCount = 0;

  const classified = evaluated.map((r) => {
    const isHighPopularity = r.portionsSold >= effectivePopularityThreshold;
    const isHighProfitability = r.grossProfit >= effectiveProfitThreshold;

    let quadrant = 'DOG';
    let icon = '🐕';
    let strategy = '';
    let actionItem = '';

    if (isHighPopularity && isHighProfitability) {
      quadrant = 'STAR';
      icon = '🌟';
      strategy = 'High Popularity & High Profitability';
      actionItem = 'Protect quality consistency; place in the most visible menu position; maintain price.';
      starCount++;
    } else if (isHighPopularity && !isHighProfitability) {
      quadrant = 'PLOWHORSE';
      icon = '🐎';
      strategy = 'High Popularity & Low Profitability';
      actionItem = 'Increase price slightly, reduce portion size, or substitute high-cost ingredients to lift margin.';
      plowhorseCount++;
    } else if (!isHighPopularity && isHighProfitability) {
      quadrant = 'PUZZLE';
      icon = '🧩';
      strategy = 'Low Popularity & High Profitability';
      actionItem = 'Promote via staff upselling; rename or reposition dish description; lower price slightly to test volume.';
      puzzleCount++;
    } else {
      quadrant = 'DOG';
      icon = '🐕';
      strategy = 'Low Popularity & Low Profitability';
      actionItem = 'Candidate for removal. Replace with a seasonal high-margin specialty or redesign formula completely.';
      dogCount++;
    }

    return {
      ...r,
      quadrant,
      icon,
      strategy,
      actionItem,
      isHighPopularity,
      isHighProfitability,
    };
  });

  return {
    period: bounds.period,
    periodLabel: bounds.label,
    hasSalesData: true,
    totalRecipes: evaluated.length,
    totalPortionsSold,
    benchmarks: {
      popularityThreshold: effectivePopularityThreshold,
      profitThreshold: effectiveProfitThreshold,
      avgPortionsSold: Number(calculatedAvgPortions.toFixed(1)),
      avgProfitPerServing: defaultProfitThreshold,
    },
    counts: {
      star: starCount,
      plowhorse: plowhorseCount,
      puzzle: puzzleCount,
      dog: dogCount,
    },
    recipes: classified,
  };
}

/**
 * GET /api/analytics/ingredients
 * Spending distribution, actual ingredient consumption from sales, and price change impacts.
 */
export async function getIngredientSpendingAnalysis(period = '30d', customStart = null, customEnd = null) {
  const bounds = getDateBounds(period, customStart, customEnd);

  const [ingredients, recipes, sales, priceHistories] = await Promise.all([
    Ingredient.find().sort({ pricePerUnit: -1 }),
    Recipe.find().populate('ingredients.ingredient'),
    Sale.find(bounds.queryFilter),
    PriceHistory.find().sort({ effectiveDate: -1 }),
  ]);

  // 1. Static Formula Cost Share: How much does each ingredient contribute across all recipes?
  const ingredientCostMap = new Map();
  let totalMenuRecipeCost = 0;

  for (const r of recipes) {
    const fin = calculateRecipeFinancials(r);
    totalMenuRecipeCost += fin.totalCost;
    for (const item of fin.ingredientBreakdown) {
      const id = item.ingredientId;
      if (!ingredientCostMap.has(id)) {
        ingredientCostMap.set(id, {
          id,
          name: item.name,
          category: item.category,
          baseUnit: item.baseUnit,
          pricePerUnit: item.pricePerUnit,
          totalCostAcrossFormulas: 0,
        });
      }
      ingredientCostMap.get(id).totalCostAcrossFormulas += item.cost;
    }
  }

  const formulaCostDistribution = Array.from(ingredientCostMap.values()).map((ing) => ({
    ...ing,
    totalCostAcrossFormulas: Number(ing.totalCostAcrossFormulas.toFixed(2)),
    costSharePercent:
      totalMenuRecipeCost > 0
        ? Number(((ing.totalCostAcrossFormulas / totalMenuRecipeCost) * 100).toFixed(1))
        : 0,
  }));
  formulaCostDistribution.sort((a, b) => b.totalCostAcrossFormulas - a.totalCostAcrossFormulas);

  // 2. Actual Ingredient Consumption from Recorded Sales
  const consumptionMap = new Map();
  let totalActualSpend = 0;

  if (sales.length > 0) {
    // Map recipeId -> quantity sold
    const salesVolumeMap = new Map();
    for (const s of sales) {
      const id = s.recipe.toString();
      salesVolumeMap.set(id, (salesVolumeMap.get(id) || 0) + s.quantitySold);
    }

    for (const r of recipes) {
      const soldQty = salesVolumeMap.get(r._id.toString()) || 0;
      if (soldQty > 0) {
        const servings = Math.max(1, r.servings || 1);
        for (const item of r.ingredients) {
          const ingDoc = item.ingredient;
          if (!ingDoc) continue;
          const id = ingDoc._id.toString();

          // Calculate normalized quantity used per portion
          let baseQtyPerPortion = Number(item.quantity) / servings;
          try {
            const conv = convertQuantity(item.quantity, item.unit || ingDoc.unit, ingDoc.unit);
            baseQtyPerPortion = conv.convertedQuantity / servings;
          } catch {
            baseQtyPerPortion = Number(item.quantity) / servings;
          }

          const totalUsedInPeriod = baseQtyPerPortion * soldQty;
          const ingredientSpend = totalUsedInPeriod * (ingDoc.pricePerUnit || 0);

          if (!consumptionMap.has(id)) {
            consumptionMap.set(id, {
              ingredientId: id,
              name: ingDoc.name,
              category: ingDoc.category,
              baseUnit: ingDoc.unit,
              pricePerUnit: ingDoc.pricePerUnit,
              totalQuantityConsumed: 0,
              totalSpend: 0,
            });
          }

          const c = consumptionMap.get(id);
          c.totalQuantityConsumed += totalUsedInPeriod;
          c.totalSpend += ingredientSpend;
          totalActualSpend += ingredientSpend;
        }
      }
    }
  }

  const consumptionArray = Array.from(consumptionMap.values()).map((c) => ({
    ...c,
    totalQuantityConsumed: Number(c.totalQuantityConsumed.toFixed(3)),
    totalSpend: Number(c.totalSpend.toFixed(2)),
    spendSharePercent:
      totalActualSpend > 0 ? Number(((c.totalSpend / totalActualSpend) * 100).toFixed(1)) : 0,
  }));
  consumptionArray.sort((a, b) => b.totalSpend - a.totalSpend);

  return {
    period: bounds.period,
    periodLabel: bounds.label,
    totalIngredientsCount: ingredients.length,
    mostExpensiveIngredients: ingredients.slice(0, 5).map((i) => ({
      name: i.name,
      category: i.category,
      unit: i.unit,
      pricePerUnit: i.pricePerUnit,
    })),
    formulaCostDistribution: formulaCostDistribution.slice(0, 10),
    actualConsumption: consumptionArray,
    totalActualSpend: Number(totalActualSpend.toFixed(2)),
    hasConsumptionData: consumptionArray.length > 0,
    recentPriceVolatilityCount: priceHistories.length,
  };
}

/**
 * GET /api/analytics/trends
 * Returns trend series for interactive SVG charts.
 */
export async function getAnalyticsTrends(period = '30d', customStart = null, customEnd = null) {
  const [salesSummary, recipes] = await Promise.all([
    getSalesAnalytics(period, customStart, customEnd),
    Recipe.find().populate('ingredients.ingredient'),
  ]);

  const evaluated = recipes.map((r) => calculateRecipeFinancials(r));

  // Profitability Comparison Series
  const profitabilitySeries = evaluated.map((r) => ({
    name: r.name,
    category: r.category,
    sellingPrice: r.sellingPrice,
    costPerServing: r.costPerServing,
    grossProfit: r.grossProfit,
    grossMarginPercent: r.grossMarginPercent,
    foodCostPercent: r.foodCostPercent,
  }));
  profitabilitySeries.sort((a, b) => b.grossMarginPercent - a.grossMarginPercent);

  return {
    period: salesSummary.period,
    periodLabel: salesSummary.periodLabel,
    hasSalesData: salesSummary.hasSalesData,
    dailySalesTrend: salesSummary.dailyTrend || [],
    profitabilitySeries,
  };
}
