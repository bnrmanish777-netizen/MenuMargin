/**
 * Step 4 End-to-End Integration Verification Script
 * Simulates complete user workflow across frontend API client and MongoDB.
 */

const BASE_URL = 'http://localhost:5000/api';

async function testWorkflow() {
  console.log('\n======================================================');
  console.log('🚀 MenuMargin Step 4: Full-Stack E2E Integration Test');
  console.log('======================================================\n');

  // 1. Fetch initial dashboard metrics
  console.log('1. Fetching initial dashboard metrics...');
  const initStatsRes = await fetch(`${BASE_URL}/dashboard/stats`);
  const initStats = (await initStatsRes.json()).data;
  console.log(
    `   ✓ Initial Recipes: ${initStats.totalRecipes}, Ingredients: ${initStats.totalIngredients}, Margin: ${initStats.avgGrossMargin}%`
  );

  // 2. Add a new ingredient (e.g. Saffron)
  console.log('\n2. Adding new ingredient "Kashmiri Saffron"...');
  const addIngRes = await fetch(`${BASE_URL}/ingredients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Kashmiri Saffron',
      category: 'Spices',
      unit: 'g',
      pricePerUnit: 320.0,
      supplier: 'Pampore Heritage Farms',
      priceSource: 'GI Tag Direct Invoice',
    }),
  });

  if (addIngRes.status !== 201) {
    throw new Error(`Failed to add ingredient: ${addIngRes.status}`);
  }
  const createdIng = (await addIngRes.json()).data;
  console.log(`   ✓ Created Ingredient ID: ${createdIng._id} (${createdIng.name} @ ₹${createdIng.pricePerUnit}/${createdIng.unit})`);

  // 3. Verify it appears in MongoDB
  console.log('\n3. Verifying ingredient in MongoDB...');
  const verifyIngRes = await fetch(`${BASE_URL}/ingredients/${createdIng._id}`);
  const fetchedIng = (await verifyIngRes.json()).data;
  if (!fetchedIng || fetchedIng.name !== 'Kashmiri Saffron') {
    throw new Error('Ingredient not found in MongoDB!');
  }
  console.log(`   ✓ Verified in MongoDB: ${fetchedIng.name}`);

  // 4. Edit its price
  console.log('\n4. Editing ingredient price to ₹350.00/g...');
  const editIngRes = await fetch(`${BASE_URL}/ingredients/${createdIng._id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      pricePerUnit: 350.0,
      supplier: 'Pampore Heritage Farms (Updated)',
    }),
  });
  const updatedIng = (await editIngRes.json()).data;
  if (updatedIng.pricePerUnit !== 350.0) {
    throw new Error('Price was not updated properly!');
  }
  console.log(`   ✓ Price updated successfully to ₹${updatedIng.pricePerUnit}/${updatedIng.unit}`);

  // 5. Create a recipe using that ingredient
  console.log('\n5. Creating new recipe "Royal Saffron Kheer" using Kashmiri Saffron...');
  // We need milk too. Let's find Milk from ingredients
  const allIngsRes = await fetch(`${BASE_URL}/ingredients?search=Milk`);
  const milk = (await allIngsRes.json()).data.find((i) => i.name === 'Milk');
  const riceRes = await fetch(`${BASE_URL}/ingredients?search=Rice`);
  const rice = (await riceRes.json()).data.find((i) => i.name === 'Rice');

  const recipePayload = {
    name: 'Royal Saffron Kheer',
    description: 'Slow-cooked fragrant rice pudding steeped in whole milk and pure Kashmiri saffron.',
    category: 'Dessert',
    sellingPrice: 190.0,
    servings: 2,
    ingredients: [
      { ingredient: milk._id, quantity: 1, unit: 'litre' }, // 1 litre @ ₹62.09
      { ingredient: rice._id, quantity: 100, unit: 'g' }, // 100g = 0.1kg @ ₹48.64 = ₹4.864
      { ingredient: createdIng._id, quantity: 0.1, unit: 'g' }, // 0.1g @ ₹350 = ₹35.00
    ],
  };

  const createRecRes = await fetch(`${BASE_URL}/recipes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(recipePayload),
  });

  if (createRecRes.status !== 201) {
    const errData = await createRecRes.json();
    throw new Error(`Failed to create recipe: ${JSON.stringify(errData)}`);
  }

  const createdRecipe = (await createRecRes.json()).data;
  console.log(`   ✓ Recipe created: "${createdRecipe.name}"`);
  console.log(`     Selling Price:   ₹${createdRecipe.sellingPrice.toFixed(2)}`);
  console.log(`     Total Prep Cost: ₹${createdRecipe.totalCost.toFixed(2)}`);
  console.log(`     Cost / Serving:  ₹${createdRecipe.costPerServing.toFixed(2)}`);
  console.log(`     Gross Profit:    ₹${createdRecipe.grossProfit.toFixed(2)}`);
  console.log(`     Gross Margin:    ${createdRecipe.grossMarginPercent}%`);

  // 6. Verify recipe appears in MongoDB
  console.log('\n6. Verifying recipe in MongoDB...');
  const verifyRecRes = await fetch(`${BASE_URL}/recipes/${createdRecipe._id}`);
  const fetchedRecipe = (await verifyRecRes.json()).data;
  if (!fetchedRecipe || fetchedRecipe.name !== 'Royal Saffron Kheer') {
    throw new Error('Recipe not found in MongoDB!');
  }
  console.log(`   ✓ Verified in MongoDB with ${fetchedRecipe.ingredientBreakdown.length} formula items`);

  // 7. Verify Foreign-Key safe block on ingredient deletion (409 Conflict)
  console.log('\n7. Verifying safe foreign-key block on referenced ingredient deletion...');
  const blockedDeleteRes = await fetch(`${BASE_URL}/ingredients/${createdIng._id}`, {
    method: 'DELETE',
  });
  if (blockedDeleteRes.status !== 409) {
    throw new Error(`Expected 409 Conflict, received ${blockedDeleteRes.status}`);
  }
  const conflictData = await blockedDeleteRes.json();
  console.log(`   ✓ Correctly blocked deletion with 409 Conflict: "${conflictData.message}"`);

  // 8. Delete recipe first, then delete ingredient
  console.log('\n8. Deleting recipe and unreferenced ingredient...');
  const delRecRes = await fetch(`${BASE_URL}/recipes/${createdRecipe._id}`, { method: 'DELETE' });
  if (delRecRes.status !== 200) throw new Error('Recipe deletion failed');
  console.log(`   ✓ Recipe deleted successfully`);

  const delIngRes = await fetch(`${BASE_URL}/ingredients/${createdIng._id}`, { method: 'DELETE' });
  if (delIngRes.status !== 200) throw new Error('Ingredient deletion failed');
  console.log(`   ✓ Ingredient deleted successfully once unreferenced`);

  // 9. Check dashboard statistics reflect the final state
  console.log('\n9. Checking final dashboard statistics...');
  const finalStatsRes = await fetch(`${BASE_URL}/dashboard/stats`);
  const finalStats = (await finalStatsRes.json()).data;
  console.log(
    `   ✓ Final Recipes: ${finalStats.totalRecipes}, Ingredients: ${finalStats.totalIngredients}, Margin: ${finalStats.avgGrossMargin}%`
  );

  console.log('\n======================================================');
  console.log('🎉 ALL END-TO-END INTEGRATION WORKFLOW TESTS PASSED!');
  console.log('======================================================\n');
}

testWorkflow().catch((err) => {
  console.error('\n❌ E2E Integration Test Failed:', err.message);
  process.exit(1);
});

