import { z } from 'zod';

const INGREDIENT_CATEGORIES = [
  'Produce',
  'Vegetables',
  'Dairy',
  'Meat',
  'Seafood',
  'Grains',
  'Pulses',
  'Oils',
  'Spices',
  'Condiments',
  'Beverages',
  'Other',
];

const INGREDIENT_UNITS = ['kg', 'g', 'litre', 'ml', 'piece', 'dozen', 'cup', 'tbsp', 'tsp'];

const RECIPE_CATEGORIES = [
  'Starter',
  'Main Course',
  'Rice',
  'Breakfast',
  'Dessert',
  'Beverage',
  'Side',
  'Snack',
  'Soup',
  'Salad',
  'Other',
];

/** Zod schema for creating or updating an Ingredient */
export const ingredientSchema = z.object({
  name: z
    .string({ required_error: 'Ingredient name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot exceed 100 characters'),

  category: z.enum(INGREDIENT_CATEGORIES, {
    errorMap: () => ({ message: 'Invalid category selected' }),
  }),

  unit: z.enum(INGREDIENT_UNITS, {
    errorMap: () => ({ message: 'Invalid unit of measurement' }),
  }),

  pricePerUnit: z
    .number({ required_error: 'Price per unit is required' })
    .min(0, 'Price per unit cannot be negative'),

  supplier: z.string().trim().max(100).optional().default('Local Supplier'),

  priceSource: z.string().trim().optional().default('Direct Purchase'),
});

/** Schema for individual recipe ingredient sub-items */
const recipeIngredientItemSchema = z.object({
  ingredient: z
    .string({ required_error: 'Ingredient ID reference is required' })
    .regex(/^[0-9a-fA-F]{24}$/, {
      message: 'Invalid Mongo ObjectId for ingredient',
    }),
  quantity: z
    .number({ required_error: 'Quantity is required' })
    .gt(0, 'Quantity must be greater than zero'),
  unit: z
    .enum(INGREDIENT_UNITS, {
      errorMap: () => ({ message: 'Invalid recipe ingredient unit' }),
    })
    .optional(),
});

/** Zod schema for creating or updating a Recipe */
export const recipeSchema = z.object({
  name: z
    .string({ required_error: 'Recipe name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(150, 'Name cannot exceed 150 characters'),

  description: z.string().trim().max(2500).optional().default(''),

  category: z.enum(RECIPE_CATEGORIES, {
    errorMap: () => ({ message: 'Invalid recipe category' }),
  }),

  sellingPrice: z
    .number({ required_error: 'Selling price is required' })
    .min(0, 'Selling price cannot be negative'),

  servings: z
    .number({ required_error: 'Servings is required' })
    .int('Servings must be a whole integer')
    .min(1, 'Recipe must yield at least 1 serving')
    .default(1),

  prepTime: z.string().trim().max(100).optional().default(''),
  cookTime: z.string().trim().max(100).optional().default(''),
  instructions: z.array(z.string().trim()).optional().default([]),
  servingSuggestion: z.string().trim().max(500).optional().default(''),

  ingredients: z
    .array(recipeIngredientItemSchema)
    .min(1, 'Recipe must contain at least one ingredient'),
});

/** Simulation request schema for price sensitivity */
export const simulationSchema = z.object({
  recipeId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid recipe ID'),
  ingredientPriceOverrides: z
    .record(z.string(), z.number().min(0, 'Overridden price cannot be negative'))
    .optional(),
  targetMarginPercent: z.number().min(1).max(99).optional().default(70),
});

/** Schema for recording a sales transaction (Step 7) */
export const saleSchema = z.object({
  recipe: z
    .string({ required_error: 'Recipe reference is required' })
    .regex(/^[0-9a-fA-F]{24}$/, { message: 'Invalid Mongo ObjectId for recipe' }),
  quantitySold: z
    .number({ required_error: 'Quantity sold is required' })
    .int('Quantity must be an integer')
    .min(1, 'Quantity sold must be at least 1 portion'),
  unitPrice: z.number().min(0, 'Unit price cannot be negative').optional(),
  saleDate: z.string().datetime({ offset: true }).optional().or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)).optional(),
  notes: z.string().trim().max(250).optional().default(''),
});

/** Schema for date range filters */
export const dateFilterSchema = z.object({
  period: z.enum(['today', '7d', '30d', '90d', 'all', 'custom']).optional().default('30d'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

/** Schema for user registration (Step 8) */
export const registerUserSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot exceed 100 characters'),
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Invalid email address format')
    .toLowerCase(),
  password: z
    .string({ required_error: 'Password is required' })
    .min(6, 'Password must be at least 6 characters long')
    .max(128, 'Password cannot exceed 128 characters'),
  role: z.enum(['admin', 'manager', 'chef']).optional().default('manager'),
});

/** Schema for user login (Step 8) */
export const loginUserSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Invalid email address format')
    .toLowerCase(),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});
