import mongoose from 'mongoose';

const { Schema, model } = mongoose;

/**
 * Ingredient – a raw material used in recipes.
 *
 * pricePerUnit is stored in INR per measurement unit (kg, litre, etc.).
 * The `unit` field captures how the price is measured.
 */
const ingredientSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Ingredient name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },

    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      enum: {
        values: [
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
        ],
        message: '{VALUE} is not a recognised category',
      },
    },

    unit: {
      type: String,
      required: [true, 'Unit of measurement is required'],
      trim: true,
      enum: {
        values: ['kg', 'g', 'litre', 'ml', 'piece', 'dozen', 'cup', 'tbsp', 'tsp'],
        message: '{VALUE} is not a supported unit',
      },
    },

    pricePerUnit: {
      type: Number,
      required: [true, 'Price per unit is required'],
      min: [0, 'Price cannot be negative'],
    },

    supplier: {
      type: String,
      trim: true,
      maxlength: [100, 'Supplier name cannot exceed 100 characters'],
      default: 'Local Market / Verified Source',
    },

    priceSource: {
      type: String,
      trim: true,
      default: 'Market Price / Ministry of Consumer Affairs Reference',
    },

    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Case-insensitive index on name to prevent duplicates
ingredientSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export default model('Ingredient', ingredientSchema);
