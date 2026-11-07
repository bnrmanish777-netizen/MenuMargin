import assert from 'node:assert';
import {
  calculateIngredientCost,
  calculateRecipeFinancials,
  calculateRecommendedSellingPrice,
} from '../services/recipeCalculationService.js';
import { convertQuantity } from '../utils/unitConverter.js';

const API_BASE = 'http://localhost:5000/api';

console.log('\n======================================================');
console.log('🧪 MenuMargin Step 5: Advanced Cost Engine Test Suite');
console.log('======================================================\n');

let passedTests = 0;
let totalTests = 0;
const asyncTasks = [];

function test(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  ✅ PASS: ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ❌ FAIL: ${name}`);
    console.error(`     Error: ${err.message}`);
    process.exitCode = 1;
  }
}

function asyncTest(name, fn) {
  totalTests++;
  const task = (async () => {
    try {
      await fn();
      console.log(`  ✅ PASS: ${name}`);
      passedTests++;
    } catch (err) {
      console.error(`  ❌ FAIL: ${name}`);
      console.error(`     Error: ${err.message}`);
      process.exitCode = 1;
    }
  })();
  asyncTasks.push(task);
}

// -----------------------------------------------------------------------------
// 1. UNIT CONVERSIONS & NORMALIZATION
// -----------------------------------------------------------------------------
console.log('--- 1. Unit Conversions & Normalization ---');

test('Gram to kilogram conversion (200 g -> 0.2 kg)', () => {
  const conv = convertQuantity(200, 'g', 'kg');
  assert.strictEqual(conv.convertedQuantity, 0.2);
  assert.strictEqual(conv.factor, 0.001);
});

test('Millilitre to litre conversion (100 ml -> 0.1 litre)', () => {
  const conv = convertQuantity(100, 'ml', 'litre');
  assert.strictEqual(conv.convertedQuantity, 0.1);
  assert.strictEqual(conv.factor, 0.001);
});

test('Piece to dozen count conversion (6 piece -> 0.5 dozen)', () => {
  const conv = convertQuantity(6, 'piece', 'dozen');
  assert.strictEqual(conv.convertedQuantity, 0.5);
});

test('Incompatible units: Count vs Mass rejection', () => {
  assert.throws(
    () => convertQuantity(5, 'piece', 'kg'),
    /Incompatible unit conversion/
  );
});

// -----------------------------------------------------------------------------
// 2. INGREDIENT COST CALCULATIONS
// -----------------------------------------------------------------------------
console.log('\n--- 2. Ingredient Cost Calculations ---');

test('200 g paneer @ ₹350/kg = ₹70.00', () => {
  const paneerDoc = { _id: 'ing1', name: 'Paneer', unit: 'kg', pricePerUnit: 350 };
  const res = calculateIngredientCost(paneerDoc, 200, 'g');
  assert.strictEqual(res.convertedQuantity, 0.2);
  assert.strictEqual(res.cost, 70.0);
  assert.strictEqual(res.warning, null);
});

test('30 g butter @ ₹550/kg = ₹16.50', () => {
  const butterDoc = { _id: 'ing2', name: 'Butter', unit: 'kg', pricePerUnit: 550 };
  const res = calculateIngredientCost(butterDoc, 30, 'g');
  assert.strictEqual(res.convertedQuantity, 0.03);
  assert.strictEqual(res.cost, 16.5);
  assert.strictEqual(res.warning, null);
});

test('100 ml milk @ ₹62.09/litre = ₹6.21', () => {
  const milkDoc = { _id: 'ing3', name: 'Milk', unit: 'litre', pricePerUnit: 62.09 };
  const res = calculateIngredientCost(milkDoc, 100, 'ml');
  assert.strictEqual(res.convertedQuantity, 0.1);
  assert.strictEqual(res.cost, 6.21);
});

test('Missing ingredient price triggers warning', () => {
  const noPriceDoc = { _id: 'ing4', name: 'Spices', unit: 'kg', pricePerUnit: 0 };
  const res = calculateIngredientCost(noPriceDoc, 50, 'g');
  assert.ok(res.warning !== null);
  assert.ok(res.warning.includes('zero or unavailable'));
});

test('Negative quantity is rejected by calculation engine', () => {
  const doc = { _id: 'ing5', name: 'Sugar', unit: 'kg', pricePerUnit: 40 };
  assert.throws(
    () => calculateIngredientCost(doc, -10, 'g'),
    /Quantity must be a non-negative number/
  );
});

// -----------------------------------------------------------------------------
// 3. RECIPE TOTAL COST & PER-SERVING CALCULATIONS
// -----------------------------------------------------------------------------
console.log('\n--- 3. Recipe Cost & Margin Calculations ---');

test('Multiple ingredients cost aggregation and cost per serving', () => {
  const recipe = {
    name: 'Test Paneer Dish',
    sellingPrice: 200,
    servings: 2,
    ingredients: [
      {
        ingredient: { _id: 'i1', name: 'Paneer', unit: 'kg', pricePerUnit: 350 },
        quantity: 200,
        unit: 'g', // 0.2 kg * 350 = 70.00
      },
      {
        ingredient: { _id: 'i2', name: 'Butter', unit: 'kg', pricePerUnit: 550 },
        quantity: 30,
        unit: 'g', // 0.03 kg * 550 = 16.50
      },
    ],
  };

  const financials = calculateRecipeFinancials(recipe);
  // Total cost: 70 + 16.5 = 86.50
  assert.strictEqual(financials.totalCost, 86.5);
  // Cost per serving (2 servings): 86.5 / 2 = 43.25
  assert.strictEqual(financials.costPerServing, 43.25);
  // Gross profit: 200 - 43.25 = 156.75
  assert.strictEqual(financials.grossProfit, 156.75);
  // Gross margin %: (156.75 / 200) * 100 = 78.38%
  assert.strictEqual(financials.grossMarginPercent, 78.38);
  // Food cost %: (43.25 / 200) * 100 = 21.63%
  assert.strictEqual(financials.foodCostPercent, 21.63);
  assert.strictEqual(financials.isProfitable, true);
});

test('Different serving counts adjust cost per serving accordingly', () => {
  const baseRecipe = {
    name: 'Batch Scalability Test',
    sellingPrice: 100,
    ingredients: [
      {
        ingredient: { _id: 'i1', name: 'Flour', unit: 'kg', pricePerUnit: 40 },
        quantity: 1,
        unit: 'kg', // 40
      },
    ],
  };

  const serv1 = calculateRecipeFinancials({ ...baseRecipe, servings: 1 });
  assert.strictEqual(serv1.costPerServing, 40.0);

  const serv4 = calculateRecipeFinancials({ ...baseRecipe, servings: 4 });
  assert.strictEqual(serv4.costPerServing, 10.0);

  const serv10 = calculateRecipeFinancials({ ...baseRecipe, servings: 10 });
  assert.strictEqual(serv10.costPerServing, 4.0);
});

test('Safe handling of zero selling price', () => {
  const zeroSpRecipe = {
    name: 'Unpriced Recipe',
    sellingPrice: 0,
    servings: 1,
    ingredients: [
      {
        ingredient: { _id: 'i1', name: 'Dal', unit: 'kg', pricePerUnit: 120 },
        quantity: 100,
        unit: 'g', // 12
      },
    ],
  };

  const financials = calculateRecipeFinancials(zeroSpRecipe);
  assert.strictEqual(financials.costPerServing, 12.0);
  assert.strictEqual(financials.grossProfit, -12.0);
  assert.strictEqual(financials.grossMarginPercent, 0);
  assert.strictEqual(financials.foodCostPercent, 0);
  assert.ok(financials.warnings.length > 0);
  assert.ok(financials.warnings.some((w) => w.includes('zero or not set')));
});

test('Warning when selling price is below cost (loss-making dish)', () => {
  const lossRecipe = {
    name: 'Underpriced Special',
    sellingPrice: 30, // below cost 50
    servings: 1,
    ingredients: [
      {
        ingredient: { _id: 'i1', name: 'Cheese', unit: 'kg', pricePerUnit: 500 },
        quantity: 100,
        unit: 'g', // 50
      },
    ],
  };

  const financials = calculateRecipeFinancials(lossRecipe);
  assert.strictEqual(financials.costPerServing, 50.0);
  assert.strictEqual(financials.grossProfit, -20.0);
  assert.strictEqual(financials.isProfitable, false);
  assert.ok(financials.grossMarginPercent < 0);
  assert.ok(financials.warnings.some((w) => w.includes('Loss Warning')));
});

// -----------------------------------------------------------------------------
// 4. RECOMMENDED SELLING PRICE ENGINE
// -----------------------------------------------------------------------------
console.log('\n--- 4. Selling Price Recommendation Engine ---');

test('Recommended price formula verification: cost ₹80, margin 60% => ₹200', () => {
  // Recommended Selling Price = 80 / (1 - 0.60) = 80 / 0.40 = 200.00
  const result = calculateRecommendedSellingPrice(80, 60);
  assert.strictEqual(result.recommendedSellingPrice, 200.0);
  assert.strictEqual(result.resultingProfit, 120.0);
  assert.strictEqual(result.resultingMarginPercent, 60.0);
});

test('Recommended price for cost ₹50, target margin 75% => ₹200', () => {
  // 50 / (1 - 0.75) = 50 / 0.25 = 200.00
  const result = calculateRecommendedSellingPrice(50, 75);
  assert.strictEqual(result.recommendedSellingPrice, 200.0);
  assert.strictEqual(result.resultingProfit, 150.0);
  assert.strictEqual(result.resultingMarginPercent, 75.0);
});

test('Target margin boundary validation: rejects <= 0 or >= 100', () => {
  assert.throws(() => calculateRecommendedSellingPrice(80, 0), /Invalid target margin/);
  assert.throws(() => calculateRecommendedSellingPrice(80, -10), /Invalid target margin/);
  assert.throws(() => calculateRecommendedSellingPrice(80, 100), /Invalid target margin/);
  assert.throws(() => calculateRecommendedSellingPrice(80, 105), /Invalid target margin/);
});

// -----------------------------------------------------------------------------
// 5. LIVE API ENDPOINTS FOR COST ANALYSIS & RECALCULATION
// -----------------------------------------------------------------------------
console.log('\n--- 5. Live REST API Endpoints (Step 5) ---');

asyncTest('GET /api/recipes lists recipes with calculated financials', async () => {
  const res = await fetch(`${API_BASE}/recipes`);
  assert.strictEqual(res.status, 200);
  const json = await res.json();
  assert.strictEqual(json.success, true);
  assert.ok(json.data.length > 0);
  const first = json.data[0];
  assert.ok(first.costPerServing !== undefined);
  assert.ok(first.grossMarginPercent !== undefined);
  assert.ok(first.foodCostPercent !== undefined);
});

asyncTest('GET /api/recipes/:id/cost-analysis returns full breakdown & target recommendations', async () => {
  const listRes = await fetch(`${API_BASE}/recipes`);
  const listJson = await listRes.json();
  const sample = listJson.data.find((r) => r.name === 'Paneer Butter Masala') || listJson.data[0];

  const res = await fetch(`${API_BASE}/recipes/${sample._id}/cost-analysis?targetMargin=65`);
  assert.strictEqual(res.status, 200);
  const json = await res.json();
  assert.strictEqual(json.success, true);

  const data = json.data;
  assert.strictEqual(data.recipeName, sample.name);
  assert.ok(data.totalCost > 0);
  assert.ok(data.costPerServing > 0);
  assert.ok(data.grossProfit !== undefined);
  assert.ok(data.grossMarginPercent > 0);
  assert.ok(data.foodCostPercent > 0);
  assert.ok(Array.isArray(data.ingredientBreakdown));
  assert.ok(data.recommendedPrice !== null);
  assert.strictEqual(data.recommendedPrice.targetMarginPercent, 65);
});

asyncTest('GET /api/recipes/:id/recommended-price?targetMargin=60 returns calculated target price', async () => {
  const listRes = await fetch(`${API_BASE}/recipes`);
  const listJson = await listRes.json();
  const sample = listJson.data[0];

  const res = await fetch(`${API_BASE}/recipes/${sample._id}/recommended-price?targetMargin=60`);
  assert.strictEqual(res.status, 200);
  const json = await res.json();
  assert.strictEqual(json.success, true);

  const data = json.data;
  assert.strictEqual(data.targetMarginPercent, 60);
  // Verify expected formula
  const expectedPrice = Number((data.costPerServing / (1 - 0.60)).toFixed(2));
  assert.strictEqual(data.recommendedSellingPrice, expectedPrice);
});

asyncTest('GET /api/recipes/:id/recommended-price rejects invalid target margins (0% and 100%)', async () => {
  const listRes = await fetch(`${API_BASE}/recipes`);
  const listJson = await listRes.json();
  const sample = listJson.data[0];

  const res1 = await fetch(`${API_BASE}/recipes/${sample._id}/recommended-price?targetMargin=0`);
  assert.strictEqual(res1.status, 400);

  const res2 = await fetch(`${API_BASE}/recipes/${sample._id}/recommended-price?targetMargin=100`);
  assert.strictEqual(res2.status, 400);
});

asyncTest('POST /api/recipes/:id/recalculate performs fresh dynamic recalculation from DB', async () => {
  const listRes = await fetch(`${API_BASE}/recipes`);
  const listJson = await listRes.json();
  const sample = listJson.data[0];

  const res = await fetch(`${API_BASE}/recipes/${sample._id}/recalculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetMargin: 70 }),
  });

  assert.strictEqual(res.status, 200);
  const json = await res.json();
  assert.strictEqual(json.success, true);
  assert.ok(json.message.includes('successfully recalculated'));
  assert.strictEqual(json.data.name, sample.name);
  assert.ok(json.data.costPerServing > 0);
});

asyncTest('PUT /api/ingredients/:id triggers recalculation of affected recipes', async () => {
  // Find Paneer ingredient
  const ingRes = await fetch(`${API_BASE}/ingredients?search=Paneer`);
  const ingJson = await ingRes.json();
  const paneer = ingJson.data.find((i) => i.name.toLowerCase() === 'paneer');
  assert.ok(paneer, 'Paneer ingredient should exist');

  const originalPrice = paneer.pricePerUnit;
  const tempPrice = 360;

  // Update Paneer price
  const updateRes = await fetch(`${API_BASE}/ingredients/${paneer._id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pricePerUnit: tempPrice }),
  });

  assert.strictEqual(updateRes.status, 200);
  const updateJson = await updateRes.json();
  assert.strictEqual(updateJson.success, true);
  assert.ok(updateJson.affectedRecipesCount > 0, 'Should detect affected recipes referencing Paneer');
  assert.ok(
    updateJson.affectedRecipes.some((r) => r.name === 'Paneer Butter Masala'),
    'Paneer Butter Masala must be recalculated'
  );

  // Restore original price
  await fetch(`${API_BASE}/ingredients/${paneer._id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pricePerUnit: originalPrice }),
  });
});

// -----------------------------------------------------------------------------
// RUNNER & SUMMARY
// -----------------------------------------------------------------------------
async function runAll() {
  await Promise.all(asyncTasks);
  console.log('\n======================================================');
  console.log(`📊 Test Results: ${passedTests} Passed | ${totalTests - passedTests} Failed`);
  console.log('======================================================\n');
  if (passedTests === totalTests) {
    console.log('🎉 ALL STEP 5 ADVANCED COST ENGINE TESTS PASSED!\n');
  }
}

runAll();
