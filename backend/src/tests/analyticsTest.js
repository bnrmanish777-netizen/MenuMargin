import 'dotenv/config';
import assert from 'node:assert';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Recipe from '../models/Recipe.js';
import Sale from '../models/Sale.js';
import {
  getAnalyticsOverview,
  getRecipeProfitabilityAnalysis,
  recordSaleTransaction,
  getSalesAnalytics,
  getMenuEngineeringMatrix,
  getIngredientSpendingAnalysis,
  getAnalyticsTrends,
} from '../services/analyticsService.js';
import {
  generateProfitabilityCSV,
  generateSalesCSV,
} from '../services/reportService.js';

const API_BASE = 'http://localhost:5000/api';

console.log('\n======================================================');
console.log('🧪 MenuMargin Step 7: Advanced Analytics & BI Tests');
console.log('======================================================\n');

await connectDB();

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
// 1. ANALYTICS OVERVIEW & PROFITABILITY MATRIX
// -----------------------------------------------------------------------------
console.log('--- 1. Analytics Overview & Profitability Matrix ---');

asyncTest('Analytics overview aggregates recipe counts, margins, and extremes', async () => {
  const overview = await getAnalyticsOverview();
  assert.ok(overview.totalRecipes > 0);
  assert.ok(overview.totalIngredients > 0);
  assert.ok(overview.avgGrossMargin > 0);
  assert.ok(overview.avgFoodCostPercent > 0);
  assert.ok(overview.highestMarginRecipe !== null);
  assert.ok(overview.lowestMarginRecipe !== null);
  assert.ok(overview.mostExpensiveRecipe !== null);
});

asyncTest('Profitability matrix classifies dishes into margin status tiers', async () => {
  const analysis = await getRecipeProfitabilityAnalysis({ category: 'All', status: 'All' });
  assert.ok(analysis.totalEvaluated > 0);
  assert.ok(analysis.recipes.length > 0);

  const sample = analysis.recipes[0];
  assert.ok(sample.sellingPrice > 0);
  assert.ok(sample.costPerServing > 0);
  assert.ok(sample.grossProfit !== undefined);
  assert.ok(sample.status); // High Margin, Moderate Margin, Low Margin, Loss Making
});

asyncTest('Profitability matrix filtering by status and category', async () => {
  const filtered = await getRecipeProfitabilityAnalysis({ category: 'Main Course' });
  assert.ok(filtered.recipes.every((r) => r.category === 'Main Course'));
});

// -----------------------------------------------------------------------------
// 2. SALES RECORDING & REVENUE / PROFIT CALCULATIONS
// -----------------------------------------------------------------------------
console.log('\n--- 2. Sales Recording & Calculations ---');

asyncTest('Sales recording calculates revenue, preparation cost, and gross profit', async () => {
  const recipe = await Recipe.findOne({ name: 'Paneer Butter Masala' }).populate('ingredients.ingredient');
  assert.ok(recipe, 'Paneer Butter Masala should exist');

  const quantity = 3;
  const unitPrice = 220;

  const sale = await recordSaleTransaction({
    recipeId: recipe._id,
    quantitySold: quantity,
    unitPrice,
    notes: 'Unit Test Lunch Sale',
  });

  assert.strictEqual(sale.quantitySold, 3);
  assert.strictEqual(sale.unitPrice, 220);
  assert.strictEqual(sale.totalRevenue, 660.0); // 3 * 220 = 660

  // Cost per serving for Paneer Butter Masala is ~₹57.74, so 3 * 57.74 = 173.22
  assert.ok(sale.totalCost > 150 && sale.totalCost < 190);
  assert.strictEqual(sale.grossProfit, Number((sale.totalRevenue - sale.totalCost).toFixed(2)));
  assert.ok(sale.grossMarginPercent > 70);

  // Clean up test sale
  await Sale.findByIdAndDelete(sale._id);
});

asyncTest('Sales recording rejects non-positive or non-integer quantities', async () => {
  const recipe = await Recipe.findOne();
  assert.ok(recipe);

  await assert.rejects(
    async () => {
      await recordSaleTransaction({
        recipeId: recipe._id,
        quantitySold: 0,
      });
    },
    /Quantity sold must be a positive integer/
  );

  await assert.rejects(
    async () => {
      await recordSaleTransaction({
        recipeId: recipe._id,
        quantitySold: 2.5, // non-integer
      });
    },
    /Quantity sold must be a positive integer/
  );
});

// -----------------------------------------------------------------------------
// 3. MENU ENGINEERING MATRIX (BCG MATRIX)
// -----------------------------------------------------------------------------
console.log('\n--- 3. Menu Engineering Matrix (BCG Classification) ---');

asyncTest('Menu engineering matrix classifies recipes based on actual sales volumes', async () => {
  const matrix = await getMenuEngineeringMatrix('30d');
  assert.strictEqual(matrix.hasSalesData, true);
  assert.ok(matrix.totalPortionsSold > 0);
  assert.ok(matrix.benchmarks.popularityThreshold > 0);
  assert.ok(matrix.benchmarks.profitThreshold > 0);

  // Check classified recipes
  assert.ok(matrix.recipes.length > 0);
  const validQuadrants = ['STAR', 'PLOWHORSE', 'PUZZLE', 'DOG'];
  for (const r of matrix.recipes) {
    assert.ok(validQuadrants.includes(r.quadrant));
    assert.ok(r.actionItem.length > 0);
  }
});

asyncTest('Menu engineering handles empty sales date range without crashing', async () => {
  // Query a date in the past where zero sales exist (e.g. year 2020)
  const emptyMatrix = await getMenuEngineeringMatrix('custom', '2020-01-01', '2020-01-05');
  assert.strictEqual(emptyMatrix.hasSalesData, false);
  assert.ok(emptyMatrix.message.includes('No sales transactions recorded'));
});

// -----------------------------------------------------------------------------
// 4. REPORT GENERATION (CSV & PDF)
// -----------------------------------------------------------------------------
console.log('\n--- 4. Business Report Generation (CSV & PDF) ---');

test('Profitability CSV generator produces RFC 4180 compliant CSV', () => {
  const sample = [
    {
      name: 'Paneer Butter Masala',
      category: 'Main Course',
      servings: 2,
      sellingPrice: 220,
      costPerServing: 57.74,
      grossProfit: 162.26,
      grossMarginPercent: 73.75,
      foodCostPercent: 26.25,
      status: 'High Margin',
      recommendedSellingPrice: 200,
    },
  ];

  const csv = generateProfitabilityCSV(sample);
  assert.ok(csv.includes('Recipe Name,Category,Portion Servings'));
  assert.ok(csv.includes('"Paneer Butter Masala"'));
  assert.ok(csv.includes('73.75'));
});

test('Sales CSV generator produces formatted transaction log with totals', () => {
  const salesSample = [
    {
      _id: 'sale123',
      saleDate: new Date('2026-11-01'),
      recipeName: 'Veg Fried Rice',
      category: 'Rice',
      quantitySold: 5,
      unitPrice: 150,
      unitCost: 14.1,
      totalRevenue: 750,
      totalCost: 70.5,
      grossProfit: 679.5,
      grossMarginPercent: 90.6,
      notes: 'Lunch buffet',
    },
  ];

  const csv = generateSalesCSV(salesSample, 'November 2026');
  assert.ok(csv.includes('Quantity Sold (Portions)'));
  assert.ok(csv.includes('"Veg Fried Rice"'));
  assert.ok(csv.includes('TOTALS'));
});

// -----------------------------------------------------------------------------
// 5. LIVE REST API ENDPOINTS
// -----------------------------------------------------------------------------
console.log('\n--- 5. Live Step 7 REST API Endpoints ---');

asyncTest('GET /api/analytics/overview returns 200 OK', async () => {
  const res = await fetch(`${API_BASE}/analytics/overview`);
  assert.strictEqual(res.status, 200);
  const json = await res.json();
  assert.strictEqual(json.success, true);
  assert.ok(json.data.totalRecipes > 0);
});

asyncTest('GET /api/analytics/profitability returns 200 OK', async () => {
  const res = await fetch(`${API_BASE}/analytics/profitability?category=All`);
  assert.strictEqual(res.status, 200);
  const json = await res.json();
  assert.strictEqual(json.success, true);
  assert.ok(json.data.recipes.length > 0);
});

asyncTest('GET /api/analytics/sales returns 200 OK with date range', async () => {
  const res = await fetch(`${API_BASE}/analytics/sales?period=30d`);
  assert.strictEqual(res.status, 200);
  const json = await res.json();
  assert.strictEqual(json.success, true);
  assert.strictEqual(json.data.hasSalesData, true);
  assert.ok(json.data.totalRevenue > 0);
});

asyncTest('GET /api/analytics/menu-engineering returns 200 OK', async () => {
  const res = await fetch(`${API_BASE}/analytics/menu-engineering?period=30d`);
  assert.strictEqual(res.status, 200);
  const json = await res.json();
  assert.strictEqual(json.success, true);
  assert.ok(json.data.recipes.length > 0);
});

asyncTest('GET /api/analytics/ingredients returns 200 OK', async () => {
  const res = await fetch(`${API_BASE}/analytics/ingredients?period=30d`);
  assert.strictEqual(res.status, 200);
  const json = await res.json();
  assert.strictEqual(json.success, true);
  assert.ok(json.data.formulaCostDistribution.length > 0);
});

asyncTest('GET /api/analytics/trends returns 200 OK', async () => {
  const res = await fetch(`${API_BASE}/analytics/trends?period=30d`);
  assert.strictEqual(res.status, 200);
  const json = await res.json();
  assert.strictEqual(json.success, true);
  assert.ok(json.data.profitabilitySeries.length > 0);
});

asyncTest('POST /api/sales validates and creates a new sale transaction', async () => {
  const recRes = await fetch(`${API_BASE}/recipes`);
  const recJson = await recRes.json();
  const sample = recJson.data[0];

  const res = await fetch(`${API_BASE}/sales`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      recipe: sample._id,
      quantitySold: 2,
      notes: 'API integration test sale',
    }),
  });

  assert.strictEqual(res.status, 201);
  const json = await res.json();
  assert.strictEqual(json.success, true);
  assert.strictEqual(json.data.quantitySold, 2);

  // Clean up
  await Sale.findByIdAndDelete(json.data._id);
});

asyncTest('GET /api/reports/profitability?format=csv returns text/csv', async () => {
  const res = await fetch(`${API_BASE}/reports/profitability?format=csv`);
  assert.strictEqual(res.status, 200);
  assert.ok(res.headers.get('content-type').includes('text/csv'));
  const text = await res.text();
  assert.ok(text.includes('Recipe Name,Category'));
});

asyncTest('GET /api/reports/profitability?format=pdf returns application/pdf stream', async () => {
  const res = await fetch(`${API_BASE}/reports/profitability?format=pdf`);
  assert.strictEqual(res.status, 200);
  assert.ok(res.headers.get('content-type').includes('application/pdf'));
  const buffer = await res.arrayBuffer();
  assert.ok(buffer.byteLength > 1000); // Valid PDF stream
});

asyncTest('GET /api/reports/sales?format=csv returns sales CSV', async () => {
  const res = await fetch(`${API_BASE}/reports/sales?format=csv&period=30d`);
  assert.strictEqual(res.status, 200);
  assert.ok(res.headers.get('content-type').includes('text/csv'));
  const text = await res.text();
  assert.ok(text.includes('Sale ID,Date,Recipe Name'));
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
    console.log('🎉 ALL STEP 7 ADVANCED ANALYTICS TESTS PASSED!\n');
  }
  await mongoose.connection.close();
}

runAll();

