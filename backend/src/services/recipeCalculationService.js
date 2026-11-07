import { convertQuantity } from '../utils/unitConverter.js';

/**
 * MenuMargin Advanced Cost Calculation Engine
 * Reusable, mathematically rigorous financial calculation service.
 *
 * Responsibilities:
 * 1. Unit conversion & normalization
 * 2. Ingredient cost calculation with validation
 * 3. Recipe total cost & cost per serving
 * 4. Gross profit per serving
 * 5. Gross margin percentage
 * 6. Food cost percentage
 * 7. Target margin & recommended selling price recommendation
 * 8. Real-time ingredient price sensitivity simulation
 * 9. Safe handling of edge cases (zero selling price, loss-making recipes, missing prices)
 */

/**
 * Calculates normalized cost for a single ingredient in a recipe formulation.
 *
 * Formula:
 * Ingredient Cost = Normalized Quantity × Ingredient Price Per Base Unit
 *
 * @param {Object} ingredientDoc - Populated Ingredient document (or plain object)
 * @param {number} rawQuantity - Quantity specified in recipe
 * @param {string} recipeUnit - Unit specified in recipe (e.g. 'g', 'ml', 'tbsp', 'piece')
 * @param {number|null} priceOverride - Optional price override for sensitivity simulations
 * @returns {Object} Structured ingredient cost result
 */
export function calculateIngredientCost(ingredientDoc, rawQuantity, recipeUnit, priceOverride = null) {
  const qty = Number(rawQuantity);
  if (isNaN(qty) || qty < 0) {
    throw new Error(`Invalid ingredient quantity: ${rawQuantity}. Quantity must be a non-negative number.`);
  }

  const ingredientId = ingredientDoc?._id?.toString() || (typeof ingredientDoc === 'string' ? ingredientDoc : null);
  const name = ingredientDoc?.name || 'Unknown Ingredient';
  const category = ingredientDoc?.category || 'Other';
  const baseUnit = ingredientDoc?.unit || recipeUnit || 'unit';
  const effectiveRecipeUnit = recipeUnit || baseUnit;

  // Base price from ingredient document or override
  const basePrice = ingredientDoc ? Number(ingredientDoc.pricePerUnit) || 0 : 0;
  const pricePerUnit = priceOverride !== null && priceOverride !== undefined
    ? Number(priceOverride)
    : basePrice;

  let convertedQuantity = qty;
  let conversionFactor = 1;
  let conversionNote = null;
  let warning = null;

  if (qty > 0 && ingredientDoc?.unit && effectiveRecipeUnit) {
    try {
      const conv = convertQuantity(qty, effectiveRecipeUnit, ingredientDoc.unit);
      convertedQuantity = conv.convertedQuantity;
      conversionFactor = conv.factor;
      if (conv.factor !== 1) {
        conversionNote = `${qty} ${effectiveRecipeUnit} = ${convertedQuantity} ${ingredientDoc.unit}`;
      }
    } catch (convErr) {
      warning = `Unit conversion error: ${convErr.message}`;
      convertedQuantity = qty;
    }
  }

  // Detect missing or zero price
  if (pricePerUnit <= 0 && qty > 0) {
    warning = warning ? `${warning}; Price per unit is zero or unavailable` : 'Price per unit is zero or unavailable';
  }

  const rawCost = pricePerUnit * convertedQuantity;
  const cost = Number(rawCost.toFixed(2));

  return {
    ingredientId,
    name,
    category,
    baseUnit,
    recipeUnit: effectiveRecipeUnit,
    rawQuantity: qty,
    convertedQuantity,
    conversionFactor,
    conversionNote,
    basePrice,
    pricePerUnit,
    isOverridden: priceOverride !== null && priceOverride !== undefined,
    cost,
    rawCost: Number(rawCost.toFixed(4)),
    warning,
  };
}

/**
 * Calculates Recommended Selling Price based on Cost Per Serving and Target Gross Margin %.
 *
 * Formula:
 * Recommended Selling Price = Cost Per Serving / (1 - (Target Margin / 100))
 *
 * Verification:
 * e.g. Cost Per Serving = ₹80, Target Margin = 60%
 * Recommended Selling Price = 80 / (1 - 0.60) = 80 / 0.40 = ₹200.
 * Resulting Gross Profit = 200 - 80 = ₹120.
 * Resulting Gross Margin = (120 / 200) * 100 = 60.0%.
 *
 * @param {number} costPerServing - Food cost per serving in currency units
 * @param {number} targetMarginPercent - Desired gross margin percentage (0 < margin < 100)
 * @returns {Object} Structured recommendation breakdown
 */
export function calculateRecommendedSellingPrice(costPerServing, targetMarginPercent = 70) {
  const cost = Number(costPerServing);
  const targetMargin = Number(targetMarginPercent);

  if (isNaN(cost) || cost < 0) {
    throw new Error(`Invalid cost per serving: ${costPerServing}. Must be a non-negative number.`);
  }

  if (isNaN(targetMargin) || targetMargin <= 0 || targetMargin >= 100) {
    throw new Error(
      `Invalid target margin percentage: ${targetMarginPercent}%. Target margin must be strictly greater than 0% and less than 100%.`
    );
  }

  if (cost === 0) {
    return {
      costPerServing: 0,
      targetMarginPercent: targetMargin,
      recommendedSellingPrice: 0,
      resultingProfit: 0,
      resultingMarginPercent: 0,
    };
  }

  const marginFactor = 1 - targetMargin / 100;
  const recommendedSellingPrice = Number((cost / marginFactor).toFixed(2));
  const resultingProfit = Number((recommendedSellingPrice - cost).toFixed(2));
  const resultingMarginPercent = Number((((recommendedSellingPrice - cost) / recommendedSellingPrice) * 100).toFixed(2));

  return {
    costPerServing: cost,
    targetMarginPercent: targetMargin,
    recommendedSellingPrice,
    resultingProfit,
    resultingMarginPercent,
  };
}

/**
 * Calculates complete financial metrics for a recipe.
 *
 * Formulas:
 * Total Recipe Cost = sum of all ingredient costs
 * Cost Per Serving = Total Recipe Cost / Servings
 * Gross Profit Per Serving = Selling Price - Cost Per Serving
 * Gross Margin % = (Gross Profit / Selling Price) × 100
 * Food Cost % = (Cost Per Serving / Selling Price) × 100
 *
 * @param {Object} recipe - Recipe document or plain object with populated ingredients
 * @param {Object} priceOverrides - Optional map of ingredientId -> price for simulations
 * @param {number} targetMarginPercent - Target margin for recommended selling price (default: 70)
 * @returns {Object} Complete financial and cost analysis
 */
export function calculateRecipeFinancials(recipe, priceOverrides = {}, targetMarginPercent = 70) {
  const servings = Number(recipe.servings) > 0 ? Number(recipe.servings) : 1;
  const sellingPrice = Number(recipe.sellingPrice) >= 0 ? Number(recipe.sellingPrice) : 0;

  let totalCost = 0;
  const ingredientBreakdown = [];
  const warnings = [];

  if (Array.isArray(recipe.ingredients)) {
    for (const item of recipe.ingredients) {
      const ingDoc = item.ingredient;
      const ingredientId = ingDoc?._id?.toString() || item.ingredient?.toString();
      const rawQuantity = Number(item.quantity) || 0;
      const recipeUnit = item.unit || ingDoc?.unit;
      const priceOverride = priceOverrides[ingredientId];

      const evaluated = calculateIngredientCost(ingDoc, rawQuantity, recipeUnit, priceOverride);
      totalCost += evaluated.rawCost;

      if (evaluated.warning) {
        warnings.push(`${evaluated.name}: ${evaluated.warning}`);
      }

      ingredientBreakdown.push(evaluated);
    }
  }

  const roundedTotalCost = Number(totalCost.toFixed(2));
  const costPerServing = Number((totalCost / servings).toFixed(2));
  const grossProfit = Number((sellingPrice - costPerServing).toFixed(2));

  // Gross Margin & Food Cost Percentage (safe handling of zero selling price)
  let grossMarginPercent = 0;
  let foodCostPercent = 0;

  if (sellingPrice > 0) {
    grossMarginPercent = Number((((sellingPrice - costPerServing) / sellingPrice) * 100).toFixed(2));
    foodCostPercent = Number(((costPerServing / sellingPrice) * 100).toFixed(2));

    if (sellingPrice < costPerServing) {
      warnings.push(
        `Loss Warning: Selling price (₹${sellingPrice.toFixed(2)}) is below cost per serving (₹${costPerServing.toFixed(2)}). Gross margin is negative (${grossMarginPercent}%).`
      );
    }
  } else {
    warnings.push('Selling price is zero or not set. Gross margin and food cost percentage cannot be evaluated.');
  }

  // Calculate percentage of total cost for each ingredient and sort descending
  const enrichedBreakdown = ingredientBreakdown.map((item) => ({
    ...item,
    costPercentage: roundedTotalCost > 0 ? Number(((item.cost / roundedTotalCost) * 100).toFixed(1)) : 0,
  }));
  enrichedBreakdown.sort((a, b) => b.cost - a.cost);

  // Recommended Selling Price calculation
  let priceRecommendation = null;
  try {
    const validTargetMargin = targetMarginPercent > 0 && targetMarginPercent < 100 ? targetMarginPercent : 70;
    priceRecommendation = calculateRecommendedSellingPrice(costPerServing, validTargetMargin);
  } catch (recErr) {
    console.warn('Recommended price calculation skipped:', recErr.message);
  }

  return {
    _id: recipe._id,
    name: recipe.name,
    description: recipe.description || '',
    category: recipe.category,
    sellingPrice,
    servings,
    prepTime: recipe.prepTime || '',
    cookTime: recipe.cookTime || '',
    instructions: recipe.instructions || [],
    servingSuggestion: recipe.servingSuggestion || '',
    totalCost: roundedTotalCost,
    costPerServing,
    grossProfit,
    grossMarginPercent,
    foodCostPercent,
    isProfitable: grossProfit > 0,
    warnings,
    isDemo: Boolean(recipe.isDemo),
    recommendedPrice: priceRecommendation,
    ingredientBreakdown: enrichedBreakdown,
    createdAt: recipe.createdAt,
    updatedAt: recipe.updatedAt,
  };
}

/**
 * Performs Ingredient Price Sensitivity Analysis on a recipe.
 * Determines top cost drivers and simulates price hikes (+10%, +25%, +50%).
 */
export function analyzeIngredientSensitivity(recipe, targetMarginPercent = 70) {
  const baseline = calculateRecipeFinancials(recipe, {}, targetMarginPercent);
  const servings = baseline.servings;
  const currentSellingPrice = baseline.sellingPrice;

  const sensitivityResults = baseline.ingredientBreakdown.map((item) => {
    const hikes = [10, 25, 50];
    const hikeScenarios = hikes.map((percentage) => {
      const simulatedPrice = Number((item.pricePerUnit * (1 + percentage / 100)).toFixed(2));
      const simulatedItemCost = Number((simulatedPrice * item.convertedQuantity).toFixed(4));
      const costDelta = Number((simulatedItemCost - item.cost).toFixed(2));

      const newTotalCost = baseline.totalCost + costDelta;
      const newCostPerServing = Number((newTotalCost / servings).toFixed(2));
      const newGrossProfit = Number((currentSellingPrice - newCostPerServing).toFixed(2));
      const newMarginPercent =
        currentSellingPrice > 0
          ? Number((((currentSellingPrice - newCostPerServing) / currentSellingPrice) * 100).toFixed(2))
          : 0;

      const marginDrop = Number((baseline.grossMarginPercent - newMarginPercent).toFixed(2));

      // Calculate suggested selling price to maintain target margin
      const targetRatio = 1 - targetMarginPercent / 100;
      const suggestedPriceForTarget =
        targetRatio > 0 ? Number((newCostPerServing / targetRatio).toFixed(2)) : currentSellingPrice;

      return {
        hikePercentage: percentage,
        simulatedPrice,
        costDeltaPerBatch: costDelta,
        newCostPerServing,
        newGrossProfit,
        newMarginPercent,
        marginDrop,
        suggestedSellingPrice: suggestedPriceForTarget,
      };
    });

    return {
      ingredientId: item.ingredientId,
      name: item.name,
      category: item.category,
      unit: item.baseUnit,
      currentPricePerUnit: item.pricePerUnit,
      quantityUsed: item.rawQuantity,
      recipeUnit: item.recipeUnit,
      convertedQuantity: item.convertedQuantity,
      currentCost: item.cost,
      costPercentageOfDish: item.costPercentage,
      sensitivityRank: item.costPercentage >= 30 ? 'HIGH' : item.costPercentage >= 15 ? 'MEDIUM' : 'LOW',
      scenarios: hikeScenarios,
    };
  });

  return {
    recipeId: baseline._id,
    recipeName: baseline.name,
    category: baseline.category,
    servings: baseline.servings,
    sellingPrice: baseline.sellingPrice,
    baselineCostPerServing: baseline.costPerServing,
    baselineGrossMargin: baseline.grossMarginPercent,
    targetMargin: targetMarginPercent,
    topCostDrivers: baseline.ingredientBreakdown.slice(0, 3).map((i) => ({
      name: i.name,
      share: `${i.costPercentage}% of recipe cost`,
    })),
    ingredientsSensitivity: sensitivityResults,
  };
}

/**
 * Classifies recipes using the classic Restaurant Menu Engineering Matrix (Kasavana & Smith model).
 * Categorizes dishes into: Stars (High Profit, High Popularity), Plowhorses (Low Profit, High Popularity),
 * Puzzles (High Profit, Low Popularity), and Dogs (Low Profit, Low Popularity).
 */
export function classifyMenuEngineeringMatrix(evaluatedRecipes = []) {
  if (evaluatedRecipes.length === 0) return [];

  const totalMargin = evaluatedRecipes.reduce((sum, r) => sum + r.grossMarginPercent, 0);
  const avgMargin = totalMargin / evaluatedRecipes.length;

  const totalProfit = evaluatedRecipes.reduce((sum, r) => sum + r.grossProfit, 0);
  const avgProfit = totalProfit / evaluatedRecipes.length;

  const totalServings = evaluatedRecipes.reduce((sum, r) => sum + (r.servings || 1), 0);
  const avgServings = totalServings / evaluatedRecipes.length;

  return evaluatedRecipes.map((r) => {
    const isHighProfit = r.grossMarginPercent >= avgMargin || r.grossProfit >= avgProfit;
    const isHighPopularity = (r.servings || 1) >= avgServings;

    let quadrant = 'Dog';
    let strategy = '';
    let icon = '🐕';

    if (isHighProfit && isHighPopularity) {
      quadrant = 'Star';
      icon = '🌟';
      strategy = 'Top performer. Maintain quality and consistent portioning. Feature prominently on high-visibility menu sections.';
    } else if (!isHighProfit && isHighPopularity) {
      quadrant = 'Plowhorse';
      icon = '🐎';
      strategy = 'High customer demand but sub-par margin. Test slight incremental price hikes or re-engineer ingredient portions to reduce food cost.';
    } else if (isHighProfit && !isHighPopularity) {
      quadrant = 'Puzzle';
      icon = '🧩';
      strategy = 'High gross profit but low order volume. Reposition dish description, feature as chef special, or promote via staff recommendations.';
    } else {
      quadrant = 'Dog';
      icon = '🐕';
      strategy = 'Low profitability and low volume. Consider replacing with a seasonal specialty, revamping the recipe formula, or removing from menu.';
    }

    return {
      recipeId: r._id,
      name: r.name,
      category: r.category,
      sellingPrice: r.sellingPrice,
      costPerServing: r.costPerServing,
      grossProfit: r.grossProfit,
      grossMarginPercent: r.grossMarginPercent,
      foodCostPercent: r.foodCostPercent,
      servings: r.servings,
      quadrant,
      icon,
      strategy,
      isHighProfit,
      isHighPopularity,
      benchmarkAvgMargin: Number(avgMargin.toFixed(1)),
      benchmarkAvgProfit: Number(avgProfit.toFixed(2)),
    };
  });
}

/**
 * Calculates aggregate summary metrics across all recipes and ingredients for dashboard display.
 */
export function calculateDashboardSummary(recipes = [], ingredients = []) {
  const totalRecipes = recipes.length;
  const totalIngredients = ingredients.length;

  if (totalRecipes === 0) {
    return {
      totalRecipes: 0,
      totalIngredients,
      avgGrossMargin: 0,
      avgCostPerServing: 0,
      menuMatrix: [],
    };
  }

  const evaluatedRecipes = recipes.map((r) => calculateRecipeFinancials(r));

  const sumGrossMargin = evaluatedRecipes.reduce((sum, r) => sum + r.grossMarginPercent, 0);
  const sumCostPerServing = evaluatedRecipes.reduce((sum, r) => sum + r.costPerServing, 0);

  const avgGrossMargin = Number((sumGrossMargin / totalRecipes).toFixed(1));
  const avgCostPerServing = Number((sumCostPerServing / totalRecipes).toFixed(2));

  const menuMatrix = classifyMenuEngineeringMatrix(evaluatedRecipes);

  return {
    totalRecipes,
    totalIngredients,
    avgGrossMargin,
    avgCostPerServing,
    evaluatedRecipes,
    menuMatrix,
  };
}

