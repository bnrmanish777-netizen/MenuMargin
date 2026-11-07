import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import StatCard from '../components/StatCard.jsx';
import { getDashboardStats } from '../services/api.js';
import {
  BookOpen,
  TrendingUp,
  ShoppingBasket,
  DollarSign,
  Plus,
  ArrowRight,
  Sparkles,
  Layers,
  Calculator,
  CheckCircle2,
  PieChart,
  RefreshCw,
  AlertTriangle,
  Utensils,
  Tag,
  ShieldCheck,
} from 'lucide-react';

export default function Dashboard() {
  const navigate = useNavigate();

  const [statsData, setStatsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getDashboardStats();
      setStatsData(data);
    } catch (err) {
      setError(err.message || 'Failed to connect to MenuMargin API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Quick Action Navigation Cards
  const quickActions = [
    {
      title: 'Manage Recipes',
      description:
        'Formulate dishes, assign portion sizes, and calculate cost-per-serving accurately.',
      icon: BookOpen,
      badge: 'Formulations',
      route: '/recipes',
      color: 'purple',
    },
    {
      title: 'Manage Ingredients',
      description:
        'Maintain ingredient purchase prices, track units, and update supplier rates.',
      icon: ShoppingBasket,
      badge: 'Inventory',
      route: '/ingredients',
      color: 'blue',
    },
    {
      title: 'BCG Menu Engineering',
      description:
        'Classify Star, Plowhorse, Puzzle, and Dog dishes based on recorded sales volume.',
      icon: TrendingUp,
      badge: 'BI & Sales',
      route: '/analytics',
      color: 'green',
    },
    {
      title: 'Price Volatility Impact',
      description:
        'Simulate wholesale inflation on raw materials to observe margin erosion in real-time.',
      icon: PieChart,
      badge: 'Simulation',
      route: '/price-impact',
      color: 'amber',
    },
  ];

  // Getting Started Stepper Workflow
  const onboardingSteps = [
    {
      number: '01',
      title: 'Add ingredients.',
      description:
        'Catalog raw pantry and kitchen items with standard units of measurement.',
      icon: ShoppingBasket,
    },
    {
      number: '02',
      title: 'Enter purchase prices.',
      description:
        'Record real supplier purchase rates per unit to establish baseline expenses.',
      icon: DollarSign,
    },
    {
      number: '03',
      title: 'Create recipes.',
      description:
        'Combine ingredients with exact portion grammages to derive serving cost.',
      icon: Layers,
    },
    {
      number: '04',
      title: 'Analyze profit margins.',
      description:
        'Set retail menu prices, view gross margins, and simulate cost sensitivity.',
      icon: Calculator,
    },
  ];

  return (
    <div className="space-y-8 pb-10">
      {/* 1. WELCOME HERO CARD */}
      <div className="relative overflow-hidden rounded-2xl bg-[#151D30] border border-slate-800/80 p-6 sm:p-8 lg:p-10 shadow-lg shadow-black/20">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 rounded-full bg-[#8B5CF6]/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 -mb-12 w-64 h-64 rounded-full bg-[#22C55E]/5 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/30">
            <Sparkles size={13} />
            Restaurant Profitability Engine
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight">
            Welcome to <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-[#8B5CF6]">MenuMargin</span>
          </h2>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
            Manage ingredients, calculate recipe costs and improve restaurant profitability.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3.5">
            <button
              onClick={() => navigate('/recipes')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold shadow-md shadow-[#8B5CF6]/25 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <Plus size={16} />
              Create Your First Recipe
            </button>

            <button
              onClick={() => navigate('/ingredients')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border border-slate-700/80 text-sm font-medium transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <ShoppingBasket size={16} />
              Add Ingredients
            </button>
          </div>
        </div>
      </div>

      {/* ERROR BANNER */}
      {error && (
        <div className="flex items-center justify-between p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm">
          <div className="flex items-center gap-3">
            <AlertTriangle size={18} className="text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={loadData}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw size={13} />
            Retry
          </button>
        </div>
      )}

      {/* 2. STATISTICS SECTION (4 Cards, 1 Row on Desktop) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">
              Operational Metrics
            </h3>
            <p className="text-xs text-slate-400">
              Live indicators computed from your pantry and recipe catalog
            </p>
          </div>

          <div className="flex items-center gap-2">
            {loading ? (
              <span className="text-xs text-slate-500 flex items-center gap-1.5">
                <RefreshCw size={12} className="animate-spin text-[#8B5CF6]" />
                Refreshing...
              </span>
            ) : (
              <button
                onClick={loadData}
                title="Refresh live metrics"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <RefreshCw size={13} />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard
            label="Total Recipes"
            value={loading ? '...' : (statsData?.totalRecipes ?? 0)}
            subtext={
              statsData?.totalRecipes
                ? `${statsData.totalRecipes} active menu items`
                : '0 Active menu recipes'
            }
            icon={BookOpen}
            variant="purple"
          />

          <StatCard
            label="Average Gross Margin"
            value={
              loading
                ? '...'
                : statsData?.avgGrossMargin
                ? `${statsData.avgGrossMargin}%`
                : '0.0%'
            }
            subtext="Target: ≥ 65.0%"
            icon={TrendingUp}
            variant="green"
          />

          <StatCard
            label="Total Ingredients"
            value={loading ? '...' : (statsData?.totalIngredients ?? 0)}
            subtext={
              statsData?.totalIngredients
                ? `${statsData.totalIngredients} items in inventory`
                : '0 Raw materials tracked'
            }
            icon={ShoppingBasket}
            variant="blue"
          />

          <StatCard
            label="Average Cost Per Serving"
            value={
              loading
                ? '...'
                : statsData?.avgCostPerServing
                ? `₹${Number(statsData.avgCostPerServing).toFixed(2)}`
                : '₹0.00'
            }
            subtext="Across active menu"
            icon={DollarSign}
            variant="amber"
          />
        </div>
      </section>

      {/* 3. RECENT RECIPES SECTION */}
      {statsData?.recentRecipes && statsData.recentRecipes.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                Recent Recipes &amp; Cost Analysis
              </h3>
              <p className="text-xs text-slate-400">
                Menu dishes with live cost per serving and profit margins
              </p>
            </div>
            <button
              onClick={() => navigate('/recipes')}
              className="text-xs font-semibold text-[#8B5CF6] hover:text-[#7C3AED] flex items-center gap-1 transition-colors cursor-pointer"
            >
              View all recipes
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {statsData.recentRecipes.map((recipe) => (
              <div
                key={recipe._id}
                onClick={() => navigate('/recipes')}
                className="group relative flex flex-col justify-between p-5 rounded-2xl bg-[#151D30] border border-slate-800/80 hover:border-[#8B5CF6]/40 transition-all duration-200 cursor-pointer shadow-sm hover:-translate-y-0.5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/30">
                      {recipe.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#22C55E]">
                      {recipe.grossMarginPercent}% margin
                    </span>
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-white group-hover:text-[#8B5CF6] transition-colors truncate">
                      {recipe.name}
                    </h4>
                    <p className="mt-1 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {recipe.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/70 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Selling Price:</span>
                    <span className="font-bold text-white">₹{recipe.sellingPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Cost / Serving:</span>
                    <span className="font-semibold text-amber-400">
                      ₹{recipe.costPerServing.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Gross Profit:</span>
                    <span className="font-semibold text-[#22C55E]">
                      ₹{recipe.grossProfit.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. INGREDIENT PRICE OVERVIEW */}
      {statsData?.sampleIngredients && statsData.sampleIngredients.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                Ingredient Price Overview
              </h3>
              <p className="text-xs text-slate-400">
                Verified market prices tracked per unit of measurement
              </p>
            </div>
            <button
              onClick={() => navigate('/ingredients')}
              className="text-xs font-semibold text-[#8B5CF6] hover:text-[#7C3AED] flex items-center gap-1 transition-colors cursor-pointer"
            >
              View all ingredients
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl bg-[#151D30] border border-slate-800/80 shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/60 border-b border-slate-800/80 text-slate-400 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4 sm:px-6">Ingredient</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Unit</th>
                    <th className="py-3 px-4">Price / Unit</th>
                    <th className="py-3 px-4 sm:px-6">Price Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {statsData.sampleIngredients.map((ing) => (
                    <tr
                      key={ing._id}
                      className="hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 sm:px-6 font-medium text-white flex items-center gap-2">
                        <Utensils size={13} className="text-[#8B5CF6]" />
                        {ing.name}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700/60">
                          {ing.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-400">{ing.unit}</td>
                      <td className="py-3 px-4 font-bold text-white">
                        ₹{Number(ing.pricePerUnit).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 sm:px-6 text-slate-400 truncate max-w-xs">
                        {ing.priceSource || 'Verified Market Reference'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* 5. QUICK ACTIONS (3 Cards) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">
              Quick Actions
            </h3>
            <p className="text-xs text-slate-400">
              Direct access to the core modules of MenuMargin
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <div
                key={action.title}
                onClick={() => navigate(action.route)}
                className="group relative flex flex-col justify-between p-6 rounded-2xl bg-[#151D30] border border-slate-800/80 hover:border-[#8B5CF6]/50 shadow-sm transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center text-[#8B5CF6] group-hover:bg-[#8B5CF6] group-hover:text-white transition-all duration-200">
                      <Icon size={20} />
                    </div>
                    <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-800/80 text-slate-300 border border-slate-700/60">
                      {action.badge}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-white group-hover:text-[#8B5CF6] transition-colors flex items-center gap-1.5">
                      {action.title}
                    </h4>
                    <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                      {action.description}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-800/60 flex items-center justify-between text-xs font-semibold text-slate-300 group-hover:text-[#8B5CF6] transition-colors">
                  <span>Open Module</span>
                  <ArrowRight
                    size={15}
                    className="transform transition-transform duration-200 group-hover:translate-x-1"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. GETTING STARTED STEPPER (4 Steps) */}
      <section className="space-y-4">
        <div>
          <h3 className="text-base font-bold text-white tracking-tight">
            Getting Started with Food Costing
          </h3>
          <p className="text-xs text-slate-400">
            Follow these four systematic steps to establish full margin visibility
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {onboardingSteps.map((step, idx) => {
            const StepIcon = step.icon;
            return (
              <div
                key={step.number}
                className="relative flex flex-col justify-between p-6 rounded-2xl bg-[#151D30] border border-slate-800/80 transition-all duration-200"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-2xl font-black text-slate-700 font-mono">
                    {step.number}
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-slate-800/80 flex items-center justify-center text-slate-400">
                    <StepIcon size={16} />
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-white tracking-tight flex items-center gap-1.5">
                    {step.title}
                  </h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {step.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-800/60 flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <CheckCircle2 size={13} className="text-[#8B5CF6]" />
                  <span>Step {idx + 1} of 4</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
