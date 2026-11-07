import mongoose from 'mongoose';

const { Schema, model, Types } = mongoose;

/**
 * RecipeIngredient – an embedded sub-document that pairs an Ingredient
 * reference with the quantity needed for one batch of the recipe.
 * `unit` is optional: if omitted, it defaults to the referenced Ingredient's standard unit.
 */
const recipeIngredientSchema = new Schema(
  {
    ingredient: {
      type: Types.ObjectId,
      ref: 'Ingredient',
      required: [true, 'Ingredient reference is required'],
    },

    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0.0001, 'Quantity must be greater than zero'],
    },

    unit: {
      type: String,
      trim: true,
      enum: {
        values: ['kg', 'g', 'litre', 'ml', 'piece', 'dozen', 'cup', 'tbsp', 'tsp'],
        message: '{VALUE} is not a supported recipe unit',
      },
      default: null,
    },
  },
  { _id: false }
);

/**
 * Recipe – a menu item composed of one or more ingredients.
 */
const recipeSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Recipe name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [150, 'Name cannot exceed 150 characters'],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [2500, 'Description cannot exceed 2500 characters'],
      default: '',
    },

    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      enum: {
        values: [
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
        ],
        message: '{VALUE} is not a recognised recipe category',
      },
    },

    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [0, 'Selling price cannot be negative'],
    },

    servings: {
      type: Number,
      required: [true, 'Number of servings is required'],
      min: [1, 'Must produce at least 1 serving'],
      default: 1,
    },

    prepTime: {
      type: String,
      trim: true,
      default: '',
    },

    cookTime: {
      type: String,
      trim: true,
      default: '',
    },

    instructions: {
      type: [String],
      default: [],
    },

    servingSuggestion: {
      type: String,
      trim: true,
      default: '',
    },

    ingredients: {
      type: [recipeIngredientSchema],
      validate: {
        validator: (arr) => arr && arr.length > 0,
        message: 'A recipe must have at least one ingredient',
      },
    },

    isDemo: {
      type: Boolean,
      default: false,
    },

    createdBy: {
      type: Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Prevent duplicate recipe names (case-insensitive)
recipeSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export default model('Recipe', recipeSchema);
