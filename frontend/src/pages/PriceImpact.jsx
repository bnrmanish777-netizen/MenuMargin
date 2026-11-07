import { useState, useEffect } from 'react';
import {
  Activity,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Layers,
  PieChart,
  Sliders,
  AlertTriangle,
  RefreshCw,
  Search,
  CheckCircle2,
  Calendar,
  Sparkles,
  ShieldAlert,
  ArrowRight,
  Info,
  Building2,
  ArrowUpDown,
} from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import SectionCard from '../components/SectionCard.jsx';
import SearchBar from '../components/SearchBar.jsx';
import Button from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import {
  getPriceImpactSummary,
  simulatePriceImpact,
  getIngredients,
  getAllPriceHistory,
} from '../services/api.js';

export default function PriceImpact() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [summaryData, setSummaryData] = useState(null);
  const [ingredients, setIngredients] = useState([]);
  const [priceHistoryLogs, setPriceHistoryLogs] = useState([]);

  // Simulation State (Section 4)
  const [simIngredientId, setSimIngredientId] = useState('');
  const [simPrice, setSimPrice] = useState('');
  const [simTargetMargin, setSimTargetMargin] = useState(70);
  const [simulating, setSimulating] = useState(false);
  const [simulationResult, setSimulationResult] = useState(null);
  const [simError, setSimError] = useState(null);

  // Filter States
  const [historySearch, setHistorySearch] = useState('');
  const [recipeSearch, setRecipeSearch] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [summary, ingList, logs] = await Promise.all([
        getPriceImpactSummary(70),
        getIngredients({ limit: 1000 }),
        getAllPriceHistory(50),
      ]);

      setSummaryData(summary);
      setIngredients(ingList);
      setPriceHistoryLogs(logs);

      // Pre-select first ingredient for simulation if available
      if (ingList.length > 0 && !simIngredientId) {
        setSimIngredientId(ingList[0]._id);
        setSimPrice((ingList[0].pricePerUnit * 1.15).toFixed(2)); // Default +15% simulation
      }
    } catch (err) {
      setError(err.message || 'Failed to load price impact data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Update simulated price when ingredient selection changes
  const handleSelectSimIngredient = (ingId) => {
    setSimIngredientId(ingId);
    const selected = ingredients.find((i) => i._id === ingId);
    if (selected) {
      setSimPrice((selected.pricePerUnit * 1.15).toFixed(2));
    }
    setSimulationResult(null);
  };

  // Run Non-Destructive Price Simulation
  const handleRunSimulation = async (e) => {
    e?.preventDefault();
    if (!simIngredientId) return;

    const priceNum = parseFloat(simPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      setSimError('Please enter a valid positive simulated price.');
      return;
    }

    try {
      setSimulating(true);
      setSimError(null);
      const result = await simulatePriceImpact({
        ingredientId: simIngredientId,
        simulatedPrice: priceNum,
        targetMargin: simTargetMargin,
      });
      setSimulationResult(result);
    } catch (err) {
      setSimError(err.message || 'Simulation failed.');
    } finally {
      setSimulating(false);
    }
  };

  // Trigger initial simulation once ingredient is selected
  useEffect(() => {
    if (simIngredientId && simPrice && !simulationResult && !loading) {
      handleRunSimulation();
    }
  }, [simIngredientId, loading]);

  const selectedIngredientDoc = ingredients.find((i) => i._id === simIngredientId);

  // Filtered price history logs
  const filteredHistory = priceHistoryLogs.filter((log) => {
    const q = historySearch.toLowerCase();
    return (
      log.ingredientName.toLowerCase().includes(q) ||
      (log.supplier && log.supplier.toLowerCase().includes(q)) ||
      (log.reason && log.reason.toLowerCase().includes(q))
    );
  });

  // Filtered affected recipes from summary
  const filteredRecipes = (summaryData?.recipesWithLargestCostIncreases || []).filter((r) => {
    const q = recipeSearch.toLowerCase();
    return (
      r.name.toLowerCase().includes(q) ||
      r.category.toLowerCase().includes(q) ||
      (r.affectedByIngredients || []).some((ing) => ing.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-8 pb-12">
      {/* Page Header */}
      <PageHeader
        title="Ingredient Price Impact & Volatility Analysis"
        description="Monitor raw material inflation, simulate wholesale price surges in-memory, evaluate gross margin erosion, and discover recommended menu adjustments."
        badge="Step 6 Analytics Engine"
      >
        <Button variant="secondary" icon={RefreshCw} onClick={loadData} disabled={loading}>
          Refresh Analytics
        </Button>
      </PageHeader>

      {/* Global Error Notice */}
      {error && (
        <div className="flex items-center justify-between p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm">
          <span>{error}</span>
          <button
            onClick={loadData}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw size={12} />
            Retry
          </button>
        </div>
      )}

      {/* ============================================================== */}
      {/* 1. EXECUTIVE KPI SUMMARY CARDS                                 */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          label="Tracked Price Changes"
          value={loading ? '...' : (summaryData?.totalPriceChanges || 0)}
          subtext={`${summaryData?.totalIngredientsWithHistory || 0} pantry items updated`}
          icon={Activity}
          variant="purple"
        />
        <StatCard
          label="Affected Menu Recipes"
          value={loading ? '...' : (summaryData?.totalAffectedRecipes || 0)}
          subtext="Dishes with changed portion costs"
          icon={Layers}
          variant="blue"
        />
        <StatCard
          label="Avg Price Change %"
          value={loading ? '...' : `${summaryData?.avgPriceChangePercent > 0 ? '+' : ''}${summaryData?.avgPriceChangePercent || 0}%`}
          subtext="Net wholesale price drift"
          icon={summaryData?.avgPriceChangePercent >= 0 ? TrendingUp : TrendingDown}
          variant={summaryData?.avgPriceChangePercent > 0 ? 'amber' : 'green'}
        />
        <StatCard
          label="Total Recipe Cost Increase"
          value={loading ? '...' : `₹${summaryData?.totalRecipeCostIncrease?.toFixed(2) || '0.00'}`}
          subtext="Cumulative serving cost delta"
          icon={DollarSign}
          variant="green"
        />
      </div>

      {/* ============================================================== */}
      {/* 2. SMART BUSINESS INSIGHTS (RULE-BASED INTELLIGENCE)           */}
      {/* ============================================================== */}
      {summaryData?.smartInsights && summaryData.smartInsights.length > 0 && (
        <SectionCard
          title="Automated Business Insights"
          subtitle="Real-time financial deductions generated from your MongoDB price history"
          icon={Sparkles}
          badge="Rule-Based Insights"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {summaryData.smartInsights.map((insight, idx) => {
              const borderTheme =
                insight.type === 'ALERT'
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                  : insight.type === 'WARNING'
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                  : insight.type === 'RECOMMENDATION'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-[#8B5CF6]/30 bg-[#8B5CF6]/10 text-purple-300';

              const iconBadge =
                insight.type === 'ALERT' ? (
                  <ShieldAlert size={16} className="text-rose-400 flex-shrink-0 mt-0.5" />
                ) : insight.type === 'WARNING' ? (
                  <AlertTriangle size={16} className="text-amber-400 flex-shrink-0 mt-0.5" />
                ) : insight.type === 'RECOMMENDATION' ? (
                  <CheckCircle2 size={16} className="text-[#22C55E] flex-shrink-0 mt-0.5" />
                ) : (
                  <Info size={16} className="text-[#8B5CF6] flex-shrink-0 mt-0.5" />
                );

              return (
                <div
                  key={idx}
                  className={`p-4 rounded-xl border flex items-start gap-3 transition-all ${borderTheme}`}
                >
                  {iconBadge}
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                      {insight.title}
                    </h4>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {insight.message}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      )}

      {/* ============================================================== */}
      {/* 3. NON-DESTRUCTIVE PRICE CHANGE SIMULATOR (SECTION 4)          */}
      {/* ============================================================== */}
      <SectionCard
        title="Price Change Impact Simulator"
        subtitle="Simulate hypothetical price adjustments on raw materials without modifying database records"
        icon={Sliders}
        badge="Pure In-Memory Sandbox"
      >
        <div className="space-y-6">
          {/* Simulator Controls Strip */}
          <form
            onSubmit={handleRunSimulation}
            className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
              {/* Ingredient Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Select Ingredient to Simulate
                </label>
                <select
                  value={simIngredientId}
                  onChange={(e) => handleSelectSimIngredient(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
                >
                  {ingredients.map((ing) => (
                    <option key={ing._id} value={ing._id}>
                      {ing.name} (Current: ₹{ing.pricePerUnit}/{ing.unit})
                    </option>
                  ))}
                </select>
              </div>

              {/* Current Baseline (Read-Only) */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  Current Database Price
                </label>
                <div className="px-3.5 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-xs font-mono text-slate-300">
                  ₹{selectedIngredientDoc?.pricePerUnit?.toFixed(2) || '0.00'} / {selectedIngredientDoc?.unit || 'unit'}
                </div>
              </div>

              {/* Simulated Price Input */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Hypothetical New Price (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="e.g. 400"
                  value={simPrice}
                  onChange={(e) => setSimPrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>

              {/* Run Button */}
              <div>
                <Button
                  variant="primary"
                  type="submit"
                  disabled={simulating}
                  className="w-full justify-center"
                >
                  <RefreshCw size={13} className={simulating ? 'animate-spin' : ''} />
                  {simulating ? 'Calculating...' : 'Run Simulation'}
                </Button>
              </div>
            </div>

            {/* Target Margin Selector Strip */}
            <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-400 font-medium">Target Gross Margin %:</span>
                <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700">
                  {[50, 60, 65, 70, 75, 80].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setSimTargetMargin(m);
                        if (simulationResult) handleRunSimulation();
                      }}
                      className={`px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                        simTargetMargin === m
                          ? 'bg-[#8B5CF6] text-white shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {m}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <ShieldAlert size={13} className="text-[#22C55E]" />
                <span>Simulation Guarantee: Zero MongoDB mutations performed</span>
              </div>
            </div>
          </form>

          {simError && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
              {simError}
            </div>
          )}

          {/* Simulation Output Cards */}
          {simulationResult && (
            <div className="space-y-5">
              {/* Top Simulation Highlights */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-[#8B5CF6]/15 via-purple-500/10 to-transparent border border-[#8B5CF6]/30 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                    Simulated Price Shift
                  </span>
                  <span className="text-base font-extrabold text-white mt-0.5 block">
                    {simulationResult.ingredient.percentageChange > 0 ? '+' : ''}
                    {simulationResult.ingredient.percentageChange}%
                  </span>
                  <span className="text-[10px] text-slate-400">
                    ₹{simulationResult.ingredient.currentPrice} → ₹{simulationResult.ingredient.simulatedPrice}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                    Dishes Affected
                  </span>
                  <span className="text-base font-extrabold text-[#8B5CF6] mt-0.5 block">
                    {simulationResult.affectedRecipesCount} Recipes
                  </span>
                  <span className="text-[10px] text-slate-400">use this ingredient</span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                    Total Prep Cost Delta
                  </span>
                  <span
                    className={`text-base font-extrabold mt-0.5 block ${
                      simulationResult.totalBatchCostDelta > 0 ? 'text-amber-400' : 'text-[#22C55E]'
                    }`}
                  >
                    {simulationResult.totalBatchCostDelta > 0 ? '+' : ''}₹
                    {simulationResult.totalBatchCostDelta.toFixed(2)}
                  </span>
                  <span className="text-[10px] text-slate-400">across all batches</span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                    Average Margin Drop
                  </span>
                  <span
                    className={`text-base font-extrabold mt-0.5 block ${
                      simulationResult.avgMarginDrop < 0 ? 'text-rose-400' : 'text-[#22C55E]'
                    }`}
                  >
                    {simulationResult.avgMarginDrop}%
                  </span>
                  <span className="text-[10px] text-slate-400">margin erosion</span>
                </div>
              </div>

              {/* Before vs After Impact Table */}
              <div className="overflow-x-auto -mx-6 rounded-b-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/90 text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-6">Recipe / Dish</th>
                      <th className="py-3 px-3">Selling Price</th>
                      <th className="py-3 px-3">Cost / Serving</th>
                      <th className="py-3 px-3">Simulated Cost</th>
                      <th className="py-3 px-3">Cost Delta (Δ)</th>
                      <th className="py-3 px-3">Gross Margin</th>
                      <th className="py-3 px-3">Simulated Margin</th>
                      <th className="py-3 px-4">Rec. Menu Price ({simTargetMargin}%)</th>
                      <th className="py-3 px-6 text-right">Price Adjustment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {simulationResult.affectedRecipes.map((r) => (
                      <tr key={r.recipeId} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 px-6 font-semibold text-white">
                          <div className="flex items-center gap-1.5">
                            <span>{r.recipeName}</span>
                            {r.isLossMaking && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                                LOSS
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 font-normal">
                            {r.category} · {r.servings} Servings
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-mono font-bold text-white">
                          ₹{r.sellingPrice.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-slate-400">
                          ₹{r.previousCostPerServing.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-3 font-mono font-bold text-amber-400">
                          ₹{r.simulatedCostPerServing.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-3 font-mono font-bold text-rose-400">
                          +{r.deltaCostPerServing > 0 ? `₹${r.deltaCostPerServing.toFixed(2)}` : '₹0.00'}
                        </td>
                        <td className="py-3.5 px-3 font-bold text-slate-300">
                          {r.previousGrossMarginPercent}%
                        </td>
                        <td className="py-3.5 px-3 font-bold text-white">
                          <span
                            className={r.simulatedGrossMarginPercent < 60 ? 'text-rose-400' : 'text-[#22C55E]'}
                          >
                            {r.simulatedGrossMarginPercent}%
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-[#22C55E]">
                          ₹{r.recommendedSellingPrice.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-6 text-right font-mono font-bold">
                          <span
                            className={`px-2 py-0.5 rounded ${
                              r.requiredPriceIncrease > 0
                                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {r.requiredPriceIncrease > 0
                              ? `+₹${r.requiredPriceIncrease.toFixed(2)}`
                              : '₹0.00'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </SectionCard>

      {/* ============================================================== */}
      {/* 4. PRICE TREND & VOLATILITY CHARTS (SECTION 5)                 */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Price Volatility Bar Chart */}
        <SectionCard
          title="Monthly Wholesale Price Volatility"
          subtitle="Count of price increases vs reductions recorded per calendar month"
          icon={Calendar}
        >
          {summaryData?.monthlyTrends && summaryData.monthlyTrends.length > 0 ? (
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-end gap-4 text-xs">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                  Price Hikes
                </span>
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                  Price Cuts
                </span>
              </div>

              {/* Pure SVG Bar Chart */}
              <div className="h-56 w-full flex items-end justify-between gap-3 px-4 pt-6 pb-2 bg-slate-900/50 rounded-xl border border-slate-800">
                {summaryData.monthlyTrends.map((trend) => {
                  const maxCount = Math.max(
                    ...summaryData.monthlyTrends.map((t) => t.totalIncreases + t.totalDecreases),
                    1
                  );
                  const hikeHeight = (trend.totalIncreases / maxCount) * 100;
                  const cutHeight = (trend.totalDecreases / maxCount) * 100;

                  return (
                    <div
                      key={trend.monthKey}
                      className="flex-1 flex flex-col items-center justify-end h-full group relative"
                    >
                      {/* Tooltip on Hover */}
                      <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-950 border border-slate-700 p-1.5 rounded-lg text-[10px] font-mono text-white pointer-events-none z-10 whitespace-nowrap shadow-xl">
                        <div>Increases: {trend.totalIncreases}</div>
                        <div>Decreases: {trend.totalDecreases}</div>
                      </div>

                      {/* Stacked Bars */}
                      <div className="w-full max-w-[48px] flex items-end justify-center gap-1 h-36">
                        {trend.totalIncreases > 0 && (
                          <div
                            style={{ height: `${Math.max(12, hikeHeight)}%` }}
                            className="w-1/2 bg-gradient-to-t from-rose-600 to-rose-400 rounded-t-sm shadow-sm"
                          />
                        )}
                        {trend.totalDecreases > 0 && (
                          <div
                            style={{ height: `${Math.max(12, cutHeight)}%` }}
                            className="w-1/2 bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-t-sm shadow-sm"
                          />
                        )}
                      </div>

                      <span className="text-[10px] text-slate-400 font-medium mt-2 truncate w-full text-center">
                        {trend.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-slate-500">
              No historical price trends available yet.
            </div>
          )}
        </SectionCard>

        {/* Highest Volatility Ingredients */}
        <SectionCard
          title="Price Shift Distribution"
          subtitle="Ingredients experiencing the largest percentage price adjustments"
          icon={ArrowUpDown}
        >
          <div className="space-y-3 pt-1">
            {priceHistoryLogs.slice(0, 5).map((log, i) => (
              <div
                key={i}
                className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-white text-xs">{log.ingredientName}</div>
                  <span className="text-[10px] text-slate-400">
                    {new Date(log.effectiveDate).toLocaleDateString()} · {log.reason}
                  </span>
                </div>

                <div className="text-right">
                  <div
                    className={`text-xs font-extrabold ${
                      log.percentageChange > 0 ? 'text-rose-400' : 'text-[#22C55E]'
                    }`}
                  >
                    {log.percentageChange > 0 ? `+${log.percentageChange}%` : `${log.percentageChange}%`}
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    ₹{log.previousPrice} → ₹{log.newPrice}/{log.unit}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* ============================================================== */}
      {/* 5. AFFECTED RECIPES RANKING TABLE (SECTION 2 & 3)              */}
      {/* ============================================================== */}
      <SectionCard
        title="Recipes with Highest Cumulative Cost Increases"
        subtitle="Ranked by total food cost increase per serving resulting from historical ingredient price hikes"
        icon={Layers}
        action={
          <SearchBar
            value={recipeSearch}
            onChange={setRecipeSearch}
            onClear={() => setRecipeSearch('')}
            placeholder="Search affected recipes..."
            className="w-64"
          />
        }
      >
        <div className="overflow-x-auto -mx-6 -my-6">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-6">Recipe / Dish</th>
                <th className="py-3 px-4">Trigger Ingredients</th>
                <th className="py-3 px-4">Base Cost / Serv</th>
                <th className="py-3 px-4">Current Cost / Serv</th>
                <th className="py-3 px-4">Cost Increase (Δ)</th>
                <th className="py-3 px-4">Base Margin</th>
                <th className="py-3 px-4">Current Margin</th>
                <th className="py-3 px-6 text-right">Margin Shift</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredRecipes.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-500">
                    No affected recipes match your search criteria.
                  </td>
                </tr>
              ) : (
                filteredRecipes.map((r) => (
                  <tr key={r.recipeId} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-6 font-semibold text-white">
                      <div>{r.name}</div>
                      <span className="text-[10px] text-slate-400 font-normal">
                        {r.category} · ₹{r.sellingPrice.toFixed(0)} menu price
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {r.affectedByIngredients?.map((ing) => (
                          <span
                            key={ing}
                            className="px-2 py-0.5 rounded text-[10px] bg-slate-800 border border-slate-700 text-slate-300"
                          >
                            {ing}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-400">
                      ₹{r.initialCostPerServing?.toFixed(2) || '0.00'}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-white">
                      ₹{r.currentCostPerServing?.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-rose-400">
                      +{r.costIncrease > 0 ? `₹${r.costIncrease.toFixed(2)}` : '₹0.00'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {r.initialGrossMargin || 0}%
                    </td>
                    <td className="py-3.5 px-4 font-bold text-white">
                      {r.currentGrossMargin}%
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono font-bold text-rose-400">
                      {r.marginDelta || 0}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* ============================================================== */}
      {/* 6. HISTORICAL PRICE CHANGE AUDIT LOG (SECTION 1)               */}
      {/* ============================================================== */}
      <SectionCard
        title="Ingredient Price History Audit Log"
        subtitle="Chronological log of verified wholesale purchase price fluctuations stored in MongoDB"
        icon={Calendar}
        action={
          <SearchBar
            value={historySearch}
            onChange={setHistorySearch}
            onClear={() => setHistorySearch('')}
            placeholder="Search price history..."
            className="w-64"
          />
        }
      >
        <div className="overflow-x-auto -mx-6 -my-6">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-6">Effective Date</th>
                <th className="py-3 px-4">Ingredient</th>
                <th className="py-3 px-4">Previous Price</th>
                <th className="py-3 px-4">New Price</th>
                <th className="py-3 px-4">Difference</th>
                <th className="py-3 px-4">% Change</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-6 text-right">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-500">
                    No price history records match your search filter.
                  </td>
                </tr>
              ) : (
                filteredHistory.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-6 font-mono text-slate-400">
                      {new Date(log.effectiveDate).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {log.ingredientName}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-400">
                      ₹{log.previousPrice?.toFixed(2)}/{log.unit}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-white">
                      ₹{log.newPrice?.toFixed(2)}/{log.unit}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold">
                      <span className={log.priceDifference > 0 ? 'text-rose-400' : 'text-[#22C55E]'}>
                        {log.priceDifference > 0 ? `+₹${log.priceDifference.toFixed(2)}` : `₹${log.priceDifference.toFixed(2)}`}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] ${
                          log.percentageChange > 0
                            ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        }`}
                      >
                        {log.percentageChange > 0 ? `+${log.percentageChange}%` : `${log.percentageChange}%`}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 truncate max-w-xs">
                      {log.supplier || 'Local Market'}
                    </td>
                    <td className="py-3.5 px-6 text-right text-slate-400 truncate max-w-xs">
                      {log.reason || 'Price adjustment'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

