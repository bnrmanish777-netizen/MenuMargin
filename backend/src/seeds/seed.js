import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Ingredient from '../models/Ingredient.js';
import Recipe from '../models/Recipe.js';
import PriceHistory from '../models/PriceHistory.js';
import Sale from '../models/Sale.js';
import User from '../models/User.js';
import { seedDefaultUsers } from '../controllers/authController.js';
import { calculateRecipeFinancials } from '../services/calculationService.js';

const SAMPLE_INGREDIENTS = [
  {
    name: 'Rice',
    category: 'Grains',
    unit: 'kg',
    pricePerUnit: 48.64,
    supplier: 'National Commodity Benchmark / FCI',
    priceSource: 'Department of Consumer Affairs Daily Price Reference',
    isDemo: true,
  },
  {
    name: 'Wheat Flour',
    category: 'Grains',
    unit: 'kg',
    pricePerUnit: 37.97,
    supplier: 'National Commodity Benchmark / FCI',
    priceSource: 'Department of Consumer Affairs Daily Price Reference',
    isDemo: true,
  },
  {
    name: 'Toor Dal',
    category: 'Pulses',
    unit: 'kg',
    pricePerUnit: 134.39,
    supplier: 'Agri Mandi Wholesale',
    priceSource: 'Department of Consumer Affairs Daily Price Reference',
    isDemo: true,
  },
  {
    name: 'Potato',
    category: 'Vegetables',
    unit: 'kg',
    pricePerUnit: 22.88,
    supplier: 'APMC Vegetable Yard',
    priceSource: 'Department of Consumer Affairs Daily Price Reference',
    isDemo: true,
  },
  {
    name: 'Onion',
    category: 'Vegetables',
    unit: 'kg',
    pricePerUnit: 53.99,
    supplier: 'APMC Vegetable Yard',
    priceSource: 'Department of Consumer Affairs Daily Price Reference',
    isDemo: true,
  },
  {
    name: 'Tomato',
    category: 'Vegetables',
    unit: 'kg',
    pricePerUnit: 38.74,
    supplier: 'APMC Vegetable Yard',
    priceSource: 'Department of Consumer Affairs Daily Price Reference',
    isDemo: true,
  },
  {
    name: 'Carrot',
    category: 'Vegetables',
    unit: 'kg',
    pricePerUnit: 45.0,
    supplier: 'APMC Vegetable Yard',
    priceSource: 'APMC Daily Mandi Price',
    isDemo: true,
  },
  {
    name: 'Beans',
    category: 'Vegetables',
    unit: 'kg',
    pricePerUnit: 60.0,
    supplier: 'APMC Vegetable Yard',
    priceSource: 'APMC Daily Mandi Price',
    isDemo: true,
  },
  {
    name: 'Green peas',
    category: 'Vegetables',
    unit: 'kg',
    pricePerUnit: 80.0,
    supplier: 'APMC Vegetable Yard',
    priceSource: 'APMC Daily Mandi Price',
    isDemo: true,
  },
  {
    name: 'Milk',
    category: 'Dairy',
    unit: 'litre',
    pricePerUnit: 62.09,
    supplier: 'State Dairy Cooperative',
    priceSource: 'Ministry of Animal Husbandry & Dairying benchmark',
    isDemo: true,
  },
  {
    name: 'Sunflower Oil',
    category: 'Oils',
    unit: 'kg',
    pricePerUnit: 191.09,
    supplier: 'Edible Oil Refiners Assoc',
    priceSource: 'Department of Consumer Affairs Daily Price Reference',
    isDemo: true,
  },
  {
    name: 'Paneer',
    category: 'Dairy',
    unit: 'kg',
    pricePerUnit: 350.0,
    supplier: 'Fresh Dairy Supplies',
    priceSource: 'Wholesale Commercial Dairy Benchmark',
    isDemo: true,
  },
  {
    name: 'Curd',
    category: 'Dairy',
    unit: 'kg',
    pricePerUnit: 63.0,
    supplier: 'State Dairy Cooperative',
    priceSource: 'Commercial Packaging Price Reference',
    isDemo: true,
  },
  {
    name: 'Ginger Garlic Paste',
    category: 'Condiments',
    unit: 'kg',
    pricePerUnit: 180.0,
    supplier: 'Culinary Wholesale Spices',
    priceSource: 'Commercial Food Service Estimate',
    isDemo: true,
  },
  {
    name: 'Soy sauce',
    category: 'Condiments',
    unit: 'litre',
    pricePerUnit: 160.0,
    supplier: 'Culinary Wholesale Distributors',
    priceSource: 'Commercial Packaging Benchmark',
    isDemo: true,
  },
  {
    name: 'Garam Masala',
    category: 'Spices',
    unit: 'kg',
    pricePerUnit: 400.0,
    supplier: 'Spice Mandi Wholesale',
    priceSource: 'Commercial Food Service Estimate',
    isDemo: true,
  },
  {
    name: 'Salt',
    category: 'Spices',
    unit: 'kg',
    pricePerUnit: 22.41,
    supplier: 'Tata Consumer / National Brand',
    priceSource: 'Department of Consumer Affairs Daily Price Reference',
    isDemo: true,
  },
  {
    name: 'Butter',
    category: 'Dairy',
    unit: 'kg',
    pricePerUnit: 550.0,
    supplier: 'Amul Wholesale Distributor',
    priceSource: 'Commercial Food Service Packaging Benchmark',
    isDemo: true,
  },
];

async function seedDatabase() {
  console.log('\n========================================');
  console.log('🌱 MenuMargin Idempotent Database Seeder');
  console.log('========================================\n');

  try {
    await connectDB();

    console.log('1. Seeding Ingredients (idempotent upsert)...');
    const ingredientMap = new Map();

    for (const ingData of SAMPLE_INGREDIENTS) {
      const doc = await Ingredient.findOneAndUpdate(
        { name: ingData.name },
        { $set: ingData },
        { upsert: true, returnDocument: 'after', runValidators: true }
      );
      ingredientMap.set(doc.name, doc);
      console.log(`   ✓ [Ingredient] ${doc.name} (${doc.category}) @ ₹${doc.pricePerUnit}/${doc.unit}`);
    }

    console.log(`\n✅ ${ingredientMap.size} Ingredients successfully verified/seeded.`);

    console.log('\n2. Seeding Sample Recipes with detailed instructions & exact grammages...');

    const SAMPLE_RECIPES = [
      {
        name: 'Paneer Butter Masala',
        category: 'Main Course',
        servings: 2,
        sellingPrice: 220,
        prepTime: '15 minutes',
        cookTime: '20 minutes',
        description:
          'A rich North Indian curry prepared using soft paneer cubes simmered in a creamy tomato and onion gravy. The gravy is flavoured with ginger garlic paste, garam masala and butter, creating a smooth, mildly spicy and aromatic restaurant-style dish.',
        servingSuggestion: 'Serve with naan, roti or jeera rice.',
        instructions: [
          'Cut paneer into medium-sized cubes.',
          'Chop onions and tomatoes.',
          'Heat oil and butter in a pan.',
          'Add onions and cook until translucent.',
          'Add ginger garlic paste and cook until its raw aroma disappears.',
          'Add tomatoes, salt and garam masala.',
          'Cook until tomatoes soften completely.',
          'Blend the mixture into a smooth gravy.',
          'Return the gravy to the pan.',
          'Add milk and simmer gently.',
          'Add paneer cubes and cook for approximately 4–5 minutes.',
          'Finish with a little butter and serve hot.',
        ],
        isDemo: true,
        ingredients: [
          { ingredient: ingredientMap.get('Paneer')._id, quantity: 200, unit: 'g' },
          { ingredient: ingredientMap.get('Butter')._id, quantity: 30, unit: 'g' },
          { ingredient: ingredientMap.get('Tomato')._id, quantity: 250, unit: 'g' },
          { ingredient: ingredientMap.get('Onion')._id, quantity: 100, unit: 'g' },
          { ingredient: ingredientMap.get('Milk')._id, quantity: 100, unit: 'ml' },
          { ingredient: ingredientMap.get('Ginger Garlic Paste')._id, quantity: 15, unit: 'g' },
          { ingredient: ingredientMap.get('Garam Masala')._id, quantity: 5, unit: 'g' },
          { ingredient: ingredientMap.get('Sunflower Oil')._id, quantity: 15, unit: 'ml' },
          { ingredient: ingredientMap.get('Salt')._id, quantity: 5, unit: 'g' },
        ],
      },
      {
        name: 'Vegetable Fried Rice',
        category: 'Rice',
        servings: 2,
        sellingPrice: 150,
        prepTime: '15 minutes',
        cookTime: '15 minutes',
        description:
          'A popular Indo-Chinese rice preparation made with cooked rice, finely chopped vegetables and aromatic seasonings. The vegetables are stir-fried over high heat to maintain their texture before being combined with rice.',
        servingSuggestion: 'Serve with vegetable Manchurian or chilli paneer.',
        instructions: [
          'Wash and cook rice until the grains are separate.',
          'Allow the rice to cool.',
          'Chop carrots, beans and onions.',
          'Heat oil in a wok.',
          'Add onions and stir-fry briefly.',
          'Add carrots, beans and peas.',
          'Cook on high heat until vegetables are slightly tender.',
          'Add cooked rice.',
          'Add soy sauce and salt.',
          'Toss everything until evenly combined.',
          'Serve immediately.',
        ],
        isDemo: true,
        ingredients: [
          { ingredient: ingredientMap.get('Rice')._id, quantity: 200, unit: 'g' },
          { ingredient: ingredientMap.get('Onion')._id, quantity: 60, unit: 'g' },
          { ingredient: ingredientMap.get('Carrot')._id, quantity: 60, unit: 'g' },
          { ingredient: ingredientMap.get('Beans')._id, quantity: 50, unit: 'g' },
          { ingredient: ingredientMap.get('Green peas')._id, quantity: 40, unit: 'g' },
          { ingredient: ingredientMap.get('Sunflower Oil')._id, quantity: 20, unit: 'ml' },
          { ingredient: ingredientMap.get('Salt')._id, quantity: 5, unit: 'g' },
          { ingredient: ingredientMap.get('Soy sauce')._id, quantity: 15, unit: 'ml' },
        ],
      },
      {
        name: 'Dal Tadka',
        category: 'Main Course',
        servings: 2,
        sellingPrice: 130,
        prepTime: '10 minutes',
        cookTime: '25 minutes',
        description:
          'A traditional Indian lentil preparation made with pressure-cooked toor dal and finished with a flavourful tempering of onions, tomatoes, ginger garlic paste and spices. The dish has a creamy consistency and comforting homemade flavour.',
        servingSuggestion: 'Serve with steamed rice or chapati.',
        instructions: [
          'Wash toor dal thoroughly.',
          'Pressure-cook the dal with sufficient water until soft.',
          'Mash lightly to obtain a creamy consistency.',
          'Heat oil and butter in a pan.',
          'Add chopped onions and sauté until golden.',
          'Add ginger garlic paste.',
          'Add tomatoes, salt and garam masala.',
          'Cook until the tomatoes soften.',
          'Add the cooked dal.',
          'Adjust consistency using water.',
          'Simmer for 5–7 minutes.',
          'Serve hot.',
        ],
        isDemo: true,
        ingredients: [
          { ingredient: ingredientMap.get('Toor Dal')._id, quantity: 150, unit: 'g' },
          { ingredient: ingredientMap.get('Onion')._id, quantity: 60, unit: 'g' },
          { ingredient: ingredientMap.get('Tomato')._id, quantity: 80, unit: 'g' },
          { ingredient: ingredientMap.get('Butter')._id, quantity: 15, unit: 'g' },
          { ingredient: ingredientMap.get('Sunflower Oil')._id, quantity: 10, unit: 'ml' },
          { ingredient: ingredientMap.get('Ginger Garlic Paste')._id, quantity: 10, unit: 'g' },
          { ingredient: ingredientMap.get('Garam Masala')._id, quantity: 3, unit: 'g' },
          { ingredient: ingredientMap.get('Salt')._id, quantity: 5, unit: 'g' },
        ],
      },
      {
        name: 'Aloo Paratha',
        category: 'Breakfast',
        servings: 2,
        sellingPrice: 100,
        prepTime: '20 minutes',
        cookTime: '20 minutes',
        description:
          'A traditional North Indian stuffed flatbread prepared using whole wheat dough and a spiced mashed potato filling. The stuffed dough is rolled into flatbreads and cooked on a hot tawa with oil or butter until golden and crisp on both sides.',
        servingSuggestion: 'Serve with curd, pickle or butter.',
        instructions: [
          'Boil potatoes until completely soft.',
          'Peel and mash the potatoes.',
          'Add finely chopped onions, salt and garam masala.',
          'Mix the stuffing thoroughly.',
          'Prepare a soft dough using wheat flour and water.',
          'Divide the dough into equal portions.',
          'Roll each portion and add potato stuffing.',
          'Seal and roll into a flatbread.',
          'Heat a tawa.',
          'Cook both sides using oil or butter.',
          'Cook until golden brown spots appear.',
          'Serve hot.',
        ],
        isDemo: true,
        ingredients: [
          { ingredient: ingredientMap.get('Wheat Flour')._id, quantity: 200, unit: 'g' },
          { ingredient: ingredientMap.get('Potato')._id, quantity: 250, unit: 'g' },
          { ingredient: ingredientMap.get('Onion')._id, quantity: 40, unit: 'g' },
          { ingredient: ingredientMap.get('Butter')._id, quantity: 20, unit: 'g' },
          { ingredient: ingredientMap.get('Garam Masala')._id, quantity: 3, unit: 'g' },
          { ingredient: ingredientMap.get('Salt')._id, quantity: 5, unit: 'g' },
          { ingredient: ingredientMap.get('Sunflower Oil')._id, quantity: 15, unit: 'ml' },
        ],
      },
    ];

    for (const recData of SAMPLE_RECIPES) {
      const doc = await Recipe.findOneAndUpdate(
        { name: recData.name },
        { $set: recData },
        { upsert: true, returnDocument: 'after', runValidators: true }
      ).populate('ingredients.ingredient');

      const fin = calculateRecipeFinancials(doc);

      console.log(`\n   🍲 [Recipe] ${fin.name} (${fin.category})`);
      console.log(`      Selling Price:       ₹${fin.sellingPrice.toFixed(2)} / serving`);
      console.log(`      Servings:            ${fin.servings}`);
      console.log(`      Total Batch Cost:    ₹${fin.totalCost.toFixed(2)}`);
      console.log(`      Cost / Serving:      ₹${fin.costPerServing.toFixed(2)}`);
      console.log(`      Gross Profit / Serv: ₹${fin.grossProfit.toFixed(2)}`);
      console.log(`      Gross Margin:        ${fin.grossMarginPercent}%`);
    }

    // --- 3. Seed Realistic Historical Price Changes (Step 6) ---
    console.log('\n--- Seeding Realistic Price History Logs ---');
    const HISTORICAL_PRICE_EVENTS = [
      {
        ingredientName: 'Butter',
        previousPrice: 500,
        newPrice: 550,
        supplier: 'Heritage Dairy Cooperative',
        reason: 'Raw milk procurement price revision',
        effectiveDate: new Date('2026-09-18T10:00:00Z'),
      },
      {
        ingredientName: 'Sunflower Oil',
        previousPrice: 175,
        newPrice: 191.09,
        supplier: 'Wholesale Edible Oil Depot',
        reason: 'Import tariff & transport freight increase',
        effectiveDate: new Date('2026-10-02T11:30:00Z'),
      },
      {
        ingredientName: 'Toor Dal',
        previousPrice: 125,
        newPrice: 134.39,
        supplier: 'Agri Mandi Wholesale',
        reason: 'Seasonal crop arrival deficit',
        effectiveDate: new Date('2026-10-12T09:15:00Z'),
      },
      {
        ingredientName: 'Paneer',
        previousPrice: 320,
        newPrice: 350,
        supplier: 'Local Dairy Cooperative',
        reason: 'Wholesale cold storage operational costs',
        effectiveDate: new Date('2026-10-16T14:00:00Z'),
      },
      {
        ingredientName: 'Tomato',
        previousPrice: 48,
        newPrice: 38.74,
        supplier: 'APMC Vegetable Yard',
        reason: 'Fresh seasonal harvest arrival surge',
        effectiveDate: new Date('2026-10-24T08:00:00Z'),
      },
      {
        ingredientName: 'Onion',
        previousPrice: 42,
        newPrice: 53.99,
        supplier: 'APMC Vegetable Yard',
        reason: 'Post-monsoon supply chain disruption',
        effectiveDate: new Date('2026-11-04T07:30:00Z'),
      },
    ];

    for (const event of HISTORICAL_PRICE_EVENTS) {
      const ingDoc = await Ingredient.findOne({ name: event.ingredientName });
      if (ingDoc) {
        const diff = Number((event.newPrice - event.previousPrice).toFixed(2));
        const pct = Number((((event.newPrice - event.previousPrice) / event.previousPrice) * 100).toFixed(2));

        await PriceHistory.findOneAndUpdate(
          {
            ingredient: ingDoc._id,
            effectiveDate: event.effectiveDate,
          },
          {
            $set: {
              ingredient: ingDoc._id,
              ingredientName: ingDoc.name,
              unit: ingDoc.unit,
              previousPrice: event.previousPrice,
              newPrice: event.newPrice,
              priceDifference: diff,
              percentageChange: pct,
              supplier: event.supplier,
              reason: event.reason,
              effectiveDate: event.effectiveDate,
            },
          },
          { upsert: true, returnDocument: 'after' }
        );
        console.log(`   📈 [Price History] ${ingDoc.name}: ₹${event.previousPrice} -> ₹${event.newPrice} (${pct > 0 ? '+' : ''}${pct}%) on ${event.effectiveDate.toISOString().split('T')[0]}`);
      }
    }

    // --- 4. Seed Realistic Sales Transactions (Step 7) ---
    console.log('\n--- Seeding Realistic Sales Transactions (Step 7) ---');
    const existingSalesCount = await Sale.countDocuments();
    if (existingSalesCount === 0) {
      const allRecipes = await Recipe.find().populate('ingredients.ingredient');
      const salesBatch = [];

      // Generate realistic daily sales for the past 30 days
      const days = 30;
      for (let d = days; d >= 0; d--) {
        const saleDate = new Date();
        saleDate.setDate(saleDate.getDate() - d);
        saleDate.setHours(13, 30, 0, 0); // Lunch service

        for (const rec of allRecipes) {
          const fin = calculateRecipeFinancials(rec);
          // Realistic portion distributions
          let baseVolume = 3;
          if (rec.name === 'Paneer Butter Masala') baseVolume = 6 + (d % 4); // Popular Star
          else if (rec.name === 'Vegetable Fried Rice') baseVolume = 5 + (d % 3); // Popular Star
          else if (rec.name === 'Dal Tadka') baseVolume = 4 + (d % 3); // High demand
          else if (rec.name === 'Aloo Paratha') baseVolume = 1 + (d % 2); // Moderate/Low

          const qty = Math.max(1, baseVolume);
          const totalRev = Number((rec.sellingPrice * qty).toFixed(2));
          const totalCost = Number((fin.costPerServing * qty).toFixed(2));
          const grossProfit = Number((totalRev - totalCost).toFixed(2));
          const grossMargin = totalRev > 0 ? Number((((totalRev - totalCost) / totalRev) * 100).toFixed(2)) : 0;

          salesBatch.push({
            recipe: rec._id,
            recipeName: rec.name,
            category: rec.category,
            quantitySold: qty,
            unitPrice: rec.sellingPrice,
            unitCost: fin.costPerServing,
            totalRevenue: totalRev,
            totalCost,
            grossProfit,
            grossMarginPercent: grossMargin,
            saleDate,
            notes: `Dine-in Service Batch D-${d}`,
          });
        }
      }

      await Sale.insertMany(salesBatch);
      console.log(`   ✅ Seeded ${salesBatch.length} realistic sales transactions across the last 30 days!`);
    } else {
      console.log(`   ℹ️ Database already contains ${existingSalesCount} sales records. Skipping sales seeding.`);
    }

    // Seed default administrative & demonstration user accounts
    console.log('\n--- 4. Seeding Default User Accounts ---');
    await seedDefaultUsers();

    console.log('\n========================================');
    console.log('🎉 Seeding successfully completed!');
    console.log('========================================\n');
  } catch (err) {
    console.error('❌ Seeding failed with error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
    console.log('MongoDB connection closed.');
  }
}

seedDatabase();
