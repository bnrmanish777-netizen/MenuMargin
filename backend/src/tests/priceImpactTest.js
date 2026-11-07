import 'dotenv/config';
import assert from 'node:assert';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Ingredient from '../models/Ingredient.js';
import Recipe from '../models/Recipe.js';
import PriceHistory from '../models/PriceHistory.js';
import {
  recordPriceChange,
  simulateIngredientPriceChange,
  getAffectedRecipesForIngredient,
  getPriceImpactDashboardData,
} from '../services/priceImpactService.js';

const API_BASE = 'http://localhost:5000/api';

console.log('\n======================================================');
console.log('🧪 MenuMargin Step 6: Ingredient Price Impact Test Suite');
console.log('======================================================\n');

// Connect to MongoDB Atlas for service tests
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
// 1. PRICE HISTORY RECORDING & MATHEMATICAL ACCURACY
// -----------------------------------------------------------------------------
console.log('--- 1. Price History Tracking & Calculations ---');

asyncTest('Price history creation: calculates diff & percentage correctly', async () => {
  const dummyId = new mongoose.Types.ObjectId();
  const history = await recordPriceChange({
    ingredientId: dummyId,
    ingredientName: 'Test Cashews',
    unit: 'kg',
    previousPrice: 800,
    newPrice: 1000,
    supplier: 'Nut Wholesale Ltd',
    reason: 'Import Tariff Increase',
  });

  assert.ok(history !== null);
  assert.strictEqual(history.previousPrice, 800);
  assert.strictEqual(history.newPrice, 1000);
  assert.strictEqual(history.priceDifference, 200); // 1000 - 800 = +200
  assert.strictEqual(history.percentageChange, 25); // (200 / 800) * 100 = 25%

  // Cleanup dummy
  await PriceHistory.findByIdAndDelete(history._id);
});

asyncTest('Price history creation: handles price reduction accurately', async () => {
  const dummyId = new mongoose.Types.ObjectId();
  const history = await recordPriceChange({
    ingredientId: dummyId,
    ingredientName: 'Test Tomatoes',
    unit: 'kg',
    previousPrice: 50,
    newPrice: 40,
  });

  assert.strictEqual(history.priceDifference, -10); // 40 - 50 = -10
  assert.strictEqual(history.percentageChange, -20); // (-10 / 50) * 100 = -20%

  await PriceHistory.findByIdAndDelete(history._id);
});

asyncTest('Price history creation: no record created if price is unchanged', async () => {
  const dummyId = new mongoose.Types.ObjectId();
  const history = await recordPriceChange({
    ingredientId: dummyId,
    ingredientName: 'Unchanged Salt',
    unit: 'kg',
    previousPrice: 20,
    newPrice: 20,
  });

  assert.strictEqual(history, null);
});

// -----------------------------------------------------------------------------
// 2. AFFECTED RECIPES IDENTIFICATION & COST RECALCULATION
// -----------------------------------------------------------------------------
console.log('\n--- 2. Affected Recipe Identification & Cost Recalculation ---');

asyncTest('Affected recipe identification: finds dishes using Paneer', async () => {
  const paneer = await Ingredient.findOne({ name: 'Paneer' });
  assert.ok(paneer, 'Paneer ingredient must exist');

  const affected = await getAffectedRecipesForIngredient(paneer._id);
  assert.ok(affected.length > 0, 'Paneer must affect at least 1 recipe');
  assert.ok(
    affected.some((r) => r.recipeName === 'Paneer Butter Masala'),
    'Paneer Butter Masala should be identified as affected'
  );
});

asyncTest('Affected recipe recalculation: calculates deltas for totalCost and grossMargin', async () => {
  const paneer = await Ingredient.findOne({ name: 'Paneer' });
  const simulatedPrice = 450; // Current is 350, hike of +100

  const affected = await getAffectedRecipesForIngredient(paneer._id, simulatedPrice, 70);
  const pbm = affected.find((r) => r.recipeName === 'Paneer Butter Masala');
  assert.ok(pbm, 'Paneer Butter Masala found in simulation');

  // Paneer Butter Masala uses 200g of paneer.
  // At ₹350/kg, 200g = ₹70.00.
  // At ₹450/kg, 200g = ₹90.00.
  // Delta in batch total cost should be +₹20.00.
  assert.strictEqual(pbm.deltaTotalCost, 20.0);
  // Servings = 2, so delta per serving should be +₹10.00.
  assert.strictEqual(pbm.deltaCostPerServing, 10.0);
  // Gross profit should drop by ₹10.00.
  assert.strictEqual(pbm.deltaGrossProfit, -10.0);
  // Gross margin % drops accordingly
  assert.ok(pbm.deltaGrossMarginPercent < 0);
  // Recommended selling price should be calculated
  assert.ok(pbm.recommendedSellingPrice > pbm.sellingPrice);
  assert.ok(pbm.requiredPriceIncrease > 0);
});

// -----------------------------------------------------------------------------
// 3. SIMULATION WITHOUT DATABASE MUTATION
// -----------------------------------------------------------------------------
console.log('\n--- 3. Price Simulation Without Database Mutation ---');

asyncTest('Simulation purity: does NOT mutate database records or prices', async () => {
  const paneer = await Ingredient.findOne({ name: 'Paneer' });
  const originalPrice = paneer.pricePerUnit;
  const originalUpdatedAt = paneer.updatedAt;

  // Run simulation with a drastic price hike (₹600/kg)
  const simulation = await simulateIngredientPriceChange(paneer._id, 600, 70);

  assert.strictEqual(simulation.isSimulation, true);
  assert.strictEqual(simulation.ingredient.simulatedPrice, 600);
  assert.strictEqual(simulation.ingredient.currentPrice, originalPrice);
  assert.ok(simulation.affectedRecipesCount > 0);

  // Verify MongoDB document was completely untouched
  const verifiedPaneer = await Ingredient.findById(paneer._id);
  assert.strictEqual(verifiedPaneer.pricePerUnit, originalPrice, 'Ingredient price MUST NOT change in DB');
  assert.strictEqual(
    verifiedPaneer.updatedAt.getTime(),
    originalUpdatedAt.getTime(),
    'Ingredient updatedAt MUST NOT change'
  );
});

// -----------------------------------------------------------------------------
// 4. PRICE IMPACT DASHBOARD AGGREGATION & TRENDS
// -----------------------------------------------------------------------------
console.log('\n--- 4. Dashboard Summary & Smart Business Insights ---');

asyncTest('Dashboard summary: aggregates price changes, monthly trends, and rule-based insights', async () => {
  const summary = await getPriceImpactDashboardData(70);

  assert.ok(summary.totalPriceChanges > 0);
  assert.ok(summary.totalIngredientsWithHistory > 0);
  assert.ok(summary.totalAffectedRecipes > 0);
  assert.ok(Array.isArray(summary.monthlyTrends));
  assert.ok(summary.monthlyTrends.length > 0);
  assert.ok(Array.isArray(summary.smartInsights));
  assert.ok(summary.smartInsights.length > 0);

  // Verify smart insights are formatted correctly
  const firstInsight = summary.smartInsights[0];
  assert.ok(firstInsight.type);
  assert.ok(firstInsight.title);
  assert.ok(firstInsight.message);
});

// -----------------------------------------------------------------------------
// 5. REST API ENDPOINTS VALIDATION
// -----------------------------------------------------------------------------
console.log('\n--- 5. Live Step 6 REST API Endpoints ---');

asyncTest('GET /api/impact/summary returns 200 with dashboard metrics', async () => {
  const res = await fetch(`${API_BASE}/impact/summary?targetMargin=70`);
  assert.strictEqual(res.status, 200);
  const json = await res.json();
  assert.strictEqual(json.success, true);
  assert.ok(json.data.totalPriceChanges !== undefined);
  assert.ok(json.data.smartInsights.length > 0);
});

asyncTest('POST /api/impact/simulate returns simulated impact without DB changes', async () => {
  const ingRes = await fetch(`${API_BASE}/ingredients?search=Paneer`);
  const ingJson = await ingRes.json();
  const paneer = ingJson.data.find((i) => i.name.toLowerCase() === 'paneer');
  assert.ok(paneer);

  const res = await fetch(`${API_BASE}/impact/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ingredientId: paneer._id,
      simulatedPrice: 420,
      targetMargin: 70,
    }),
  });

  assert.strictEqual(res.status, 200);
  const json = await res.json();
  assert.strictEqual(json.success, true);
  assert.strictEqual(json.data.isSimulation, true);
  assert.strictEqual(json.data.ingredient.simulatedPrice, 420);
  assert.strictEqual(json.data.ingredient.currentPrice, paneer.pricePerUnit);

  // Check that paneer price in DB is still intact
  const verifyRes = await fetch(`${API_BASE}/ingredients/${paneer._id}`);
  const verifyJson = await verifyRes.json();
  assert.strictEqual(verifyJson.data.pricePerUnit, paneer.pricePerUnit);
});

asyncTest('POST /api/impact/simulate validates input parameters', async () => {
  // Missing ingredientId
  const r1 = await fetch(`${API_BASE}/impact/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ simulatedPrice: 400 }),
  });
  assert.strictEqual(r1.status, 400);

  // Invalid target margin (e.g. 150%)
  const r2 = await fetch(`${API_BASE}/impact/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ingredientId: '6aeedc9056be780ada140fd0',
      simulatedPrice: 400,
      targetMargin: 150,
    }),
  });
  assert.strictEqual(r2.status, 400);
});

asyncTest('GET /api/impact/affected-recipes/:ingredientId returns list with deltas', async () => {
  const ingRes = await fetch(`${API_BASE}/ingredients?search=Tomato`);
  const ingJson = await ingRes.json();
  const tomato = ingJson.data.find((i) => i.name.toLowerCase() === 'tomato');
  assert.ok(tomato);

  const res = await fetch(`${API_BASE}/impact/affected-recipes/${tomato._id}?simulatedPrice=60`);
  assert.strictEqual(res.status, 200);
  const json = await res.json();
  assert.strictEqual(json.success, true);
  assert.ok(json.count > 0);
  assert.strictEqual(json.ingredient.simulatedPrice, 60);
});

asyncTest('GET /api/ingredients/price-history returns recent price logs', async () => {
  const res = await fetch(`${API_BASE}/ingredients/price-history?limit=10`);
  assert.strictEqual(res.status, 200);
  const json = await res.json();
  assert.strictEqual(json.success, true);
  assert.ok(json.data.length > 0);
});

asyncTest('GET /api/ingredients/:id/price-history returns logs for specific ingredient', async () => {
  const ingRes = await fetch(`${API_BASE}/ingredients?search=Butter`);
  const ingJson = await ingRes.json();
  const butter = ingJson.data.find((i) => i.name.toLowerCase() === 'butter');
  assert.ok(butter);

  const res = await fetch(`${API_BASE}/ingredients/${butter._id}/price-history`);
  assert.strictEqual(res.status, 200);
  const json = await res.json();
  assert.strictEqual(json.success, true);
  assert.ok(json.data.length > 0);
  assert.strictEqual(json.ingredient.name, 'Butter');
});

asyncTest('PUT /api/ingredients/:id logs price history automatically on price change', async () => {
  const ingRes = await fetch(`${API_BASE}/ingredients?search=Potato`);
  const ingJson = await ingRes.json();
  const potato = ingJson.data.find((i) => i.name.toLowerCase() === 'potato');
  assert.ok(potato);

  const originalPrice = potato.pricePerUnit;
  const newPrice = 28.5;

  const updateRes = await fetch(`${API_BASE}/ingredients/${potato._id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      pricePerUnit: newPrice,
      priceChangeReason: 'Automated Test Price Fluctuation',
    }),
  });

  assert.strictEqual(updateRes.status, 200);
  const updateJson = await updateRes.json();
  assert.strictEqual(updateJson.priceHistoryLogged, true);
  assert.strictEqual(updateJson.priceHistory.newPrice, newPrice);
  assert.strictEqual(updateJson.priceHistory.previousPrice, originalPrice);

  // Restore original price
  await fetch(`${API_BASE}/ingredients/${potato._id}`, {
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
    console.log('🎉 ALL STEP 6 PRICE IMPACT TESTS PASSED!\n');
  }
  await mongoose.connection.close();
}

runAll();
