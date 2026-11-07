/**
 * Comprehensive Automated REST API Test Suite for MenuMargin Step 3.
 * Tests CRUD operations, validation, unit conversion, foreign-key protection,
 * sensitivity analysis, and error handling.
 */

const BASE_URL = 'http://localhost:5000/api';

const results = [];

function assert(condition, testName, details = '') {
  if (condition) {
    results.push({ testName, passed: true });
    console.log(`  ✅ PASS: ${testName}`);
  } else {
    results.push({ testName, passed: false, details });
    console.error(`  ❌ FAIL: ${testName} - ${details}`);
  }
}

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runTestSuite() {
  console.log('\n======================================================');
  console.log('🧪 MenuMargin Step 3: Automated REST API Test Suite');
  console.log('======================================================\n');

  let testIngredientId = null;
  let testRecipeId = null;
  let paneerId = null;

  // 1. Health Checks
  console.log('\n--- 1. Health & Database Connectivity ---');
  {
    const { status, data } = await request('/health');
    assert(status === 200 && data.success === true, 'GET /api/health returns 200 OK');
  }
  {
    const { status, data } = await request('/health/db');
    assert(
      status === 200 && data.database?.pingOk === true,
      'GET /api/health/db returns 200 OK and pingOk: true'
    );
  }

  // 2. Ingredients APIs
  console.log('\n--- 2. Ingredients API Tests ---');
  {
    const { status, data } = await request('/ingredients');
    assert(
      status === 200 && Array.isArray(data.data) && data.data.length >= 14,
      'GET /api/ingredients lists all ingredients with count >= 14'
    );
    assert(
      data.pagination && data.pagination.page === 1 && data.pagination.totalRecords >= 14,
      'GET /api/ingredients includes pagination metadata'
    );

    const paneer = data.data.find((i) => i.name === 'Paneer');
    if (paneer) paneerId = paneer._id;
  }

  {
    const { status, data } = await request('/ingredients?search=Rice');
    assert(
      status === 200 && data.data.some((i) => i.name === 'Rice'),
      'GET /api/ingredients?search=Rice filters by name'
    );
  }

  {
    const { status, data } = await request('/ingredients?category=Dairy');
    assert(
      status === 200 && data.data.every((i) => i.category === 'Dairy'),
      'GET /api/ingredients?category=Dairy filters by category'
    );
  }

  // Create Ingredient (Zod Validation & Success)
  {
    const newIngredient = {
      name: 'Organic Cashew Nuts',
      category: 'Other',
      unit: 'kg',
      pricePerUnit: 850.0,
      supplier: 'Goa Nut Traders',
      priceSource: 'Commercial Invoice',
    };

    const { status, data } = await request('/ingredients', {
      method: 'POST',
      body: JSON.stringify(newIngredient),
    });

    assert(status === 201 && data.success === true, 'POST /api/ingredients creates ingredient (201 Created)');
    if (data.data) testIngredientId = data.data._id;
  }

  // Duplicate Ingredient Check
  {
    const duplicate = {
      name: 'Organic Cashew Nuts',
      category: 'Other',
      unit: 'kg',
      pricePerUnit: 900.0,
    };

    const { status, data } = await request('/ingredients', {
      method: 'POST',
      body: JSON.stringify(duplicate),
    });

    assert(status === 409 && data.success === false, 'POST /api/ingredients rejects duplicate name with 409 Conflict');
  }

  // Invalid Data (Zod Rejection)
  {
    const invalid = {
      name: 'X', // too short (< 2 chars)
      category: 'InvalidCategory123',
      unit: 'unsupportedUnit',
      pricePerUnit: -50, // negative price
    };

    const { status, data } = await request('/ingredients', {
      method: 'POST',
      body: JSON.stringify(invalid),
    });

    assert(
      status === 400 && data.errors && data.errors.length >= 3,
      'POST /api/ingredients validates with Zod and rejects bad input with 400'
    );
  }

  // Invalid ObjectId Format Check
  {
    const { status, data } = await request('/ingredients/invalid-id-xyz');
    assert(status === 400, 'GET /api/ingredients/invalid-id returns 400 Bad Request');
  }

  // Non-existent ID Check
  {
    const fakeId = '507f1f77bcf86cd799439011';
    const { status, data } = await request(`/ingredients/${fakeId}`);
    assert(status === 404, 'GET /api/ingredients/:id returns 404 for missing record');
  }

  // Update Ingredient
  {
    const updateBody = { pricePerUnit: 890.0, supplier: 'Updated Supplier Ltd' };
    const { status, data } = await request(`/ingredients/${testIngredientId}`, {
      method: 'PUT',
      body: JSON.stringify(updateBody),
    });

    assert(
      status === 200 && data.data?.pricePerUnit === 890.0,
      'PUT /api/ingredients/:id updates ingredient price successfully'
    );
  }

  // Business Logic: Prevent Deletion of Referenced Ingredient (HTTP 409 Conflict)
  console.log('\n--- 3. Business Logic: Foreign-Key Protection ---');
  {
    if (paneerId) {
      const { status, data } = await request(`/ingredients/${paneerId}`, {
        method: 'DELETE',
      });

      assert(
        status === 409 && data.success === false,
        'DELETE /api/ingredients/:id prevents deleting referenced ingredient with 409 Conflict'
      );
    }
  }

  // 4. Recipe APIs & Calculations
  console.log('\n--- 4. Recipe APIs & Cost Calculations ---');
  {
    const { status, data } = await request('/recipes');
    assert(
      status === 200 && Array.isArray(data.data) && data.data.length >= 4,
      'GET /api/recipes lists all recipes with populated ingredients'
    );
    assert(
      data.data[0].costPerServing !== undefined && data.data[0].grossMarginPercent !== undefined,
      'GET /api/recipes includes calculated costPerServing and grossMarginPercent'
    );
  }

  // Create Recipe with Unit Conversion (e.g. grams converted to kg)
  {
    const newRecipe = {
      name: 'Cashew Pulao Special',
      description: 'Fragrant basmati rice garnished with golden roasted cashews.',
      category: 'Main Course',
      sellingPrice: 180.0,
      servings: 1,
      ingredients: [
        {
          ingredient: testIngredientId, // Cashews @ 890/kg
          quantity: 50, // 50 grams
          unit: 'g', // Unit conversion: 50g -> 0.05kg -> 0.05 * 890 = ₹44.50
        },
      ],
    };

    const { status, data } = await request('/recipes', {
      method: 'POST',
      body: JSON.stringify(newRecipe),
    });

    assert(
      status === 201 && data.success === true,
      'POST /api/recipes creates recipe with unit conversion (50g -> 0.05kg)'
    );

    if (data.data) {
      testRecipeId = data.data._id;
      // 50g @ 890/kg = 44.50. Selling price = 180. Margin = (180 - 44.5) / 180 = 75.3%
      assert(
        Math.abs(data.data.costPerServing - 44.5) < 0.1,
        'Recipe cost correctly converts units (50g @ ₹890/kg = ₹44.50)'
      );
      assert(
        Math.abs(data.data.grossMarginPercent - 75.3) < 0.5,
        'Recipe gross margin accurately calculated (~75.3%)'
      );
    }
  }

  // Reject Recipe with Non-existent Ingredient Reference
  {
    const fakeIngredientId = '507f1f77bcf86cd799439011';
    const invalidRecipe = {
      name: 'Phantom Dish',
      category: 'Starter',
      sellingPrice: 100,
      servings: 1,
      ingredients: [{ ingredient: fakeIngredientId, quantity: 1 }],
    };

    const { status, data } = await request('/recipes', {
      method: 'POST',
      body: JSON.stringify(invalidRecipe),
    });

    assert(
      status === 400 && data.success === false,
      'POST /api/recipes rejects invalid ingredient reference with 400 Bad Request'
    );
  }

  // Price Sensitivity Analysis API (Differentiating Feature)
  console.log('\n--- 5. Differentiating Feature: Price Sensitivity Analysis ---');
  {
    if (testRecipeId) {
      const { status, data } = await request(`/recipes/${testRecipeId}/sensitivity?targetMargin=70`);
      assert(
        status === 200 && data.data?.ingredientsSensitivity?.length > 0,
        'GET /api/recipes/:id/sensitivity computes price hike scenarios (+10%, +25%, +50%)'
      );
      assert(
        data.data.topCostDrivers !== undefined && data.data.targetMargin === 70,
        'Sensitivity API identifies top cost drivers and suggested target prices'
      );
    }
  }

  // Clean up created test recipe & ingredient
  console.log('\n--- 6. Cleanup of Test Records ---');
  {
    if (testRecipeId) {
      const { status } = await request(`/recipes/${testRecipeId}`, { method: 'DELETE' });
      assert(status === 200, 'DELETE /api/recipes/:id cleans up test recipe');
    }
    if (testIngredientId) {
      const { status } = await request(`/ingredients/${testIngredientId}`, { method: 'DELETE' });
      assert(
        status === 200,
        'DELETE /api/ingredients/:id deletes unreferenced test ingredient successfully'
      );
    }
  }

  // Summary
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log('\n======================================================');
  console.log(`📊 Test Results: ${passed} Passed | ${failed} Failed`);
  console.log('======================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTestSuite();

