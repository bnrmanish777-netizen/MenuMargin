import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Plus,
  Filter,
  RefreshCw,
  AlertTriangle,
  Layers,
  Trash2,
  Edit2,
  X,
  TrendingUp,
  ArrowRight,
  Check,
  Clock,
  ChevronDown,
  ChevronUp,
  Sparkles,
  UtensilsCrossed,
  Calculator,
  Sliders,
  DollarSign,
  Percent,
  ShieldAlert,
} from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import SearchBar from '../components/SearchBar.jsx';
import Button from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import {
  getRecipes,
  getIngredients,
  createRecipe,
  updateRecipe,
  deleteRecipe,
  createIngredient,
  getRecipeCostAnalysis,
  recalculateRecipe,
  getRecommendedPrice,
} from '../services/api.js';

const CATEGORIES = [
  'All',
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

const INGREDIENT_CATEGORIES = [
  'Vegetables',
  'Dairy',
  'Grains',
  'Pulses',
  'Oils',
  'Condiments',
  'Spices',
  'Produce',
  'Meat',
  'Beverages',
  'Other',
];

const RECIPE_UNITS = ['g', 'kg', 'ml', 'litre', 'piece', 'dozen', 'cup', 'tbsp', 'tsp'];

export default function Recipes() {
  const navigate = useNavigate();

  const [recipes, setRecipes] = useState([]);
  const [availableIngredients, setAvailableIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingIngredients, setLoadingIngredients] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Expanded instructions state for card view
  const [expandedInstructions, setExpandedInstructions] = useState({});

  // Recipe Modal State (Create & Edit)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState(null);
  const [recipeForm, setRecipeForm] = useState({
    name: '',
    description: '',
    category: 'Main Course',
    sellingPrice: '',
    servings: 2,
    prepTime: '',
    cookTime: '',
    servingSuggestion: '',
    instructionsText: '',
    ingredients: [], // INITIALIZED EMPTY as strictly required by Task 2
  });
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState(null);

  // In-Recipe Quick Ingredient Creation Modal State (Task 1)
  const [isQuickIngModalOpen, setIsQuickIngModalOpen] = useState(false);
  const [quickIngTargetIndex, setQuickIngTargetIndex] = useState(null);
  const [quickIngForm, setQuickIngForm] = useState({
    name: '',
    category: 'Vegetables',
    unit: 'kg',
    pricePerUnit: '',
    supplier: 'Local Market',
  });
  const [savingQuickIng, setSavingQuickIng] = useState(false);
  const [quickIngError, setQuickIngError] = useState(null);

  // Filter state for ingredient selector inside modal
  const [ingFilterQuery, setIngFilterQuery] = useState('');
  const [ingFilterCategory, setIngFilterCategory] = useState('All');

  // Target Margin for in-modal preview (Step 5)
  const [modalTargetMargin, setModalTargetMargin] = useState(70);

  // Dedicated Recipe Cost Analysis Modal State (Step 5)
  const [costAnalysisModalOpen, setCostAnalysisModalOpen] = useState(false);
  const [selectedAnalysisRecipe, setSelectedAnalysisRecipe] = useState(null);
  const [analysisData, setAnalysisData] = useState(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [analysisTargetMargin, setAnalysisTargetMargin] = useState(70);
  const [recalculating, setRecalculating] = useState(false);

  // Load all recipes and ALL available ingredients (without pagination truncation)
  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [recData, ingData] = await Promise.all([
        getRecipes({ limit: 100 }),
        getIngredients({ limit: 1000 }),
      ]);
      setRecipes(recData);
      setAvailableIngredients(ingData);
    } catch (err) {
      setError(err.message || 'Failed to load recipes and ingredients.');
    } finally {
      setLoading(false);
    }
  };

  const refreshIngredientsOnly = async () => {
    try {
      setLoadingIngredients(true);
      const ingData = await getIngredients({ limit: 1000 });
      setAvailableIngredients(ingData);
      return ingData;
    } catch (err) {
      console.error('Failed to refresh ingredients:', err);
      return availableIngredients;
    } finally {
      setLoadingIngredients(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Open Cost Analysis Modal (Step 5)
  const openCostAnalysisModal = async (recipe) => {
    setSelectedAnalysisRecipe(recipe);
    setAnalysisTargetMargin(70);
    setCostAnalysisModalOpen(true);
    try {
      setLoadingAnalysis(true);
      const data = await getRecipeCostAnalysis(recipe._id, 70);
      setAnalysisData(data);
    } catch (err) {
      console.error('Failed to load cost analysis:', err);
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const handleAnalysisTargetMarginChange = async (targetMargin) => {
    setAnalysisTargetMargin(targetMargin);
    if (!selectedAnalysisRecipe) return;
    try {
      const data = await getRecipeCostAnalysis(selectedAnalysisRecipe._id, targetMargin);
      setAnalysisData(data);
    } catch (err) {
      console.error('Failed to update target margin analysis:', err);
    }
  };

  const handleTriggerRecalculate = async (recipeId) => {
    try {
      setRecalculating(true);
      const res = await recalculateRecipe(recipeId, analysisTargetMargin);
      setAnalysisData(res);
      await loadData();
      setSuccessMsg(`Recipe financials freshly recalculated using current market ingredient prices!`);
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      console.error('Recalculate failed:', err);
    } finally {
      setRecalculating(false);
    }
  };

  // Open Create Modal - STRICTLY EMPTY INITIALIZATION (TASK 2)
  const openCreateModal = () => {
    setEditingRecipe(null);
    setRecipeForm({
      name: '',
      description: '',
      category: 'Main Course',
      sellingPrice: '',
      servings: 2,
      prepTime: '',
      cookTime: '',
      servingSuggestion: '',
      instructionsText: '',
      ingredients: [], // EMPTY LIST: No Butter, no automatic row, no prefilled quantity!
    });
    setModalError(null);
    setIngFilterQuery('');
    setIngFilterCategory('All');
    setIsModalOpen(true);
  };

  // Open Edit Modal with existing recipe data
  const openEditModal = (recipe) => {
    setEditingRecipe(recipe);
    setRecipeForm({
      name: recipe.name,
      description: recipe.description || '',
      category: recipe.category,
      sellingPrice: recipe.sellingPrice,
      servings: recipe.servings,
      prepTime: recipe.prepTime || '',
      cookTime: recipe.cookTime || '',
      servingSuggestion: recipe.servingSuggestion || '',
      instructionsText: Array.isArray(recipe.instructions) ? recipe.instructions.join('\n') : '',
      ingredients: (recipe.ingredientBreakdown || []).map((item) => ({
        ingredient: item.ingredientId,
        quantity: item.rawQuantity,
        unit: item.recipeUnit || 'g',
      })),
    });
    setModalError(null);
    setIngFilterQuery('');
    setIngFilterCategory('All');
    setIsModalOpen(true);
  };

  // Add a blank ingredient row (Explicit user action required)
  const handleAddIngredientRow = () => {
    setRecipeForm({
      ...recipeForm,
      ingredients: [
        ...recipeForm.ingredients,
        {
          ingredient: '', // UNSELECTED
          quantity: '', // EMPTY
          unit: '', // UNSELECTED until ingredient chosen
        },
      ],
    });
  };

  const handleRemoveIngredientRow = (index) => {
    const updated = recipeForm.ingredients.filter((_, i) => i !== index);
    setRecipeForm({ ...recipeForm, ingredients: updated });
  };

  const handleIngredientChange = (index, field, value) => {
    const updated = [...recipeForm.ingredients];
    updated[index][field] = value;

    // When an ingredient is selected, auto-suggest its default standard unit if unit is currently empty
    if (field === 'ingredient' && value) {
      const selectedDoc = availableIngredients.find((i) => i._id === value);
      if (selectedDoc && !updated[index].unit) {
        // If ingredient is in kg, default recipe unit to 'g' for user convenience; if litre, default to 'ml'
        if (selectedDoc.unit === 'kg') updated[index].unit = 'g';
        else if (selectedDoc.unit === 'litre') updated[index].unit = 'ml';
        else updated[index].unit = selectedDoc.unit;
      }
    }

    setRecipeForm({ ...recipeForm, ingredients: updated });
  };

  // Open Quick Ingredient Creator inside the recipe builder (Task 1)
  const openQuickIngredientModal = (rowIndex = null) => {
    setQuickIngTargetIndex(rowIndex);
    setQuickIngForm({
      name: '',
      category: 'Vegetables',
      unit: 'kg',
      pricePerUnit: '',
      supplier: 'Local Market',
    });
    setQuickIngError(null);
    setIsQuickIngModalOpen(true);
  };

  const handleSaveQuickIngredient = async (e) => {
    e.preventDefault();
    setQuickIngError(null);

    const price = parseFloat(quickIngForm.pricePerUnit);
    if (isNaN(price) || price < 0) {
      setQuickIngError('Price per unit must be a valid non-negative number.');
      return;
    }

    try {
      setSavingQuickIng(true);
      const newIng = await createIngredient({
        name: quickIngForm.name.trim(),
        category: quickIngForm.category,
        unit: quickIngForm.unit,
        pricePerUnit: price,
        supplier: quickIngForm.supplier.trim() || 'Local Market',
      });

      // Refresh available ingredients list
      const updatedList = await refreshIngredientsOnly();

      // If triggered from an ingredient row, auto-select the newly created ingredient in that row!
      if (quickIngTargetIndex !== null && quickIngTargetIndex < recipeForm.ingredients.length) {
        const updatedIngredients = [...recipeForm.ingredients];
        updatedIngredients[quickIngTargetIndex].ingredient = newIng._id;
        updatedIngredients[quickIngTargetIndex].unit =
          newIng.unit === 'kg' ? 'g' : newIng.unit === 'litre' ? 'ml' : newIng.unit;
        setRecipeForm({ ...recipeForm, ingredients: updatedIngredients });
      }

      setIsQuickIngModalOpen(false);
      setSuccessMsg(`Ingredient "${newIng.name}" created and added to selector!`);
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      setQuickIngError(err.message || 'Failed to create ingredient.');
    } finally {
      setSavingQuickIng(false);
    }
  };

  // Live estimated cost preview inside modal (Step 5 Advanced Engine)
  const estimateCost = () => {
    let cost = 0;
    const ingMap = new Map(availableIngredients.map((i) => [i._id, i]));
    const liveWarnings = [];

    for (const item of recipeForm.ingredients) {
      if (!item.ingredient) continue;
      const ing = ingMap.get(item.ingredient);
      if (!ing) continue;
      const q = parseFloat(item.quantity) || 0;

      // Incompatible unit check (count vs mass/volume)
      const isCountIng = ing.unit === 'piece' || ing.unit === 'dozen';
      const isCountRecipe = item.unit === 'piece' || item.unit === 'dozen';
      if (isCountIng !== isCountRecipe && item.unit) {
        liveWarnings.push(`Incompatible units on "${ing.name}": cannot convert "${item.unit}" to "${ing.unit}".`);
        continue;
      }

      let factor = 1;
      if (item.unit === 'g' && ing.unit === 'kg') factor = 0.001;
      else if (item.unit === 'kg' && ing.unit === 'g') factor = 1000;
      else if (item.unit === 'ml' && (ing.unit === 'litre' || ing.unit === 'kg')) factor = 0.001;
      else if (item.unit === 'litre' && (ing.unit === 'ml' || ing.unit === 'g')) factor = 1000;
      else if (item.unit === 'tbsp') factor = 0.015;
      else if (item.unit === 'tsp') factor = 0.005;
      else if (item.unit === 'dozen' && ing.unit === 'piece') factor = 12;
      else if (item.unit === 'piece' && ing.unit === 'dozen') factor = 1 / 12;

      if (!ing.pricePerUnit || ing.pricePerUnit <= 0) {
        liveWarnings.push(`Price unavailable: "${ing.name}" has zero or missing unit price.`);
      }

      cost += q * factor * (ing.pricePerUnit || 0);
    }

    const servings = Math.max(1, parseInt(recipeForm.servings, 10) || 1);
    const costPerServ = cost / servings;
    const sp = parseFloat(recipeForm.sellingPrice) || 0;
    const grossProfit = sp - costPerServ;
    const margin = sp > 0 ? (((sp - costPerServ) / sp) * 100).toFixed(1) : '0.0';
    const foodCostPct = sp > 0 ? ((costPerServ / sp) * 100).toFixed(1) : '0.0';

    // Target margin & Recommended Selling Price calculation (Step 5)
    const tm = modalTargetMargin > 0 && modalTargetMargin < 100 ? modalTargetMargin : 70;
    const recommendedSp = costPerServ > 0 ? (costPerServ / (1 - tm / 100)).toFixed(2) : '0.00';

    if (sp > 0 && sp < costPerServ) {
      liveWarnings.unshift(
        `Loss Warning: Selling price (₹${sp.toFixed(2)}) is below cost per serving (₹${costPerServ.toFixed(2)}). Gross margin is negative (${margin}%)!`
      );
    } else if (sp <= 0 && cost > 0) {
      liveWarnings.unshift('Selling price is not set. Gross margin and food cost percentage cannot be evaluated.');
    }

    return {
      totalCost: cost.toFixed(2),
      costPerServing: costPerServ.toFixed(2),
      grossProfit: grossProfit.toFixed(2),
      margin,
      foodCostPct,
      recommendedSp,
      isLoss: sp > 0 && sp < costPerServ,
      warnings: liveWarnings,
    };
  };

  const preview = estimateCost();

  // Handle Form Submission with Strict Validation (Task 2)
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setModalError(null);

    // Validate Recipe Name
    if (!recipeForm.name.trim() || recipeForm.name.trim().length < 2) {
      setModalError('Recipe name is required and must be at least 2 characters.');
      return;
    }

    // Validate Selling Price
    const price = parseFloat(recipeForm.sellingPrice);
    if (isNaN(price) || price <= 0) {
      setModalError('Selling price must be a valid number greater than zero.');
      return;
    }

    // Validate Servings
    const servings = parseInt(recipeForm.servings, 10);
    if (isNaN(servings) || servings < 1) {
      setModalError('Number of servings must be an integer of at least 1.');
      return;
    }

    // Validate Ingredients Array
    if (!recipeForm.ingredients || recipeForm.ingredients.length === 0) {
      setModalError('Please add at least one ingredient to the recipe.');
      return;
    }

    // Check for unselected ingredients or missing/invalid quantities
    for (let i = 0; i < recipeForm.ingredients.length; i++) {
      const item = recipeForm.ingredients[i];
      if (!item.ingredient) {
        setModalError(`Ingredient row #${i + 1} has no ingredient selected. Please select an ingredient or remove the row.`);
        return;
      }
      const q = parseFloat(item.quantity);
      if (isNaN(q) || q <= 0) {
        setModalError(`Ingredient row #${i + 1} has an invalid quantity. Quantity must be greater than zero.`);
        return;
      }
      if (!item.unit) {
        setModalError(`Ingredient row #${i + 1} has no unit selected. Please choose a unit.`);
        return;
      }
    }

    // Check for duplicate ingredient entries
    const selectedIds = recipeForm.ingredients.map((i) => i.ingredient);
    const uniqueIds = new Set(selectedIds);
    if (uniqueIds.size !== selectedIds.length) {
      const duplicateId = selectedIds.find((id, idx) => selectedIds.indexOf(id) !== idx);
      const dupName = availableIngredients.find((i) => i._id === duplicateId)?.name || 'An ingredient';
      setModalError(`Duplicate ingredient detected: "${dupName}" is added more than once. Please combine the quantities into a single row.`);
      return;
    }

    // Parse step-by-step instructions
    const parsedInstructions = recipeForm.instructionsText
      ? recipeForm.instructionsText
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line.length > 0)
      : [];

    try {
      setSubmitting(true);
      const payload = {
        name: recipeForm.name.trim(),
        description: recipeForm.description.trim(),
        category: recipeForm.category,
        sellingPrice: price,
        servings,
        prepTime: recipeForm.prepTime.trim(),
        cookTime: recipeForm.cookTime.trim(),
        servingSuggestion: recipeForm.servingSuggestion.trim(),
        instructions: parsedInstructions,
        ingredients: recipeForm.ingredients.map((item) => ({
          ingredient: item.ingredient,
          quantity: parseFloat(item.quantity),
          unit: item.unit,
        })),
      };

      if (editingRecipe) {
        await updateRecipe(editingRecipe._id, payload);
        setSuccessMsg(`Recipe "${payload.name}" updated successfully!`);
      } else {
        await createRecipe(payload);
        setSuccessMsg(`Recipe "${payload.name}" created successfully!`);
      }

      // Complete Form Reset
      setRecipeForm({
        name: '',
        description: '',
        category: 'Main Course',
        sellingPrice: '',
        servings: 2,
        prepTime: '',
        cookTime: '',
        servingSuggestion: '',
        instructionsText: '',
        ingredients: [],
      });

      setIsModalOpen(false);
      await loadData();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      setModalError(err.message || 'Failed to save recipe.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (recipe) => {
    if (!window.confirm(`Are you sure you want to delete recipe "${recipe.name}"?`)) {
      return;
    }

    try {
      setError(null);
      await deleteRecipe(recipe._id);
      setSuccessMsg(`Recipe "${recipe.name}" deleted successfully.`);
      await loadData();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleInstructions = (id) => {
    setExpandedInstructions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Filtered ingredients for selector dropdown in builder
  const filteredAvailableIngredients = availableIngredients.filter((ing) => {
    const matchesSearch = ing.name.toLowerCase().includes(ingFilterQuery.toLowerCase());
    const matchesCat = ingFilterCategory === 'All' || ing.category === ingFilterCategory;
    return matchesSearch && matchesCat;
  });

  const filteredRecipes = recipes.filter((r) => {
    const matchesSearch =
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.description && r.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory =
      selectedCategory === 'All' || r.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 pb-10">
      {/* Page Header */}
      <PageHeader
        title="Recipes"
        description="Manage your menu recipes, specify precise ingredient quantities, and calculate real cost per serving."
        badge={`${recipes.length} Recipes`}
      >
        <Button variant="primary" icon={Plus} onClick={openCreateModal}>
          Add Recipe
        </Button>
      </PageHeader>

      {/* Success Notification */}
      {successMsg && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] text-sm font-medium">
          <Check size={16} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Error Notice */}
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

      {/* Filter and Search Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 p-4 rounded-2xl bg-[#151D30] border border-slate-800/80">
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          onClear={() => setSearchQuery('')}
          placeholder="Search recipes by name or description..."
          className="w-full lg:w-96"
        />

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          <span className="text-xs text-slate-400 flex items-center gap-1 mr-1 hidden sm:flex">
            <Filter size={12} />
            Category:
          </span>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all duration-150 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#8B5CF6] text-white shadow-sm shadow-[#8B5CF6]/30'
                  : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-700/50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-80 rounded-2xl bg-[#151D30] border border-slate-800/80 animate-pulse"
            />
          ))}
        </div>
      ) : filteredRecipes.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={
            searchQuery || selectedCategory !== 'All'
              ? 'No matching recipes found'
              : 'No recipes created yet'
          }
          description={
            searchQuery || selectedCategory !== 'All'
              ? 'Try modifying your search keywords or clearing the category filter.'
              : 'Start building your menu by adding your first recipe with portions and selling prices.'
          }
          actionText={searchQuery ? 'Clear Filters' : 'Add Recipe'}
          onAction={() => {
            if (searchQuery) {
              setSearchQuery('');
              setSelectedCategory('All');
            } else {
              openCreateModal();
            }
          }}
        />
      ) : (
        /* Recipe Cards Grid with Rich Culinary Details */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredRecipes.map((recipe) => (
            <div
              key={recipe._id}
              className="flex flex-col justify-between p-6 rounded-2xl bg-[#151D30] border border-slate-800/80 hover:border-[#8B5CF6]/40 transition-all duration-200 shadow-sm"
            >
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-md text-[10px] font-semibold bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/30">
                        {recipe.category}
                      </span>
                      {recipe.servings && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-800 text-slate-300">
                          {recipe.servings} Servings
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl font-bold text-white tracking-tight mt-2">
                      {recipe.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-xs text-slate-400 block">Selling Price</span>
                      <span className="text-2xl font-extrabold text-white">
                        ₹{recipe.sellingPrice.toFixed(2)}
                      </span>
                      <span className="text-[10px] text-slate-500 block">per serving</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(recipe)}
                        title="Edit Recipe"
                        className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(recipe)}
                        title="Delete Recipe"
                        className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Timing & Serving Meta */}
                {(recipe.prepTime || recipe.cookTime || recipe.servingSuggestion) && (
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 pt-1">
                    {recipe.prepTime && (
                      <span className="flex items-center gap-1 bg-slate-800/40 px-2 py-1 rounded-md">
                        <Clock size={12} className="text-[#8B5CF6]" />
                        Prep: <strong className="text-slate-300">{recipe.prepTime}</strong>
                      </span>
                    )}
                    {recipe.cookTime && (
                      <span className="flex items-center gap-1 bg-slate-800/40 px-2 py-1 rounded-md">
                        <Clock size={12} className="text-[#22C55E]" />
                        Cook: <strong className="text-slate-300">{recipe.cookTime}</strong>
                      </span>
                    )}
                    {recipe.servingSuggestion && (
                      <span className="flex items-center gap-1 bg-slate-800/40 px-2 py-1 rounded-md truncate max-w-xs">
                        <UtensilsCrossed size={12} className="text-amber-400 flex-shrink-0" />
                        <span className="truncate">{recipe.servingSuggestion}</span>
                      </span>
                    )}
                  </div>
                )}

                {/* Description */}
                <p className="text-xs text-slate-300 leading-relaxed">
                  {recipe.description}
                </p>

                {/* Key Metrics Strip (Step 5 Advanced Calculations) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 text-center">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                      Cost / Serving
                    </span>
                    <span className="text-sm font-bold text-amber-400">
                      ₹{recipe.costPerServing.toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                      Food Cost %
                    </span>
                    <span className="text-sm font-bold text-slate-200">
                      {recipe.foodCostPercent !== undefined
                        ? `${recipe.foodCostPercent}%`
                        : `${((recipe.costPerServing / recipe.sellingPrice) * 100).toFixed(1)}%`}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                      Gross Profit
                    </span>
                    <span className="text-sm font-bold text-[#22C55E]">
                      ₹{recipe.grossProfit.toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                      Gross Margin
                    </span>
                    <span className="text-sm font-bold text-[#22C55E]">
                      {recipe.grossMarginPercent}%
                    </span>
                  </div>
                </div>

                {/* Ingredient Breakdown List */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers size={13} className="text-[#8B5CF6]" />
                    Formula Breakdown ({recipe.ingredientBreakdown?.length || 0} Ingredients for {recipe.servings} Servings)
                  </span>
                  <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                    {recipe.ingredientBreakdown?.map((item) => (
                      <div
                        key={item.name}
                        className="flex items-center justify-between py-1 px-2.5 rounded-lg bg-slate-800/40 text-xs text-slate-300"
                      >
                        <span className="font-medium truncate mr-2">
                          {item.name}
                        </span>
                        <div className="flex items-center gap-3 flex-shrink-0 text-slate-400 font-mono text-[11px]">
                          <span>
                            {item.rawQuantity} {item.recipeUnit}
                          </span>
                          <span className="font-bold text-slate-200">
                            ₹{item.cost.toFixed(2)}
                          </span>
                          <span className="text-[10px] text-[#8B5CF6]">
                            ({item.costPercentage}%)
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Collapsible Cooking Instructions */}
                {Array.isArray(recipe.instructions) && recipe.instructions.length > 0 && (
                  <div className="pt-2 border-t border-slate-800/60">
                    <button
                      onClick={() => toggleInstructions(recipe._id)}
                      className="w-full flex items-center justify-between text-xs text-slate-400 hover:text-slate-200 py-1 transition-colors"
                    >
                      <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                        <Sparkles size={13} className="text-[#8B5CF6]" />
                        Preparation Instructions ({recipe.instructions.length} Steps)
                      </span>
                      {expandedInstructions[recipe._id] ? (
                        <ChevronUp size={14} />
                      ) : (
                        <ChevronDown size={14} />
                      )}
                    </button>

                    {expandedInstructions[recipe._id] && (
                      <ol className="mt-2 space-y-1 text-xs text-slate-300 list-decimal list-inside pl-1 bg-slate-900/40 p-3 rounded-xl border border-slate-800/70">
                        {recipe.instructions.map((step, idx) => (
                          <li key={idx} className="leading-relaxed">
                            {step}
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}
              </div>

              {/* Card Footer: Cost Analysis & Sensitivity Analysis */}
              <div className="mt-5 pt-3 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-400">
                  Total Batch Cost: <strong className="text-white">₹{recipe.totalCost.toFixed(2)}</strong>
                </span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => openCostAnalysisModal(recipe)}
                    className="inline-flex items-center gap-1 font-semibold text-[#22C55E] hover:text-emerald-400 transition-colors cursor-pointer"
                    title="Open Detailed Cost Analysis & Target Margin Price Calculator"
                  >
                    <Calculator size={13} />
                    Cost Engine
                  </button>
                  <button
                    onClick={() => navigate(`/analytics?recipeId=${recipe._id}`)}
                    className="inline-flex items-center gap-1 font-semibold text-[#8B5CF6] hover:text-[#7C3AED] transition-colors cursor-pointer"
                  >
                    <TrendingUp size={13} />
                    Sensitivity
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE / EDIT RECIPE MODAL (TASKS 1 & 2) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#151D30] border border-slate-800 p-6 sm:p-8 shadow-2xl space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {editingRecipe ? 'Edit Recipe' : 'Add New Recipe'}
                </h3>
                <p className="text-xs text-slate-400">
                  Combine ingredients with portion sizes to calculate food cost per serving
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </div>

            {modalError && (
              <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle size={15} className="flex-shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Recipe / Dish Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Paneer Butter Masala, Vegetable Biryani"
                  value={recipeForm.name}
                  onChange={(e) => setRecipeForm({ ...recipeForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Category *
                  </label>
                  <select
                    value={recipeForm.category}
                    onChange={(e) => setRecipeForm({ ...recipeForm, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Selling Price (₹ per serving) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    required
                    placeholder="e.g. 220"
                    value={recipeForm.sellingPrice}
                    onChange={(e) =>
                      setRecipeForm({ ...recipeForm, sellingPrice: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Portion Servings *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={recipeForm.servings}
                    onChange={(e) => setRecipeForm({ ...recipeForm, servings: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>
              </div>

              {/* Prep Time, Cook Time, Serving Suggestion */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Prep Time
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 15 minutes"
                    value={recipeForm.prepTime}
                    onChange={(e) => setRecipeForm({ ...recipeForm, prepTime: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Cook Time
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 20 minutes"
                    value={recipeForm.cookTime}
                    onChange={(e) => setRecipeForm({ ...recipeForm, cookTime: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Serving Suggestion
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Serve with naan or roti"
                    value={recipeForm.servingSuggestion}
                    onChange={(e) =>
                      setRecipeForm({ ...recipeForm, servingSuggestion: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Description
                </label>
                <textarea
                  rows="2"
                  placeholder="Detailed culinary overview and flavor profile..."
                  value={recipeForm.description}
                  onChange={(e) =>
                    setRecipeForm({ ...recipeForm, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>

              {/* Step-by-Step Cooking Instructions */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Cooking Instructions (Enter one step per line)
                </label>
                <textarea
                  rows="3"
                  placeholder="1. Wash and chop vegetables.&#10;2. Heat oil in a pan.&#10;3. Add onions and saute until golden."
                  value={recipeForm.instructionsText}
                  onChange={(e) =>
                    setRecipeForm({ ...recipeForm, instructionsText: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-[#8B5CF6] font-mono leading-relaxed"
                />
              </div>

              {/* ============================================================== */}
              {/* FORMULA INGREDIENTS SECTION (TASKS 1 & 2)                       */}
              {/* ============================================================== */}
              <div className="space-y-3 pt-3 border-t border-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      Formula Ingredients ({recipeForm.ingredients.length})
                    </span>
                    <p className="text-[11px] text-slate-400">
                      {availableIngredients.length} ingredients catalogued in database
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openQuickIngredientModal(recipeForm.ingredients.length)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#8B5CF6] bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/30 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Plus size={13} />
                      Create New Ingredient
                    </button>

                    <button
                      type="button"
                      onClick={handleAddIngredientRow}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#8B5CF6] hover:bg-[#7C3AED] flex items-center gap-1 transition-all shadow-sm cursor-pointer"
                    >
                      <Plus size={13} />
                      Add Ingredient
                    </button>
                  </div>
                </div>

                {/* Empty State when no ingredients added yet (Task 2) */}
                {recipeForm.ingredients.length === 0 ? (
                  <div className="p-8 text-center rounded-xl bg-slate-900/40 border border-dashed border-slate-800 space-y-2">
                    <Layers size={24} className="mx-auto text-slate-600" />
                    <p className="text-xs font-medium text-slate-400">
                      No ingredients added to this recipe yet.
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Click <strong className="text-[#8B5CF6]">&quot;+ Add Ingredient&quot;</strong> above to specify raw materials and grammages.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                    {recipeForm.ingredients.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800"
                      >
                        <span className="text-[11px] font-mono text-slate-500 w-5 text-center flex-shrink-0">
                          #{idx + 1}
                        </span>

                        {/* Dynamic Ingredient Dropdown */}
                        <select
                          required
                          value={item.ingredient}
                          onChange={(e) => handleIngredientChange(idx, 'ingredient', e.target.value)}
                          className={`flex-1 px-3 py-1.5 rounded-lg bg-slate-800 border text-xs text-white focus:outline-none focus:border-[#8B5CF6] ${
                            !item.ingredient ? 'border-amber-500/50 text-slate-400' : 'border-slate-700'
                          }`}
                        >
                          <option value="">-- Select Ingredient --</option>
                          {availableIngredients.map((ing) => (
                            <option key={ing._id} value={ing._id}>
                              {ing.name} ({ing.category}) — ₹{ing.pricePerUnit}/{ing.unit}
                            </option>
                          ))}
                        </select>

                        {/* Quantity Input (Empty initially, no default 100) */}
                        <input
                          type="number"
                          step="0.001"
                          min="0.001"
                          required
                          placeholder="Quantity"
                          value={item.quantity}
                          onChange={(e) => handleIngredientChange(idx, 'quantity', e.target.value)}
                          className="w-24 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-[#8B5CF6]"
                        />

                        {/* Recipe Unit Selector */}
                        <select
                          required
                          value={item.unit}
                          onChange={(e) => handleIngredientChange(idx, 'unit', e.target.value)}
                          className={`w-20 px-2 py-1.5 rounded-lg bg-slate-800 border text-xs text-white focus:outline-none focus:border-[#8B5CF6] ${
                            !item.unit ? 'border-amber-500/50 text-slate-400' : 'border-slate-700'
                          }`}
                        >
                          <option value="">Unit</option>
                          {RECIPE_UNITS.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>

                        {/* Remove Row Button */}
                        <button
                          type="button"
                          onClick={() => handleRemoveIngredientRow(idx)}
                          title="Remove ingredient"
                          className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Live Warnings Display (Step 5) */}
              {preview.warnings && preview.warnings.length > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <ShieldAlert size={14} className={preview.isLoss ? 'text-rose-400' : 'text-amber-400'} />
                    <span>Calculation Engine Alerts:</span>
                  </div>
                  <ul className="list-disc list-inside space-y-0.5 text-[11px] text-amber-200/90 pl-1">
                    {preview.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Live Cost & Margin Engine Preview (Step 5) */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-[#8B5CF6]/30 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block font-medium">
                      Total Prep Cost
                    </span>
                    <span className="text-sm font-bold text-white">₹{preview.totalCost}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block font-medium">
                      Cost / Serving
                    </span>
                    <span className="text-sm font-bold text-amber-400">
                      ₹{preview.costPerServing}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block font-medium">
                      Selling Price
                    </span>
                    <span className="text-sm font-bold text-white">
                      ₹{recipeForm.sellingPrice ? parseFloat(recipeForm.sellingPrice).toFixed(2) : '0.00'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block font-medium">
                      Gross Profit
                    </span>
                    <span
                      className={`text-sm font-bold ${
                        parseFloat(preview.grossProfit) >= 0 ? 'text-[#22C55E]' : 'text-rose-400'
                      }`}
                    >
                      ₹{preview.grossProfit}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block font-medium">
                      Gross Margin
                    </span>
                    <span
                      className={`text-sm font-bold ${
                        parseFloat(preview.margin) >= 0 ? 'text-[#22C55E]' : 'text-rose-400'
                      }`}
                    >
                      {preview.margin}%
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block font-medium">
                      Food Cost %
                    </span>
                    <span className="text-sm font-bold text-slate-300">
                      {preview.foodCostPct}%
                    </span>
                  </div>
                </div>

                {/* Target Margin & Recommended Price Preview Strip */}
                <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400 font-medium">Target Margin:</span>
                    <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700">
                      {[60, 65, 70, 75].map((tm) => (
                        <button
                          key={tm}
                          type="button"
                          onClick={() => setModalTargetMargin(tm)}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all cursor-pointer ${
                            modalTargetMargin === tm
                              ? 'bg-[#8B5CF6] text-white shadow-sm'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {tm}%
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 text-[11px]">
                      Recommended Menu Price ({modalTargetMargin}%):
                    </span>
                    <strong className="text-sm font-bold text-[#22C55E]">
                      ₹{preview.recommendedSp}
                    </strong>
                    {parseFloat(preview.recommendedSp) > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setRecipeForm({ ...recipeForm, sellingPrice: preview.recommendedSp })
                        }
                        className="px-2 py-0.5 rounded bg-[#22C55E]/15 hover:bg-[#22C55E]/25 text-[#22C55E] text-[10px] font-semibold border border-[#22C55E]/30 cursor-pointer"
                        title="Apply recommended selling price to form"
                      >
                        Apply Price
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <Button
                  variant="secondary"
                  onClick={() => setIsModalOpen(false)}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button variant="primary" type="submit" disabled={submitting}>
                  {submitting
                    ? 'Saving...'
                    : editingRecipe
                    ? 'Update Recipe'
                    : 'Create Recipe'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK INGREDIENT CREATION MODAL (TASK 1) */}
      {isQuickIngModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-2xl bg-[#151D30] border border-[#8B5CF6]/40 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h4 className="text-base font-bold text-white">Create New Ingredient</h4>
                <p className="text-xs text-slate-400">
                  Adds to database and auto-selects in recipe builder
                </p>
              </div>
              <button
                onClick={() => setIsQuickIngModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X size={16} />
              </button>
            </div>

            {quickIngError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
                {quickIngError}
              </div>
            )}

            <form onSubmit={handleSaveQuickIngredient} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Ingredient Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cardamom, Olive Oil, Paneer"
                  value={quickIngForm.name}
                  onChange={(e) => setQuickIngForm({ ...quickIngForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Category *
                  </label>
                  <select
                    value={quickIngForm.category}
                    onChange={(e) =>
                      setQuickIngForm({ ...quickIngForm, category: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    {INGREDIENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Standard Unit *
                  </label>
                  <select
                    value={quickIngForm.unit}
                    onChange={(e) => setQuickIngForm({ ...quickIngForm, unit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    {['kg', 'g', 'litre', 'ml', 'piece', 'dozen'].map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Price Per Unit (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="e.g. 150.00"
                  value={quickIngForm.pricePerUnit}
                  onChange={(e) =>
                    setQuickIngForm({ ...quickIngForm, pricePerUnit: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Supplier / Market Source
                </label>
                <input
                  type="text"
                  placeholder="e.g. APMC Mandi, Local Dairy"
                  value={quickIngForm.supplier}
                  onChange={(e) => setQuickIngForm({ ...quickIngForm, supplier: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsQuickIngModalOpen(false)}
                  disabled={savingQuickIng}
                >
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" disabled={savingQuickIng}>
                  {savingQuickIng ? 'Saving...' : 'Save & Select'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* ADVANCED RECIPE COST ANALYSIS & MARGIN ENGINE MODAL (STEP 5)   */}
      {/* ============================================================== */}
      {costAnalysisModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#151D30] border border-slate-800 p-6 sm:p-8 shadow-2xl space-y-6">
            {/* Modal Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/30 uppercase tracking-wider">
                    {selectedAnalysisRecipe?.category || 'Recipe'}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-800 text-slate-300">
                    {selectedAnalysisRecipe?.servings || 1} Portion Servings
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    Step 5 Cost Engine
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-white tracking-tight mt-1">
                  {selectedAnalysisRecipe?.name} – Cost Analysis
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Normalized ingredient costs, margin economics, and target price recommendations
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleTriggerRecalculate(selectedAnalysisRecipe?._id)}
                  disabled={recalculating}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center gap-1.5 transition-all shadow-sm cursor-pointer disabled:opacity-50"
                  title="Re-fetch latest MongoDB ingredient prices and recalculate financials"
                >
                  <RefreshCw size={13} className={recalculating ? 'animate-spin text-[#8B5CF6]' : ''} />
                  {recalculating ? 'Recalculating...' : 'Recalculate Live'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCostAnalysisModalOpen(false);
                    setAnalysisData(null);
                  }}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {loadingAnalysis ? (
              <div className="py-16 text-center space-y-3">
                <RefreshCw size={28} className="mx-auto text-[#8B5CF6] animate-spin" />
                <p className="text-xs text-slate-400">Loading comprehensive cost analysis...</p>
              </div>
            ) : !analysisData ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                No analysis data available.
              </div>
            ) : (
              <div className="space-y-6">
                {/* Warnings Banner */}
                {analysisData.warnings && analysisData.warnings.length > 0 && (
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs space-y-1.5">
                    <div className="flex items-center gap-2 font-bold text-amber-300">
                      <ShieldAlert size={15} />
                      <span>Calculation Engine Alerts</span>
                    </div>
                    <ul className="list-disc list-inside space-y-1 text-[11px] text-amber-200/90 pl-1">
                      {analysisData.warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Key Financial Metrics Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                      Batch Cost
                    </span>
                    <span className="text-base font-extrabold text-white mt-0.5 block">
                      ₹{analysisData.totalCost?.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-slate-500">all ingredients</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                      Cost / Serving
                    </span>
                    <span className="text-base font-extrabold text-amber-400 mt-0.5 block">
                      ₹{analysisData.costPerServing?.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-slate-500">{analysisData.servings} portion(s)</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                      Selling Price
                    </span>
                    <span className="text-base font-extrabold text-white mt-0.5 block">
                      ₹{analysisData.sellingPrice?.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-slate-500">menu price</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                      Gross Profit
                    </span>
                    <span
                      className={`text-base font-extrabold mt-0.5 block ${
                        analysisData.grossProfit >= 0 ? 'text-[#22C55E]' : 'text-rose-400'
                      }`}
                    >
                      ₹{analysisData.grossProfit?.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-slate-500">per serving</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                      Gross Margin
                    </span>
                    <span
                      className={`text-base font-extrabold mt-0.5 block ${
                        analysisData.grossMarginPercent >= 0 ? 'text-[#22C55E]' : 'text-rose-400'
                      }`}
                    >
                      {analysisData.grossMarginPercent}%
                    </span>
                    <span className="text-[10px] text-slate-500">target: 65%–75%</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                      Food Cost %
                    </span>
                    <span className="text-base font-extrabold text-slate-300 mt-0.5 block">
                      {analysisData.foodCostPercent !== undefined
                        ? `${analysisData.foodCostPercent}%`
                        : `${((analysisData.costPerServing / analysisData.sellingPrice) * 100).toFixed(1)}%`}
                    </span>
                    <span className="text-[10px] text-slate-500">target: 25%–35%</span>
                  </div>
                </div>

                {/* Target Gross Margin & Selling Price Recommendation Engine */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-[#8B5CF6]/15 via-slate-900/80 to-slate-900/80 border border-[#8B5CF6]/30 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Sliders size={14} className="text-[#8B5CF6]" />
                        <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                          Selling Price Recommendation Engine
                        </h4>
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Formula: <code className="text-amber-300">Recommended Price = Cost / (1 − Target Margin / 100)</code>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-300 font-semibold">Target Margin:</span>
                      <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700">
                        {[50, 60, 65, 70, 75, 80].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => handleAnalysisTargetMarginChange(m)}
                            className={`px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                              analysisTargetMargin === m
                                ? 'bg-[#8B5CF6] text-white shadow-sm'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {m}%
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-900/90 border border-slate-800 text-center">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                        Target Margin
                      </span>
                      <span className="text-base font-extrabold text-[#8B5CF6]">
                        {analysisTargetMargin}%
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                        Recommended Menu Price
                      </span>
                      <span className="text-xl font-extrabold text-[#22C55E]">
                        ₹{analysisData.recommendedPrice?.recommendedSellingPrice?.toFixed(2) || '0.00'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                        Resulting Profit / Serving
                      </span>
                      <span className="text-base font-extrabold text-white">
                        ₹{analysisData.recommendedPrice?.resultingProfit?.toFixed(2) || '0.00'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-medium">
                        Price Adjustment Needed
                      </span>
                      {(() => {
                        const recPrice = analysisData.recommendedPrice?.recommendedSellingPrice || 0;
                        const diff = recPrice - (analysisData.sellingPrice || 0);
                        return (
                          <span
                            className={`text-base font-extrabold ${
                              diff > 0 ? 'text-amber-400' : diff < 0 ? 'text-blue-400' : 'text-slate-400'
                            }`}
                          >
                            {diff > 0 ? `+₹${diff.toFixed(2)}` : `₹${diff.toFixed(2)}`}
                          </span>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                {/* Normalized Ingredient Cost Breakdown Table */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Layers size={13} className="text-[#8B5CF6]" />
                      Normalized Ingredient Cost Breakdown
                    </h4>
                    <span className="text-[11px] text-slate-400">
                      Sorted by financial cost share descending
                    </span>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900/90 text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-800">
                        <tr>
                          <th className="py-2.5 px-4">Ingredient</th>
                          <th className="py-2.5 px-3">Category</th>
                          <th className="py-2.5 px-3">Recipe Formulation</th>
                          <th className="py-2.5 px-3">Normalized Base</th>
                          <th className="py-2.5 px-3">Market Price</th>
                          <th className="py-2.5 px-3">Line Cost</th>
                          <th className="py-2.5 px-4 text-right">% of Recipe</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 text-slate-300">
                        {analysisData.ingredientBreakdown?.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-800/40 transition-colors">
                            <td className="py-2.5 px-4 font-semibold text-white">
                              <div>{item.name}</div>
                              {item.warning && (
                                <span className="text-[10px] text-amber-400 block">{item.warning}</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-slate-400">{item.category}</td>
                            <td className="py-2.5 px-3 font-mono">
                              {item.rawQuantity} {item.recipeUnit}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-slate-400">
                              {item.convertedQuantity} {item.baseUnit}
                            </td>
                            <td className="py-2.5 px-3 font-mono">
                              ₹{item.pricePerUnit?.toFixed(2)}/{item.baseUnit}
                            </td>
                            <td className="py-2.5 px-3 font-mono font-bold text-white">
                              ₹{item.cost?.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-4 text-right font-bold text-[#8B5CF6]">
                              {item.costPercentage}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="flex items-center justify-between pt-4 border-t border-slate-800 text-xs">
                  <span className="text-slate-400">
                    Engine: <strong className="text-white">recipeCalculationService.js</strong> · Precision: 2 decimals
                  </span>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setCostAnalysisModalOpen(false);
                      setAnalysisData(null);
                    }}
                  >
                    Close
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
