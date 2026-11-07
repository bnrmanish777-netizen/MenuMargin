import mongoose from 'mongoose';

const { Schema, model, Types } = mongoose;

/**
 * Sale – tracks individual or batched dish sales transactions.
 * Captures historical selling price and preparation food cost at the time of sale
 * to derive true historical revenue, gross profit, and gross margins.
 */
const saleSchema = new Schema(
  {
    recipe: {
      type: Types.ObjectId,
      ref: 'Recipe',
      required: [true, 'Recipe reference is required'],
      index: true,
    },

    recipeName: {
      type: String,
      required: [true, 'Recipe name is required'],
      trim: true,
    },

    category: {
      type: String,
      trim: true,
      default: 'Main Course',
    },

    quantitySold: {
      type: Number,
      required: [true, 'Quantity sold is required'],
      min: [1, 'Quantity sold must be at least 1 portion'],
      validate: {
        validator: Number.isInteger,
        message: '{VALUE} is not an integer quantity',
      },
    },

    unitPrice: {
      type: Number,
      required: [true, 'Selling price per portion is required'],
      min: [0, 'Selling price cannot be negative'],
    },

    unitCost: {
      type: Number,
      required: [true, 'Food cost per portion is required'],
      min: [0, 'Cost cannot be negative'],
    },

    totalRevenue: {
      type: Number,
      required: [true, 'Total revenue is required'],
    },

    totalCost: {
      type: Number,
      required: [true, 'Total cost is required'],
    },

    grossProfit: {
      type: Number,
      required: [true, 'Gross profit is required'],
    },

    grossMarginPercent: {
      type: Number,
      required: [true, 'Gross margin percentage is required'],
    },

    saleDate: {
      type: Date,
      default: Date.now,
      index: true,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: [250, 'Notes cannot exceed 250 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Compound indexes for range queries and aggregations
saleSchema.index({ saleDate: -1, recipe: 1 });
saleSchema.index({ recipe: 1, saleDate: -1 });

export default model('Sale', saleSchema);

