import {
  generateProfitabilityCSV,
  generateSalesCSV,
  generateBusinessSummaryPDF,
} from '../services/reportService.js';
import {
  getRecipeProfitabilityAnalysis,
  getAnalyticsOverview,
  getSalesAnalytics,
  getMenuEngineeringMatrix,
} from '../services/analyticsService.js';
import Sale from '../models/Sale.js';

/**
 * GET /api/reports/profitability?format=csv|pdf
 */
export const getProfitabilityReport = async (req, res, next) => {
  try {
    const format = (req.query.format || 'csv').toLowerCase();
    const { category, status } = req.query;

    const analysis = await getRecipeProfitabilityAnalysis({
      category: category || 'All',
      status: status || 'All',
    });

    if (format === 'csv') {
      const csvContent = generateProfitabilityCSV(analysis.recipes);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="menumargin-profitability-report.csv"'
      );
      return res.status(200).send(csvContent);
    } else if (format === 'pdf') {
      const [overview, sales, matrix] = await Promise.all([
        getAnalyticsOverview(),
        getSalesAnalytics('30d'),
        getMenuEngineeringMatrix('30d'),
      ]);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="menumargin-financial-report.pdf"'
      );

      return generateBusinessSummaryPDF(
        {
          periodLabel: 'Last 30 Days',
          overview,
          recipes: analysis.recipes,
          sales,
          menuEngineering: matrix,
        },
        res
      );
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid report format. Supported formats are "csv" and "pdf".',
      });
    }
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/reports/sales?format=csv|pdf
 */
export const getSalesReport = async (req, res, next) => {
  try {
    const format = (req.query.format || 'csv').toLowerCase();
    const { period = '30d', startDate, endDate } = req.query;

    const salesAnalytics = await getSalesAnalytics(period, startDate, endDate);

    if (format === 'csv') {
      const csvContent = generateSalesCSV(
        salesAnalytics.recentTransactions || [],
        salesAnalytics.periodLabel
      );
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="menumargin-sales-report-${period}.csv"`
      );
      return res.status(200).send(csvContent);
    } else if (format === 'pdf') {
      const [overview, profitability, matrix] = await Promise.all([
        getAnalyticsOverview(),
        getRecipeProfitabilityAnalysis({}),
        getMenuEngineeringMatrix(period, startDate, endDate),
      ]);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="menumargin-sales-financial-report-${period}.pdf"`
      );

      return generateBusinessSummaryPDF(
        {
          periodLabel: salesAnalytics.periodLabel,
          overview,
          recipes: profitability.recipes,
          sales: salesAnalytics,
          menuEngineering: matrix,
        },
        res
      );
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid report format. Supported formats are "csv" and "pdf".',
      });
    }
  } catch (err) {
    next(err);
  }
};

