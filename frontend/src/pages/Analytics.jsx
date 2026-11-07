import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  TrendingUp,
  DollarSign,
  PieChart,
  BarChart3,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Sliders,
  AlertCircle,
  HelpCircle,
  Download,
  PlusCircle,
  Calendar,
  Sparkles,
  ShoppingBag,
  Flame,
  CheckCircle2,
  X,
  FileSpreadsheet,
  FileText,
  Filter,
  Search,
  ChevronDown,
} from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import SectionCard from '../components/SectionCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import {
  getRecipes,
  getAnalyticsOverview,
  getProfitabilityAnalysis,
  getSalesAnalytics,
  getMenuEngineeringMatrix,
  getIngredientSpending,
  getAnalyticsTrends,
  recordSale,
  listSales,
  downloadReport,
  getRecipeSensitivity,
} from '../services/api.js';

export default function Analytics() {
  const [searchParams] = useSearchParams();
  const urlRecipeId = searchParams.get('recipeId');

  // Active top tab
  const [activeTab, setActiveTab] = useState('matrix'); // 'matrix' | 'profitability' | 'sales' | 'ingredients' | 'sensitivity'

  // Date filter controls
  const [period, setPeriod] = useState('30d'); // 'today' | '7d' | '30d' | '90d' | 'all' | 'custom'
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  // Primary data states
  const [overview, setOverview] = useState(null);
  const [profitabilityData, setProfitabilityData] = useState(null);
  const [salesData, setSalesData] = useState(null);
  const [matrixData, setMatrixData] = useState(null);
  const [ingredientSpendingData, setIngredientSpendingData] = useState(null);
  const [trendsData, setTrendsData] = useState(null);
  const [recipesList, setRecipesList] = useState([]);

  // Sensitivity simulator state (preserved from previous version)
  const [selectedRecipeId, setSelectedRecipeId] = useState(urlRecipeId || '');
  const [sensitivityData, setSensitivityData] = useState(null);
  const [hikePercentage, setHikePercentage] = useState(25);
  const [targetMargin, setTargetMargin] = useState(70);
  const [loadingSensitivity, setLoadingSensitivity] = useState(false);

  // Profitability table filters
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('marginDesc');

  // Matrix quadrant filter
  const [selectedQuadrant, setSelectedQuadrant] = useState('ALL'); // 'ALL' | 'STAR' | 'PLOWHORSE' | 'PUZZLE' | 'DOG'

  // Loading & notification states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [notification, setNotification] = useState(null);
  const [downloading, setDownloading] = useState(null);

  // Record Sale Modal State
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [submittingSale, setSubmittingSale] = useState(false);
  const [saleForm, setSaleForm] = useState({
    recipeId: '',
    quantitySold: 1,
    unitPrice: '',
    saleDate: new Date().toISOString().split('T')[0],
    notes: '',
  });

  // Load all analytics data
  const loadAllAnalytics = async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const filterParams = {
        period,
        ...(period === 'custom' && customStart ? { startDate: customStart } : {}),
        ...(period === 'custom' && customEnd ? { endDate: customEnd } : {}),
      };

      const [
        overviewRes,
        profitRes,
        salesRes,
        matrixRes,
        ingSpendRes,
        trendsRes,
        allRecipesRes,
      ] = await Promise.all([
        getAnalyticsOverview(targetMargin),
        getProfitabilityAnalysis({
          category: categoryFilter,
          status: statusFilter,
          search: searchTerm,
          sort: sortBy,
        }),
        getSalesAnalytics(period, filterParams.startDate, filterParams.endDate),
        getMenuEngineeringMatrix(filterParams),
        getIngredientSpending(filterParams),
        getAnalyticsTrends(filterParams),
        getRecipes(),
      ]);

      setOverview(overviewRes);
      setProfitabilityData(profitRes);
      setSalesData(salesRes);
      setMatrixData(matrixRes);
      setIngredientSpendingData(ingSpendRes);
      setTrendsData(trendsRes);
      setRecipesList(allRecipesRes);

      // Initialize default recipe for sale form and sensitivity
      const defRecipeId = urlRecipeId || (allRecipesRes.length > 0 ? allRecipesRes[0]._id : '');
      if (defRecipeId && !selectedRecipeId) {
        setSelectedRecipeId(defRecipeId);
      }
      if (defRecipeId && !saleForm.recipeId) {
        const found = allRecipesRes.find((r) => r._id === defRecipeId);
        setSaleForm((prev) => ({
          ...prev,
          recipeId: defRecipeId,
          unitPrice: found ? found.sellingPrice : '',
        }));
      }

      if (defRecipeId) {
        loadSensitivity(defRecipeId, targetMargin);
      }
    } catch (err) {
      console.error('Failed to load analytics suite:', err);
      setError(err.message || 'Failed to load analytics dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadSensitivity = async (recipeId, marginTarget = 70) => {
    if (!recipeId) return;
    try {
      setLoadingSensitivity(true);
      const data = await getRecipeSensitivity(recipeId, marginTarget);
      setSensitivityData(data);
    } catch (err) {
      console.error('Failed to load sensitivity analysis:', err);
    } finally {
      setLoadingSensitivity(false);
    }
  };

  useEffect(() => {
    loadAllAnalytics();
  }, [period, customStart, customEnd]);

  useEffect(() => {
    // When table filters change, refresh profitability data independently
    const fetchFilteredProfitability = async () => {
      try {
        const data = await getProfitabilityAnalysis({
          category: categoryFilter,
          status: statusFilter,
          search: searchTerm,
          sort: sortBy,
        });
        setProfitabilityData(data);
      } catch (err) {
        console.error('Failed to filter profitability:', err);
      }
    };
    fetchFilteredProfitability();
  }, [categoryFilter, statusFilter, searchTerm, sortBy]);

  // Handle Recipe Selection in Modal
  const handleRecipeChangeInModal = (recipeId) => {
    const selected = recipesList.find((r) => r._id === recipeId);
    setSaleForm((prev) => ({
      ...prev,
      recipeId,
      unitPrice: selected ? selected.sellingPrice : '',
    }));
  };

  // Submit Sale Transaction
  const handleRecordSaleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmittingSale(true);
      const payload = {
        recipeId: saleForm.recipeId,
        quantitySold: parseInt(saleForm.quantitySold, 10),
        unitPrice: saleForm.unitPrice ? parseFloat(saleForm.unitPrice) : undefined,
        saleDate: saleForm.saleDate || new Date().toISOString(),
        notes: saleForm.notes,
      };

      const result = await recordSale(payload);
      setIsRecordModalOpen(false);

      // Trigger success notification
      setNotification({
        type: 'success',
        message: `Sale recorded: ${result.sale.quantitySold}x ${result.sale.recipeName} (Revenue: ₹${result.sale.totalRevenue.toFixed(2)}, Gross Profit: ₹${result.sale.grossProfit.toFixed(2)})`,
      });

      // Reset form
      setSaleForm({
        recipeId: recipesList.length > 0 ? recipesList[0]._id : '',
        quantitySold: 1,
        unitPrice: recipesList.length > 0 ? recipesList[0].sellingPrice : '',
        saleDate: new Date().toISOString().split('T')[0],
        notes: '',
      });

      // Reload fresh analytics
      loadAllAnalytics(true);

      setTimeout(() => setNotification(null), 6000);
    } catch (err) {
      alert(`Failed to record sale: ${err.message}`);
    } finally {
      setSubmittingSale(false);
    }
  };

  // Download Report Handler
  const handleDownloadReport = async (type, format) => {
    try {
      setDownloading(`${type}-${format}`);
      const params = {
        period,
        ...(period === 'custom' && customStart ? { startDate: customStart } : {}),
        ...(period === 'custom' && customEnd ? { endDate: customEnd } : {}),
      };
      await downloadReport(type, format, params);
    } catch (err) {
      alert(`Report download failed: ${err.message}`);
    } finally {
      setDownloading(null);
    }
  };

  // Computed sale calculation preview for modal
  const selectedModalRecipe = useMemo(() => {
    return recipesList.find((r) => r._id === saleForm.recipeId);
  }, [recipesList, saleForm.recipeId]);

  const modalPreview = useMemo(() => {
    if (!selectedModalRecipe) return null;
    const qty = parseInt(saleForm.quantitySold, 10) || 1;
    const unitPrice =
      saleForm.unitPrice !== '' ? parseFloat(saleForm.unitPrice) : selectedModalRecipe.sellingPrice;
    const unitCost = selectedModalRecipe.costPerServing || 0;
    const rev = unitPrice * qty;
    const cost = unitCost * qty;
    const profit = rev - cost;
    const margin = rev > 0 ? (profit / rev) * 100 : 0;
    return {
      revenue: rev.toFixed(2),
      cost: cost.toFixed(2),
      profit: profit.toFixed(2),
      margin: margin.toFixed(1),
    };
  }, [selectedModalRecipe, saleForm.quantitySold, saleForm.unitPrice]);

  // Categories list for filter dropdown
  const categories = useMemo(() => {
    const set = new Set(recipesList.map((r) => r.category));
    return ['All', ...Array.from(set)];
  }, [recipesList]);

  // Filtered Matrix Dishes
  const filteredMatrixDishes = useMemo(() => {
    if (!matrixData || !matrixData.recipes) return [];
    if (selectedQuadrant === 'ALL') return matrixData.recipes;
    return matrixData.recipes.filter((r) => r.quadrant === selectedQuadrant);
  }, [matrixData, selectedQuadrant]);

  return (
    <div className="space-y-8 pb-16">
      {/* Top Page Header with Global Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <PageHeader
          title="Advanced Analytics & Business Intelligence"
          description="Real-time recipe profitability matrices, sales performance tracking, Boston Consulting Group (BCG) menu engineering, and raw material consumption analytics."
          badge="Executive Intelligence"
        />

        {/* Global Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Refresh Button */}
          <button
            onClick={() => loadAllAnalytics(true)}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/80 hover:border-slate-600 text-slate-300 hover:text-white text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
            title="Refresh live metrics"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin text-[#8B5CF6]' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          {/* Record Sale Action */}
          <button
            onClick={() => setIsRecordModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] hover:from-[#7C3AED] hover:to-[#6D28D9] text-white text-xs font-bold shadow-lg shadow-[#8B5CF6]/20 transition-all cursor-pointer"
          >
            <PlusCircle size={15} />
            <span>Record Sale</span>
          </button>

          {/* Export Reports Dropdown / Buttons */}
          <div className="flex items-center bg-slate-900 border border-slate-700/80 rounded-xl p-0.5">
            <button
              onClick={() => handleDownloadReport('profitability', 'pdf')}
              disabled={downloading !== null}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
              title="Download Executive PDF Summary"
            >
              <FileText size={13} className="text-rose-400" />
              <span>PDF Report</span>
            </button>
            <div className="w-[1px] h-4 bg-slate-700" />
            <button
              onClick={() => handleDownloadReport('profitability', 'csv')}
              disabled={downloading !== null}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
              title="Download Profitability CSV"
            >
              <FileSpreadsheet size={13} className="text-emerald-400" />
              <span>Profit CSV</span>
            </button>
            <div className="w-[1px] h-4 bg-slate-700" />
            <button
              onClick={() => handleDownloadReport('sales', 'csv')}
              disabled={downloading !== null}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
              title="Download Sales Log CSV"
            >
              <FileSpreadsheet size={13} className="text-blue-400" />
              <span>Sales CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Floating Notification Alert */}
      {notification && (
        <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm shadow-lg shadow-emerald-500/5 animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-[#22C55E]" />
            <span className="font-semibold">{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="p-1 text-slate-400 hover:text-white rounded-lg"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Server Error Alert */}
      {error && (
        <div className="flex items-center justify-between p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="text-rose-400" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => loadAllAnalytics(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw size={12} />
            Retry
          </button>
        </div>
      )}

      {/* Date Range Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-3.5 rounded-2xl bg-[#151D30] border border-slate-800/80 shadow-md">
        <div className="flex items-center gap-2">
          <Calendar size={15} className="text-[#8B5CF6]" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Analytics Period:
          </span>
          <div className="inline-flex rounded-xl bg-slate-900/90 p-1 border border-slate-800">
            {[
              { id: 'today', label: 'Today' },
              { id: '7d', label: 'Last 7 Days' },
              { id: '30d', label: 'Last 30 Days' },
              { id: '90d', label: 'Last 90 Days' },
              { id: 'all', label: 'All Time' },
              { id: 'custom', label: 'Custom' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setPeriod(p.id)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  period === p.id
                    ? 'bg-[#8B5CF6] text-white shadow-md shadow-[#8B5CF6]/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Date Range Pickers */}
        {period === 'custom' && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
            />
          </div>
        )}

        <div className="text-xs text-slate-400">
          Showing sales data from:{' '}
          <span className="text-white font-medium">
            {salesData?.dateRange?.startDate
              ? new Date(salesData.dateRange.startDate).toLocaleDateString('en-IN', {
                  month: 'short',
                  day: 'numeric',
                })
              : 'N/A'}{' '}
            –{' '}
            {salesData?.dateRange?.endDate
              ? new Date(salesData.dateRange.endDate).toLocaleDateString('en-IN', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : 'N/A'}
          </span>
        </div>
      </div>

      {/* 8 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Active Recipes"
          value={loading ? '...' : (overview?.totalRecipes || 0)}
          subtext={`${overview?.recipesRequiringAdjustmentCount || 0} need price adjustments`}
          icon={Layers}
          variant="purple"
        />
        <StatCard
          label="Average Gross Margin"
          value={loading ? '...' : `${overview?.averageGrossMargin || 0}%`}
          subtext="Target benchmark: 65% – 75%"
          icon={TrendingUp}
          variant={
            (overview?.averageGrossMargin || 0) >= 70
              ? 'green'
              : (overview?.averageGrossMargin || 0) >= 60
              ? 'blue'
              : 'amber'
          }
        />
        <StatCard
          label="Avg Food Cost %"
          value={loading ? '...' : `${overview?.averageFoodCostPercent || 0}%`}
          subtext="Raw material cost share"
          icon={PieChart}
          variant="amber"
        />
        <StatCard
          label="Avg Preparation Cost"
          value={loading ? '...' : `₹${overview?.averagePreparationCost?.toFixed(2) || '0.00'}`}
          subtext="Per-portion ingredient cost"
          icon={DollarSign}
          variant="blue"
        />
        <StatCard
          label="Highest Margin Dish"
          value={loading ? '...' : (overview?.highestMarginRecipe?.name || 'N/A')}
          subtext={
            overview?.highestMarginRecipe
              ? `${overview.highestMarginRecipe.grossMarginPercent}% margin (₹${overview.highestMarginRecipe.sellingPrice})`
              : 'No recipes recorded'
          }
          icon={Sparkles}
          variant="green"
        />
        <StatCard
          label="Lowest Margin Dish"
          value={loading ? '...' : (overview?.lowestMarginRecipe?.name || 'N/A')}
          subtext={
            overview?.lowestMarginRecipe
              ? `${overview.lowestMarginRecipe.grossMarginPercent}% margin (₹${overview.lowestMarginRecipe.sellingPrice})`
              : 'No recipes recorded'
          }
          icon={AlertCircle}
          variant="rose"
        />
        <StatCard
          label="Most Expensive Dish"
          value={loading ? '...' : (overview?.mostExpensiveDish?.name || 'N/A')}
          subtext={
            overview?.mostExpensiveDish
              ? `₹${overview.mostExpensiveDish.costPerServing.toFixed(2)} prep cost / serving`
              : 'No recipes recorded'
          }
          icon={Flame}
          variant="amber"
        />
        <StatCard
          label="Total Recorded Revenue"
          value={loading ? '...' : `₹${salesData?.summary?.totalRevenue?.toLocaleString('en-IN') || '0'}`}
          subtext={`${salesData?.summary?.totalPortionsSold || 0} portions sold in period`}
          icon={ShoppingBag}
          variant="green"
        />
      </div>

      {/* Primary Navigation Tabs */}
      <div className="flex border-b border-slate-800">
        <div className="flex space-x-1 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'matrix', label: 'BCG Menu Engineering', icon: Flame, badge: matrixData?.totalPortionsSold ? `${matrixData.totalPortionsSold} Sold` : null },
            { id: 'profitability', label: 'Profitability Matrix', icon: BarChart3, badge: profitabilityData?.totalEvaluated ? `${profitabilityData.totalEvaluated} Dishes` : null },
            { id: 'sales', label: 'Sales Performance & Trends', icon: TrendingUp, badge: salesData?.summary?.totalTransactions ? `${salesData.summary.totalTransactions} Txns` : null },
            { id: 'ingredients', label: 'Raw Material Consumption', icon: PieChart, badge: ingredientSpendingData?.totalIngredientsCount ? `${ingredientSpendingData.totalIngredientsCount} Items` : null },
            { id: 'sensitivity', label: 'Price Sensitivity Simulator', icon: Sliders, badge: 'What-If Engine' },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 rounded-t-xl text-xs font-bold tracking-wide transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#151D30] text-white border-t-2 border-[#8B5CF6] border-x border-slate-800/80 shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                }`}
              >
                <Icon size={14} className={isActive ? 'text-[#8B5CF6]' : 'text-slate-400'} />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                      isActive
                        ? 'bg-[#8B5CF6]/20 text-[#8B5CF6]'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          TAB 1: MENU ENGINEERING MATRIX (BCG MATRIX)
          ========================================================================= */}
      {activeTab === 'matrix' && (
        <div className="space-y-6">
          {/* Informative Header & Strategic Explanation */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-900/20 via-[#151D30] to-slate-900 border border-slate-800 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/30 uppercase tracking-wider">
                  Menu Engineering (Kasavana &amp; Smith Matrix)
                </span>
                <span className="text-xs text-slate-400">
                  Grounded in actual dish transactions ({salesData?.summary?.totalPortionsSold || 0} portions)
                </span>
              </div>
              <h3 className="text-lg font-bold text-white mt-1.5">
                Popularity vs Profitability Quadrant Analysis
              </h3>
              <p className="text-xs text-slate-400 max-w-2xl mt-0.5">
                Every dish is evaluated against average menu sales volume (cutoff:{' '}
                <strong className="text-white">{matrixData?.thresholds?.salesPopularityCutoff || 0} portions</strong>)
                and standard gross profit margin (benchmark:{' '}
                <strong className="text-white">{matrixData?.thresholds?.marginBenchmarkPercent || 70}%</strong>).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setSelectedQuadrant('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedQuadrant === 'ALL'
                    ? 'bg-[#8B5CF6] text-white shadow-md'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                All ({matrixData?.totalRecipesEvaluated || 0})
              </button>
              <button
                onClick={() => setSelectedQuadrant('STAR')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  selectedQuadrant === 'STAR'
                    ? 'bg-[#22C55E] text-slate-950 font-extrabold shadow-md'
                    : 'bg-slate-900 text-emerald-400 hover:text-emerald-300 border border-emerald-500/20'
                }`}
              >
                <span>⭐ Stars</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-500/20">
                  {matrixData?.summary?.starsCount || 0}
                </span>
              </button>
              <button
                onClick={() => setSelectedQuadrant('PLOWHORSE')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  selectedQuadrant === 'PLOWHORSE'
                    ? 'bg-amber-500 text-slate-950 font-extrabold shadow-md'
                    : 'bg-slate-900 text-amber-400 hover:text-amber-300 border border-amber-500/20'
                }`}
              >
                <span>🐎 Plowhorses</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/20">
                  {matrixData?.summary?.plowhorsesCount || 0}
                </span>
              </button>
              <button
                onClick={() => setSelectedQuadrant('PUZZLE')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  selectedQuadrant === 'PUZZLE'
                    ? 'bg-purple-500 text-white font-extrabold shadow-md'
                    : 'bg-slate-900 text-purple-400 hover:text-purple-300 border border-purple-500/20'
                }`}
              >
                <span>🧩 Puzzles</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-purple-500/20">
                  {matrixData?.summary?.puzzlesCount || 0}
                </span>
              </button>
              <button
                onClick={() => setSelectedQuadrant('DOG')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  selectedQuadrant === 'DOG'
                    ? 'bg-rose-500 text-white font-extrabold shadow-md'
                    : 'bg-slate-900 text-rose-400 hover:text-rose-300 border border-rose-500/20'
                }`}
              >
                <span>🐕 Dogs</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-500/20">
                  {matrixData?.summary?.dogsCount || 0}
                </span>
              </button>
            </div>
          </div>

          {/* Quadrant Visual Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* STARS */}
            <div
              className={`p-5 rounded-2xl border transition-all ${
                selectedQuadrant === 'STAR' || selectedQuadrant === 'ALL'
                  ? 'bg-gradient-to-br from-emerald-950/20 via-[#151D30] to-slate-900 border-emerald-500/40 shadow-lg shadow-emerald-500/5'
                  : 'opacity-40 bg-[#151D30] border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-emerald-500/20">
                <div className="flex items-center gap-2">
                  <span className="text-xl">⭐</span>
                  <div>
                    <h4 className="text-sm font-bold text-emerald-400 uppercase tracking-wide">
                      Stars (High Profit, High Popularity)
                    </h4>
                    <p className="text-[11px] text-slate-400">High margin &amp; top guest demand</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-xl text-xs font-extrabold bg-emerald-500/20 text-[#22C55E] border border-emerald-500/30">
                  {matrixData?.summary?.starsCount || 0} Dishes
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-3 font-medium bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/20">
                🎯 <strong>Strategic Action:</strong> Protect recipe consistency, maintain high visibility at prime menu real-estate, never discount.
              </p>
              <div className="mt-4 space-y-2">
                {matrixData?.recipes?.filter((r) => r.quadrant === 'STAR').length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-2">No dishes in this quadrant yet.</p>
                ) : (
                  matrixData?.recipes
                    ?.filter((r) => r.quadrant === 'STAR')
                    .map((dish) => (
                      <div
                        key={dish.recipeId}
                        className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">{dish.name}</div>
                          <span className="text-[11px] text-slate-400">
                            {dish.portionsSold} portions sold · ₹{dish.totalRevenue.toFixed(2)} rev
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-extrabold text-[#22C55E]">
                            {dish.grossMarginPercent}% Margin
                          </span>
                          <div className="text-[10px] text-slate-400">₹{dish.profitPerPortion.toFixed(2)} profit/unit</div>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>

            {/* PLOWHORSES */}
            <div
              className={`p-5 rounded-2xl border transition-all ${
                selectedQuadrant === 'PLOWHORSE' || selectedQuadrant === 'ALL'
                  ? 'bg-gradient-to-br from-amber-950/20 via-[#151D30] to-slate-900 border-amber-500/40 shadow-lg shadow-amber-500/5'
                  : 'opacity-40 bg-[#151D30] border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-amber-500/20">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🐎</span>
                  <div>
                    <h4 className="text-sm font-bold text-amber-400 uppercase tracking-wide">
                      Plowhorses (Low Profit, High Popularity)
                    </h4>
                    <p className="text-[11px] text-slate-400">Guest favorites with thin profit margins</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-xl text-xs font-extrabold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  {matrixData?.summary?.plowhorsesCount || 0} Dishes
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-3 font-medium bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20">
                🎯 <strong>Strategic Action:</strong> Carefully increment menu price (+5–8%), portion control expensive raw materials, renegotiate bulk supplier rates.
              </p>
              <div className="mt-4 space-y-2">
                {matrixData?.recipes?.filter((r) => r.quadrant === 'PLOWHORSE').length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-2">No dishes in this quadrant yet.</p>
                ) : (
                  matrixData?.recipes
                    ?.filter((r) => r.quadrant === 'PLOWHORSE')
                    .map((dish) => (
                      <div
                        key={dish.recipeId}
                        className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">{dish.name}</div>
                          <span className="text-[11px] text-slate-400">
                            {dish.portionsSold} portions sold · ₹{dish.totalRevenue.toFixed(2)} rev
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-extrabold text-amber-400">
                            {dish.grossMarginPercent}% Margin
                          </span>
                          <div className="text-[10px] text-slate-400">₹{dish.profitPerPortion.toFixed(2)} profit/unit</div>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>

            {/* PUZZLES */}
            <div
              className={`p-5 rounded-2xl border transition-all ${
                selectedQuadrant === 'PUZZLE' || selectedQuadrant === 'ALL'
                  ? 'bg-gradient-to-br from-purple-950/20 via-[#151D30] to-slate-900 border-purple-500/40 shadow-lg shadow-purple-500/5'
                  : 'opacity-40 bg-[#151D30] border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-purple-500/20">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🧩</span>
                  <div>
                    <h4 className="text-sm font-bold text-purple-400 uppercase tracking-wide">
                      Puzzles (High Profit, Low Popularity)
                    </h4>
                    <p className="text-[11px] text-slate-400">High gross margin but slow sales rate</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-xl text-xs font-extrabold bg-purple-500/20 text-purple-400 border border-purple-500/30">
                  {matrixData?.summary?.puzzlesCount || 0} Dishes
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-3 font-medium bg-purple-500/10 p-2.5 rounded-xl border border-purple-500/20">
                🎯 <strong>Strategic Action:</strong> Increase menu prominence, train floor servers to recommend, bundle into chef combos, test modest promo discount.
              </p>
              <div className="mt-4 space-y-2">
                {matrixData?.recipes?.filter((r) => r.quadrant === 'PUZZLE').length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-2">No dishes in this quadrant yet.</p>
                ) : (
                  matrixData?.recipes
                    ?.filter((r) => r.quadrant === 'PUZZLE')
                    .map((dish) => (
                      <div
                        key={dish.recipeId}
                        className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">{dish.name}</div>
                          <span className="text-[11px] text-slate-400">
                            {dish.portionsSold} portions sold · ₹{dish.totalRevenue.toFixed(2)} rev
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-extrabold text-[#8B5CF6]">
                            {dish.grossMarginPercent}% Margin
                          </span>
                          <div className="text-[10px] text-slate-400">₹{dish.profitPerPortion.toFixed(2)} profit/unit</div>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>

            {/* DOGS */}
            <div
              className={`p-5 rounded-2xl border transition-all ${
                selectedQuadrant === 'DOG' || selectedQuadrant === 'ALL'
                  ? 'bg-gradient-to-br from-rose-950/20 via-[#151D30] to-slate-900 border-rose-500/40 shadow-lg shadow-rose-500/5'
                  : 'opacity-40 bg-[#151D30] border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-rose-500/20">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🐕</span>
                  <div>
                    <h4 className="text-sm font-bold text-rose-400 uppercase tracking-wide">
                      Dogs (Low Profit, Low Popularity)
                    </h4>
                    <p className="text-[11px] text-slate-400">Underperforming in both volume &amp; profitability</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-xl text-xs font-extrabold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  {matrixData?.summary?.dogsCount || 0} Dishes
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-3 font-medium bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/20">
                🎯 <strong>Strategic Action:</strong> Reformulate recipe to reduce raw cost, increase price to reach 65%+ margin, or retire dish from the menu.
              </p>
              <div className="mt-4 space-y-2">
                {matrixData?.recipes?.filter((r) => r.quadrant === 'DOG').length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-2">No dishes in this quadrant yet.</p>
                ) : (
                  matrixData?.recipes
                    ?.filter((r) => r.quadrant === 'DOG')
                    .map((dish) => (
                      <div
                        key={dish.recipeId}
                        className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">{dish.name}</div>
                          <span className="text-[11px] text-slate-400">
                            {dish.portionsSold} portions sold · ₹{dish.totalRevenue.toFixed(2)} rev
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-extrabold text-rose-400">
                            {dish.grossMarginPercent}% Margin
                          </span>
                          <div className="text-[10px] text-slate-400">₹{dish.profitPerPortion.toFixed(2)} profit/unit</div>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>

          {/* Full Tabular Breakdown for Menu Engineering */}
          <SectionCard
            title="Menu Engineering Strategic Ledger"
            subtitle="Full classification table showing volume share, margin share, and action directives"
            icon={Flame}
          >
            <div className="overflow-x-auto -mx-6 -my-6">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-6">Recipe / Dish</th>
                    <th className="py-3 px-4">Quadrant</th>
                    <th className="py-3 px-4">Portions Sold</th>
                    <th className="py-3 px-4">Menu Price</th>
                    <th className="py-3 px-4">Food Cost</th>
                    <th className="py-3 px-4">Gross Margin</th>
                    <th className="py-3 px-4">Total Revenue</th>
                    <th className="py-3 px-6">Strategic Recommendation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {filteredMatrixDishes.map((r) => {
                    const badgeStyles =
                      r.quadrant === 'STAR'
                        ? 'bg-emerald-500/15 text-[#22C55E] border-emerald-500/30'
                        : r.quadrant === 'PLOWHORSE'
                        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        : r.quadrant === 'PUZZLE'
                        ? 'bg-purple-500/15 text-[#8B5CF6] border-purple-500/30'
                        : 'bg-rose-500/15 text-rose-400 border-rose-500/30';

                    return (
                      <tr key={r.recipeId} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-3.5 px-6 font-semibold text-white">
                          <div>{r.name}</div>
                          <span className="text-[10px] text-slate-400 font-normal">
                            {r.category}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border ${badgeStyles}`}
                          >
                            {r.quadrant}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-white">
                          {r.portionsSold}
                        </td>
                        <td className="py-3.5 px-4 font-mono">₹{r.sellingPrice.toFixed(2)}</td>
                        <td className="py-3.5 px-4 font-mono text-amber-400">
                          ₹{r.costPerServing.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-white">
                          {r.grossMarginPercent}%
                        </td>
                        <td className="py-3.5 px-4 font-mono font-semibold text-white">
                          ₹{r.totalRevenue.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-6 text-slate-300 font-medium max-w-xs">
                          {r.actionRecommendation}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      )}

      {/* =========================================================================
          TAB 2: PROFITABILITY ANALYSIS MATRIX
          ========================================================================= */}
      {activeTab === 'profitability' && (
        <div className="space-y-6">
          {/* Filter and Search Controls */}
          <div className="p-4 rounded-2xl bg-[#151D30] border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              {/* Search Box */}
              <div className="relative flex-1 sm:w-64">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder="Search recipes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-400">Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
                >
                  <option value="All">All Statuses</option>
                  <option value="High Margin">High Margin (≥70%)</option>
                  <option value="Moderate Margin">Moderate (60–70%)</option>
                  <option value="Low Margin">Low Margin (&lt;60%)</option>
                  <option value="Loss Making">Loss Making (&lt;0%)</option>
                </select>
              </div>

              {/* Category Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-400">Category:</span>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Sort Order Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Sort By:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
              >
                <option value="marginDesc">Highest Margin %</option>
                <option value="marginAsc">Lowest Margin %</option>
                <option value="profitDesc">Highest Gross Profit (₹)</option>
                <option value="costDesc">Highest Food Cost</option>
              </select>
            </div>
          </div>

          {/* Status Count Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-400">High Margin (≥70%)</span>
              <span className="text-sm font-extrabold text-[#22C55E]">
                {profitabilityData?.statusCounts?.highMargin || 0}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-between">
              <span className="text-xs font-semibold text-blue-400">Moderate (60–70%)</span>
              <span className="text-sm font-extrabold text-blue-400">
                {profitabilityData?.statusCounts?.moderateMargin || 0}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-400">Low Margin (&lt;60%)</span>
              <span className="text-sm font-extrabold text-amber-400">
                {profitabilityData?.statusCounts?.lowMargin || 0}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-between">
              <span className="text-xs font-semibold text-rose-400">Loss Making (&lt;0%)</span>
              <span className="text-sm font-extrabold text-rose-400">
                {profitabilityData?.statusCounts?.lossMaking || 0}
              </span>
            </div>
          </div>

          {/* Table */}
          <SectionCard
            title="Recipe Margin &amp; Profitability Ledger"
            subtitle="Real-time recipe cost calculations, gross margins, and target pricing recommendations"
            icon={BarChart3}
          >
            <div className="overflow-x-auto -mx-6 -my-6">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-6">Recipe</th>
                    <th className="py-3 px-4">Portions</th>
                    <th className="py-3 px-4">Menu Price</th>
                    <th className="py-3 px-4">Food Cost / Serving</th>
                    <th className="py-3 px-4">Gross Profit</th>
                    <th className="py-3 px-4">Food Cost %</th>
                    <th className="py-3 px-4">Gross Margin</th>
                    <th className="py-3 px-4">Margin Status</th>
                    <th className="py-3 px-6">Target Selling Price (70%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {profitabilityData?.recipes?.map((r) => {
                    const statusBadge =
                      r.status === 'High Margin'
                        ? 'bg-emerald-500/15 text-[#22C55E] border-emerald-500/30'
                        : r.status === 'Moderate Margin'
                        ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                        : r.status === 'Low Margin'
                        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        : 'bg-rose-500/15 text-rose-400 border-rose-500/30';

                    return (
                      <tr key={r.recipeId} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-3.5 px-6 font-semibold text-white">
                          <div>{r.name}</div>
                          <span className="text-[10px] text-slate-400 font-normal">
                            {r.category}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono">{r.servings}</td>
                        <td className="py-3.5 px-4 font-mono font-bold text-white">
                          ₹{r.sellingPrice.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-semibold text-amber-400">
                          ₹{r.costPerServing.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-[#22C55E]">
                          ₹{r.grossProfit.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-400">
                          {r.foodCostPercent}%
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-extrabold text-white">{r.grossMarginPercent}%</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${statusBadge}`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-6">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white font-mono">
                              ₹{r.recommendedSellingPrice.toFixed(2)}
                            </span>
                            {r.recommendedSellingPrice > r.sellingPrice && (
                              <span className="text-[10px] text-amber-400 font-semibold">
                                (+₹{(r.recommendedSellingPrice - r.sellingPrice).toFixed(0)})
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      )}

      {/* =========================================================================
          TAB 3: SALES PERFORMANCE & TRENDS
          ========================================================================= */}
      {activeTab === 'sales' && (
        <div className="space-y-6">
          {/* Sales Performance Summary KPI Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="p-4 rounded-2xl bg-[#151D30] border border-slate-800">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Total Revenue
              </span>
              <p className="text-2xl font-black text-white mt-1">
                ₹{salesData?.summary?.totalRevenue?.toLocaleString('en-IN') || '0'}
              </p>
              <span className="text-[11px] text-emerald-400 font-medium">Recorded dish sales</span>
            </div>
            <div className="p-4 rounded-2xl bg-[#151D30] border border-slate-800">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Cost of Goods Sold (COGS)
              </span>
              <p className="text-2xl font-black text-amber-400 mt-1">
                ₹{salesData?.summary?.totalCost?.toLocaleString('en-IN') || '0'}
              </p>
              <span className="text-[11px] text-slate-400 font-medium">Raw ingredient prep cost</span>
            </div>
            <div className="p-4 rounded-2xl bg-[#151D30] border border-slate-800">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Gross Profit Realized
              </span>
              <p className="text-2xl font-black text-[#22C55E] mt-1">
                ₹{salesData?.summary?.totalGrossProfit?.toLocaleString('en-IN') || '0'}
              </p>
              <span className="text-[11px] text-emerald-400 font-medium">Net dish contribution</span>
            </div>
            <div className="p-4 rounded-2xl bg-[#151D30] border border-slate-800">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Overall Sales Margin
              </span>
              <p className="text-2xl font-black text-[#8B5CF6] mt-1">
                {salesData?.summary?.overallGrossMarginPercent || 0}%
              </p>
              <span className="text-[11px] text-slate-400 font-medium">Weighted realized margin</span>
            </div>
            <div className="p-4 rounded-2xl bg-[#151D30] border border-slate-800">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Portions Served
              </span>
              <p className="text-2xl font-black text-white mt-1">
                {salesData?.summary?.totalPortionsSold || 0}
              </p>
              <span className="text-[11px] text-slate-400 font-medium">
                across {salesData?.summary?.totalTransactions || 0} orders
              </span>
            </div>
          </div>

          {/* Interactive Responsive SVG Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* SVG Chart 1: Revenue vs Cost by Recipe */}
            <SectionCard
              title="Dish Revenue &amp; Profit Contribution"
              subtitle="Comparing total revenue vs gross profit realized per recipe"
              icon={TrendingUp}
            >
              <div className="p-4">
                {salesData?.byRecipe?.length === 0 ? (
                  <p className="text-xs text-slate-500 italic text-center py-8">
                    No sales recorded for this period.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {salesData?.byRecipe?.map((dish) => {
                      const maxRev = Math.max(...salesData.byRecipe.map((d) => d.totalRevenue), 1);
                      const revPct = Math.round((dish.totalRevenue / maxRev) * 100);
                      const profitPct = Math.round((dish.grossProfit / maxRev) * 100);

                      return (
                        <div key={dish.recipeId} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-white">{dish.recipeName}</span>
                            <span className="text-slate-400 font-mono">
                              ₹{dish.totalRevenue.toFixed(0)} Rev ·{' '}
                              <strong className="text-[#22C55E]">
                                ₹{dish.grossProfit.toFixed(0)} Profit
                              </strong>
                            </span>
                          </div>
                          <div className="w-full h-3 rounded-full bg-slate-900 overflow-hidden flex">
                            <div
                              style={{ width: `${revPct}%` }}
                              className="h-full bg-gradient-to-r from-[#8B5CF6] to-emerald-400 rounded-full"
                              title={`Revenue: ₹${dish.totalRevenue}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </SectionCard>

            {/* SVG Chart 2: Recipe Sales Volume Share */}
            <SectionCard
              title="Portion Volume Share"
              subtitle="Distribution of total portions sold across active recipes"
              icon={PieChart}
            >
              <div className="p-4">
                {salesData?.byRecipe?.length === 0 ? (
                  <p className="text-xs text-slate-500 italic text-center py-8">
                    No sales recorded for this period.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {salesData?.byRecipe?.map((dish) => {
                      const totalVol = salesData.summary.totalPortionsSold || 1;
                      const sharePct = ((dish.quantitySold / totalVol) * 100).toFixed(1);

                      return (
                        <div key={dish.recipeId} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-300">
                              {dish.recipeName} ({dish.category})
                            </span>
                            <span className="font-bold text-white">
                              {dish.quantitySold} portions ({sharePct}%)
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                            <div
                              style={{ width: `${sharePct}%` }}
                              className="h-full bg-[#8B5CF6] rounded-full"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </SectionCard>
          </div>

          {/* Recent Sales Transaction Log */}
          <SectionCard
            title="Chronological Sales Transactions"
            subtitle={`Showing recent verified dish sales (${salesData?.recentSales?.length || 0} displayed)`}
            icon={ShoppingBag}
            action={
              <button
                onClick={() => setIsRecordModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#8B5CF6]/20 hover:bg-[#8B5CF6]/30 text-[#8B5CF6] text-xs font-bold transition-all cursor-pointer"
              >
                <PlusCircle size={13} />
                Record Transaction
              </button>
            }
          >
            <div className="overflow-x-auto -mx-6 -my-6">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-6">Date &amp; Time</th>
                    <th className="py-3 px-4">Dish</th>
                    <th className="py-3 px-4">Portions</th>
                    <th className="py-3 px-4">Unit Menu Price</th>
                    <th className="py-3 px-4">Total Revenue</th>
                    <th className="py-3 px-4">Prep Cost</th>
                    <th className="py-3 px-4">Gross Profit</th>
                    <th className="py-3 px-6">Margin %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {salesData?.recentSales?.map((sale) => (
                    <tr key={sale._id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-6 text-slate-400 font-mono">
                        {new Date(sale.saleDate).toLocaleDateString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3 px-4 font-semibold text-white">
                        <div>{sale.recipeName}</div>
                        {sale.notes && (
                          <span className="text-[10px] text-slate-500 font-normal">
                            {sale.notes}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-white">
                        {sale.quantitySold}
                      </td>
                      <td className="py-3 px-4 font-mono">₹{sale.unitPrice.toFixed(2)}</td>
                      <td className="py-3 px-4 font-mono font-semibold text-white">
                        ₹{sale.totalRevenue.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 font-mono text-amber-400">
                        ₹{sale.totalCost.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-[#22C55E]">
                        ₹{sale.grossProfit.toFixed(2)}
                      </td>
                      <td className="py-3 px-6">
                        <span className="font-extrabold text-[#22C55E]">
                          {sale.grossMarginPercent}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      )}

      {/* =========================================================================
          TAB 4: RAW MATERIAL CONSUMPTION & SPENDING
          ========================================================================= */}
      {activeTab === 'ingredients' && (
        <div className="space-y-6">
          {/* Summary Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-[#151D30] border border-slate-800">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Total Raw Material Spend
              </span>
              <p className="text-2xl font-black text-amber-400 mt-1">
                ₹{ingredientSpendingData?.totalWholesaleSpend?.toLocaleString('en-IN') || '0'}
              </p>
              <span className="text-[11px] text-slate-400 font-medium">
                Derived directly from dish sales grammages
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-[#151D30] border border-slate-800">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Ingredients Consumed
              </span>
              <p className="text-2xl font-black text-white mt-1">
                {ingredientSpendingData?.totalIngredientsCount || 0}
              </p>
              <span className="text-[11px] text-slate-400 font-medium">Active pantry items used</span>
            </div>
            <div className="p-4 rounded-2xl bg-[#151D30] border border-slate-800">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Top Raw Material Cost Driver
              </span>
              <p className="text-2xl font-black text-[#8B5CF6] mt-1">
                {ingredientSpendingData?.ingredients?.[0]?.name || 'N/A'}
              </p>
              <span className="text-[11px] text-slate-400 font-medium">
                ₹{ingredientSpendingData?.ingredients?.[0]?.totalCost?.toFixed(2) || '0.00'} total spend
              </span>
            </div>
          </div>

          {/* Consumption Ledger */}
          <SectionCard
            title="Raw Material Consumption Breakdown"
            subtitle="Derived mathematically from Portions Sold × Recipe Ingredient Grammages"
            icon={PieChart}
          >
            <div className="overflow-x-auto -mx-6 -my-6">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-6">Ingredient</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Total Consumed</th>
                    <th className="py-3 px-4">Market Price</th>
                    <th className="py-3 px-4">Total Wholesale Spend</th>
                    <th className="py-3 px-6">Cost Share of Total Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {ingredientSpendingData?.ingredients?.map((item) => (
                    <tr key={item.ingredientId} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-6 font-semibold text-white">{item.name}</td>
                      <td className="py-3.5 px-4 text-slate-400">{item.category}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-white">
                        {item.totalQuantityConsumed} {item.unit}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-400">
                        ₹{item.pricePerBaseUnit.toFixed(2)} / {item.unit}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-extrabold text-amber-400">
                        ₹{item.totalCost.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-28 h-2 rounded-full bg-slate-900 overflow-hidden">
                            <div
                              style={{ width: `${item.percentageOfTotalSpend}%` }}
                              className="h-full bg-amber-400 rounded-full"
                            />
                          </div>
                          <span className="font-bold text-slate-300 font-mono">
                            {item.percentageOfTotalSpend}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      )}

      {/* =========================================================================
          TAB 5: PRICE SENSITIVITY SIMULATOR (Preserved from Step 5/6)
          ========================================================================= */}
      {activeTab === 'sensitivity' && (
        <SectionCard
          title="Ingredient Price Sensitivity Simulator"
          subtitle="Simulate wholesale inflation on raw materials to observe margin erosion and discover recommended menu prices"
          icon={Sliders}
          badge="Core Innovation"
          action={
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 hidden sm:inline">Select Dish:</span>
              <select
                value={selectedRecipeId}
                onChange={(e) => {
                  setSelectedRecipeId(e.target.value);
                  loadSensitivity(e.target.value, targetMargin);
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
              >
                {recipesList.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name} (₹{r.sellingPrice.toFixed(0)})
                  </option>
                ))}
              </select>
            </div>
          }
        >
          {loadingSensitivity ? (
            <div className="h-48 rounded-xl bg-slate-900/40 animate-pulse" />
          ) : !sensitivityData ? (
            <div className="p-8 text-center text-slate-500 text-sm">
              Please select a recipe to perform sensitivity analysis.
            </div>
          ) : (
            <div className="space-y-6">
              {/* Top Cost Drivers Banner */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-[#8B5CF6]/15 via-purple-500/10 to-transparent border border-[#8B5CF6]/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-bold text-[#8B5CF6] uppercase tracking-wider block">
                    Top Financial Exposure Drivers
                  </span>
                  <p className="text-sm font-semibold text-white mt-0.5">
                    Ingredients driving the largest share of {sensitivityData.recipeName}&apos;s food cost
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {sensitivityData.topCostDrivers?.map((driver) => (
                    <span
                      key={driver.name}
                      className="px-3 py-1 rounded-lg text-xs font-semibold bg-slate-900/80 border border-slate-700/80 text-white flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#8B5CF6]" />
                      {driver.name}: <strong className="text-amber-400">{driver.share}</strong>
                    </span>
                  ))}
                </div>
              </div>

              {/* Simulation Controls */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-900/50 border border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-300">
                    Wholesale Price Surge Scenario:
                  </span>
                  <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700">
                    {[10, 25, 50].map((pct) => (
                      <button
                        key={pct}
                        onClick={() => setHikePercentage(pct)}
                        className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                          hikePercentage === pct
                            ? 'bg-[#8B5CF6] text-white shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        +{pct}% Hike
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-300">Target Gross Margin:</span>
                  <select
                    value={targetMargin}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setTargetMargin(val);
                      if (selectedRecipeId) loadSensitivity(selectedRecipeId, val);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white"
                  >
                    <option value={65}>65% Margin</option>
                    <option value={70}>70% Margin</option>
                    <option value={75}>75% Margin</option>
                    <option value={80}>80% Margin</option>
                  </select>
                </div>
              </div>

              {/* Sensitivity Impact Table */}
              <div className="overflow-x-auto -mx-6">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-6">Ingredient</th>
                      <th className="py-3 px-4">Cost Share of Dish</th>
                      <th className="py-3 px-4">Sensitivity Rank</th>
                      <th className="py-3 px-4">Base Cost</th>
                      <th className="py-3 px-4">Simulated (+{hikePercentage}%)</th>
                      <th className="py-3 px-4">New Margin %</th>
                      <th className="py-3 px-4">Margin Drop (Δ)</th>
                      <th className="py-3 px-6">Suggested Menu Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {sensitivityData.ingredientsSensitivity?.map((item) => {
                      const scenario =
                        item.scenarios.find((s) => s.hikePercentage === hikePercentage) ||
                        item.scenarios[1];

                      const rankBadge =
                        item.sensitivityRank === 'HIGH'
                          ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                          : item.sensitivityRank === 'MEDIUM'
                          ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                          : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';

                      return (
                        <tr key={item.ingredientId} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-3 px-6 font-semibold text-white">
                            <div>{item.name}</div>
                            <span className="text-[10px] text-slate-500 font-normal">
                              {item.quantityUsed} {item.recipeUnit} @ ₹{item.currentPricePerUnit}/{item.unit}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-sm font-bold text-white">
                              {item.costPercentageOfDish}%
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-extrabold border ${rankBadge}`}
                            >
                              {item.sensitivityRank}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-400">
                            ₹{item.currentCost.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-amber-400">
                            ₹{scenario.simulatedPrice.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 font-bold text-white">
                            {scenario.newMarginPercent}%
                          </td>
                          <td className="py-3 px-4 font-semibold text-rose-400">
                            -{scenario.marginDrop}%
                          </td>
                          <td className="py-3 px-6 font-bold text-[#22C55E]">
                            ₹{scenario.suggestedSellingPrice.toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </SectionCard>
      )}

      {/* =========================================================================
          RECORD SALE MODAL DIALOG
          ========================================================================= */}
      {isRecordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-[#151D30] border border-slate-700/80 shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/60">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/30 flex items-center justify-center text-[#8B5CF6]">
                  <ShoppingBag size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Record Dish Sale</h3>
                  <p className="text-xs text-slate-400">Log customer orders for menu intelligence</p>
                </div>
              </div>
              <button
                onClick={() => setIsRecordModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleRecordSaleSubmit} className="p-6 space-y-4">
              {/* Recipe Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Select Dish / Recipe *
                </label>
                <select
                  required
                  value={saleForm.recipeId}
                  onChange={(e) => handleRecipeChangeInModal(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                >
                  {recipesList.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.name} — ₹{r.sellingPrice.toFixed(0)} ({r.category})
                    </option>
                  ))}
                </select>
              </div>

              {/* Quantity and Unit Price */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Quantity Sold (Portions) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={saleForm.quantitySold}
                    onChange={(e) =>
                      setSaleForm({ ...saleForm, quantitySold: Math.max(1, parseInt(e.target.value, 10) || 1) })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Unit Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={saleForm.unitPrice}
                    onChange={(e) => setSaleForm({ ...saleForm, unitPrice: e.target.value })}
                    placeholder={selectedModalRecipe ? `${selectedModalRecipe.sellingPrice}` : '0.00'}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>
              </div>

              {/* Date and Notes */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Sale Date
                  </label>
                  <input
                    type="date"
                    value={saleForm.saleDate}
                    onChange={(e) => setSaleForm({ ...saleForm, saleDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Service Notes
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Lunch rush, Zomato"
                    value={saleForm.notes}
                    onChange={(e) => setSaleForm({ ...saleForm, notes: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>
              </div>

              {/* Real-time Financial Impact Calculation Box */}
              {modalPreview && (
                <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Calculated Transaction Impact
                  </span>
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div>
                      <span className="text-[10px] text-slate-400">Revenue</span>
                      <p className="text-xs font-extrabold text-white">₹{modalPreview.revenue}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400">Prep Cost</span>
                      <p className="text-xs font-extrabold text-amber-400">₹{modalPreview.cost}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400">Gross Profit</span>
                      <p className="text-xs font-extrabold text-[#22C55E]">₹{modalPreview.profit}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400">Gross Margin</span>
                      <p className="text-xs font-extrabold text-[#8B5CF6]">
                        {modalPreview.margin}%
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsRecordModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingSale}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] hover:from-[#7C3AED] hover:to-[#6D28D9] text-white text-xs font-bold shadow-lg shadow-[#8B5CF6]/20 transition-all cursor-pointer disabled:opacity-50"
                >
                  {submittingSale ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" />
                      <span>Recording...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={14} />
                      <span>Record Transaction</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
