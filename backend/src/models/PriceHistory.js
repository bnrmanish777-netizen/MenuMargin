import mongoose from 'mongoose';

const { Schema, model, Types } = mongoose;

/**
 * PriceHistory – tracks raw ingredient price changes over time.
 * Maintains historical auditing for cost trend analytics and price impact simulations.
 */
const priceHistorySchema = new Schema(
  {
    ingredient: {
      type: Types.ObjectId,
      ref: 'Ingredient',
      required: [true, 'Ingredient reference is required'],
      index: true,
    },

    ingredientName: {
      type: String,
      required: [true, 'Ingredient name is required'],
      trim: true,
    },

    unit: {
      type: String,
      required: [true, 'Unit of measurement is required'],
      trim: true,
    },

    previousPrice: {
      type: Number,
      required: [true, 'Previous price is required'],
      min: [0, 'Price cannot be negative'],
    },

    newPrice: {
      type: Number,
      required: [true, 'New price is required'],
      min: [0, 'Price cannot be negative'],
    },

    priceDifference: {
      type: Number,
      required: [true, 'Price difference is required'],
    },

    percentageChange: {
      type: Number,
      required: [true, 'Percentage change is required'],
    },

    supplier: {
      type: String,
      trim: true,
      default: 'Local Market',
    },

    effectiveDate: {
      type: Date,
      default: Date.now,
      index: true,
    },

    reason: {
      type: String,
      trim: true,
      default: 'Market Price Fluctuation',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Compound index for chronological querying per ingredient
priceHistorySchema.index({ ingredient: 1, effectiveDate: -1 });

export default model('PriceHistory', priceHistorySchema);

