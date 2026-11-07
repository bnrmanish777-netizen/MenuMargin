import {
  getAnalyticsOverview,
  getRecipeProfitabilityAnalysis,
  getSalesAnalytics,
  getMenuEngineeringMatrix,
  getIngredientSpendingAnalysis,
  getAnalyticsTrends,
  recordSaleTransaction,
} from '../services/analyticsService.js';
import Sale from '../models/Sale.js';

/**
 * GET /api/analytics/overview
 */
export const getOverview = async (req, res, next) => {
  try {
    const overview = await getAnalyticsOverview();
    res.status(200).json({ success: true, data: overview });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/profitability
 */
export const getProfitability = async (req, res, next) => {
  try {
    const { category, status, search, sort } = req.query;
    const data = await getRecipeProfitabilityAnalysis({
      category: category || 'All',
      status: status || 'All',
      search: search || '',
      sort: sort || 'marginDesc',
    });
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/sales
 */
export const getSales = async (req, res, next) => {
  try {
    const { period = '30d', startDate, endDate } = req.query;
    const data = await getSalesAnalytics(period, startDate, endDate);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/menu-engineering
 */
export const getMenuEngineering = async (req, res, next) => {
  try {
    const { period = '30d', startDate, endDate, profitBenchmark, popularityBenchmark } = req.query;
    const data = await getMenuEngineeringMatrix(
      period,
      startDate,
      endDate,
      profitBenchmark ? parseFloat(profitBenchmark) : null,
      popularityBenchmark ? parseFloat(popularityBenchmark) : null
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/ingredients
 */
export const getIngredientSpending = async (req, res, next) => {
  try {
    const { period = '30d', startDate, endDate } = req.query;
    const data = await getIngredientSpendingAnalysis(period, startDate, endDate);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/trends
 */
export const getTrends = async (req, res, next) => {
  try {
    const { period = '30d', startDate, endDate } = req.query;
    const data = await getAnalyticsTrends(period, startDate, endDate);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/sales
 * Records a new dish sale transaction.
 */
export const createSale = async (req, res, next) => {
  try {
    const { recipe, quantitySold, saleDate, unitPrice, notes } = req.body;

    const saleRecord = await recordSaleTransaction({
      recipeId: recipe,
      quantitySold,
      saleDate,
      unitPrice,
      notes,
    });

    res.status(201).json({
      success: true,
      message: `Sale of ${saleRecord.quantitySold} portion(s) of "${saleRecord.recipeName}" recorded successfully.`,
      data: saleRecord,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/sales
 * Lists recent sales transactions with pagination and optional date filter.
 */
export const listSales = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, period = 'all', startDate, endDate } = req.query;

    let query = {};
    if (period !== 'all' || startDate || endDate) {
      if (startDate || endDate) {
        query.saleDate = {};
        if (startDate) query.saleDate.$gte = new Date(startDate);
        if (endDate) query.saleDate.$lte = new Date(endDate);
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [totalRecords, sales] = await Promise.all([
      Sale.countDocuments(query),
      Sale.find(query).sort({ saleDate: -1 }).skip(skip).limit(limitNum),
    ]);

    const totalPages = Math.ceil(totalRecords / limitNum) || 1;

    res.status(200).json({
      success: true,
      count: sales.length,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalRecords,
        totalPages,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
      },
      data: sales,
    });
  } catch (err) {
    next(err);
  }
};

