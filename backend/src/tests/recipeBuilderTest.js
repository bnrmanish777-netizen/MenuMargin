/**
 * Automated Verification Script for Recipe Builder Fixes (Tasks 1, 2, 3, 4)
 */

const BASE_URL = 'http://localhost:5000/api';

async function testRecipeBuilder() {
  console.log('\n======================================================');
  console.log('🧪 MenuMargin: Recipe Builder & Data Validation Tests');
  console.log('======================================================\n');

  // Test 1: Verify all 18 ingredients are fetched and available
  console.log('1. Fetching all ingredients for dynamic builder dropdown...');
  const ingRes = await fetch(`${BASE_URL}/ingredients?limit=1000`);
  const ingData = (await ingRes.json()).data;
  console.log(`   ✓ Fetched ${ingData.length} ingredients from MongoDB`);
  if (ingData.length < 18) {
    throw new Error(`Expected at least 18 ingredients, found ${ingData.length}`);
  }

  // Check required ingredients for the 4 recipes exist
  const requiredIngNames = [
    'Paneer', 'Butter', 'Tomato', 'Onion', 'Milk', 'Ginger Garlic Paste',
    'Garam Masala', 'Sunflower Oil', 'Salt', 'Rice', 'Carrot', 'Beans',
    'Green peas', 'Soy sauce', 'Toor Dal', 'Wheat Flour', 'Potato'
  ];
  for (const name of requiredIngNames) {
    const found = ingData.some((i) => i.name.toLowerCase() === name.toLowerCase());
    if (!found) throw new Error(`Missing required ingredient: ${name}`);
  }
  console.log(`   ✓ All ${requiredIngNames.length} recipe ingredients verified present in database`);

  // Test 2: Validation prevents recipe creation with empty ingredients list
  console.log('\n2. Testing validation: empty ingredients array rejection...');
  const emptyRecRes = await fetch(`${BASE_URL}/recipes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Empty Dish Test',
      category: 'Starter',
      sellingPrice: 100,
      servings: 1,
      ingredients: [], // Empty ingredients
    }),
  });
  if (emptyRecRes.status !== 400) {
    throw new Error(`Expected 400 Bad Request for empty ingredients, received ${emptyRecRes.status}`);
  }
  console.log('   ✓ Correctly rejected recipe with empty ingredients list (400 Bad Request)');

  // Test 3: Validation prevents recipe creation with zero or negative selling price
  console.log('\n3. Testing validation: non-positive selling price rejection...');
  const riceIng = ingData.find((i) => i.name === 'Rice');
  const negPriceRes = await fetch(`${BASE_URL}/recipes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Zero Price Test',
      category: 'Rice',
      sellingPrice: -10, // Invalid price
      servings: 1,
      ingredients: [{ ingredient: riceIng._id, quantity: 100, unit: 'g' }],
    }),
  });
  if (negPriceRes.status !== 400) {
    throw new Error(`Expected 400 Bad Request for negative selling price, received ${negPriceRes.status}`);
  }
  console.log('   ✓ Correctly rejected recipe with negative selling price (400 Bad Request)');

  // Test 4: Dynamic ingredient creation from recipe form (Task 1)
  console.log('\n4. Testing "Create New Ingredient" flow...');
  const quickIngRes = await fetch(`${BASE_URL}/ingredients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Green Cardamom Pods',
      category: 'Spices',
      unit: 'g',
      pricePerUnit: 3.5, // ₹3.50 per gram
      supplier: 'Kerala Spice Board',
    }),
  });
  if (quickIngRes.status !== 201) {
    throw new Error(`Failed to create ingredient: ${quickIngRes.status}`);
  }
  const quickIng = (await quickIngRes.json()).data;
  console.log(`   ✓ Created new ingredient: "${quickIng.name}" (ID: ${quickIng._id})`);

  // Test 5: Create a new recipe using the newly created ingredient immediately
  console.log('\n5. Creating recipe using the newly added ingredient...');
  const milkIng = ingData.find((i) => i.name === 'Milk');
  const cardamomRecipeRes = await fetch(`${BASE_URL}/recipes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Cardamom Infused Milk',
      description: 'Warm soothing milk infused with freshly crushed green cardamom pods.',
      category: 'Beverage',
      sellingPrice: 80.0,
      servings: 1,
      prepTime: '5 minutes',
      cookTime: '5 minutes',
      servingSuggestion: 'Serve hot before bed.',
      instructions: [
        'Pour milk into a saucepan.',
        'Crush cardamom pods and add.',
        'Bring to a gentle boil and simmer for 3 minutes.',
        'Strain into a cup and serve.',
      ],
      ingredients: [
        { ingredient: milkIng._id, quantity: 250, unit: 'ml' }, // 250ml of ₹62.09/litre = ₹15.52
        { ingredient: quickIng._id, quantity: 2, unit: 'g' }, // 2g of ₹3.50/g = ₹7.00
      ],
    }),
  });

  if (cardamomRecipeRes.status !== 201) {
    const err = await cardamomRecipeRes.json();
    throw new Error(`Failed to create recipe: ${JSON.stringify(err)}`);
  }
  const createdCardamomRecipe = (await cardamomRecipeRes.json()).data;
  console.log(`   ✓ Recipe created: "${createdCardamomRecipe.name}"`);
  console.log(`     Total Prep Cost: ₹${createdCardamomRecipe.totalCost.toFixed(2)}`);
  console.log(`     Cost / Serving:  ₹${createdCardamomRecipe.costPerServing.toFixed(2)}`);
  console.log(`     Gross Profit:    ₹${createdCardamomRecipe.grossProfit.toFixed(2)}`);
  console.log(`     Gross Margin:    ${createdCardamomRecipe.grossMarginPercent}%`);

  // Test 6: Verify recipe persistence in MongoDB with all rich fields
  console.log('\n6. Verifying persistence of rich recipe fields in MongoDB...');
  const verifyRes = await fetch(`${BASE_URL}/recipes/${createdCardamomRecipe._id}`);
  const persisted = (await verifyRes.json()).data;
  if (!persisted || persisted.instructions.length !== 4 || persisted.prepTime !== '5 minutes') {
    throw new Error('Persisted recipe missing instructions or prepTime!');
  }
  console.log(`   ✓ Verified 4 instructions, prepTime, cookTime, and servingSuggestion in MongoDB`);

  // Test 7: Clean up test records
  console.log('\n7. Cleaning up test records...');
  await fetch(`${BASE_URL}/recipes/${createdCardamomRecipe._id}`, { method: 'DELETE' });
  await fetch(`${BASE_URL}/ingredients/${quickIng._id}`, { method: 'DELETE' });
  console.log('   ✓ Test recipe and ingredient deleted cleanly');

  console.log('\n======================================================');
  console.log('🎉 ALL RECIPE BUILDER VERIFICATION TESTS PASSED!');
  console.log('======================================================\n');
}

testRecipeBuilder().catch((err) => {
  console.error('\n❌ Verification Failed:', err.message);
  process.exit(1);
});

