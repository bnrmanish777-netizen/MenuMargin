import { useState, useEffect } from 'react';
import {
  ShoppingBasket,
  Plus,
  Filter,
  RefreshCw,
  AlertTriangle,
  Utensils,
  ShieldCheck,
  Edit2,
  Trash2,
  X,
  Check,
} from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import SearchBar from '../components/SearchBar.jsx';
import Button from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import {
  getIngredients,
  createIngredient,
  updateIngredient,
  deleteIngredient,
} from '../services/api.js';

const CATEGORIES = [
  'All',
  'Grains',
  'Pulses',
  'Vegetables',
  'Dairy',
  'Oils',
  'Condiments',
  'Spices',
  'Produce',
  'Meat',
  'Beverages',
  'Other',
];

const UNITS = ['kg', 'g', 'litre', 'ml', 'piece', 'dozen', 'cup', 'tbsp', 'tsp'];

export default function Ingredients() {
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    category: 'Vegetables',
    unit: 'kg',
    pricePerUnit: '',
    supplier: '',
    priceSource: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const loadIngredients = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getIngredients();
      setIngredients(data);
    } catch (err) {
      setError(err.message || 'Failed to load ingredients.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIngredients();
  }, []);

  const openCreateModal = () => {
    setEditingIngredient(null);
    setFormData({
      name: '',
      category: 'Vegetables',
      unit: 'kg',
      pricePerUnit: '',
      supplier: 'Local Market',
      priceSource: 'Direct Purchase Reference',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (ing) => {
    setEditingIngredient(ing);
    setFormData({
      name: ing.name,
      category: ing.category,
      unit: ing.unit,
      pricePerUnit: ing.pricePerUnit,
      supplier: ing.supplier || '',
      priceSource: ing.priceSource || '',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    const price = parseFloat(formData.pricePerUnit);
    if (isNaN(price) || price < 0) {
      setFormError('Price per unit must be a valid non-negative number.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        name: formData.name.trim(),
        category: formData.category,
        unit: formData.unit,
        pricePerUnit: price,
        supplier: formData.supplier.trim() || 'Local Supplier',
        priceSource: formData.priceSource.trim() || 'Direct Purchase',
      };

      if (editingIngredient) {
        await updateIngredient(editingIngredient._id, payload);
        setSuccessMsg(`Ingredient "${payload.name}" updated successfully!`);
      } else {
        await createIngredient(payload);
        setSuccessMsg(`Ingredient "${payload.name}" created successfully!`);
      }

      setIsModalOpen(false);
      await loadIngredients();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      setFormError(err.message || 'Failed to save ingredient.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (ing) => {
    if (!window.confirm(`Are you sure you want to delete ingredient "${ing.name}"?`)) {
      return;
    }

    try {
      setError(null);
      await deleteIngredient(ing._id);
      setSuccessMsg(`Ingredient "${ing.name}" deleted successfully.`);
      await loadIngredients();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredIngredients = ingredients.filter((ing) => {
    const matchesSearch =
      ing.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ing.supplier && ing.supplier.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory =
      selectedCategory === 'All' || ing.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 pb-10">
      {/* Page Header */}
      <PageHeader
        title="Ingredients"
        description="Catalog raw materials, maintain purchase units, and track supplier costs to establish baseline expenses."
        badge={`${ingredients.length} Items`}
      >
        <Button variant="primary" icon={Plus} onClick={openCreateModal}>
          Add Ingredient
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
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={loadIngredients}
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
          placeholder="Search ingredients by name or supplier..."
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

      {/* Content Table / Empty State */}
      {loading ? (
        <div className="h-96 rounded-2xl bg-[#151D30] border border-slate-800/80 animate-pulse" />
      ) : filteredIngredients.length === 0 ? (
        <EmptyState
          icon={ShoppingBasket}
          title={
            searchQuery || selectedCategory !== 'All'
              ? 'No matching ingredients found'
              : 'No ingredients catalogued yet'
          }
          description={
            searchQuery || selectedCategory !== 'All'
              ? 'Try adjusting your search terms or selecting a different category filter.'
              : 'Add your pantry ingredients with current market purchase rates to enable recipe pricing.'
          }
          actionText={searchQuery ? 'Clear Filters' : 'Add Ingredient'}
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
        <div className="overflow-hidden rounded-2xl bg-[#151D30] border border-slate-800/80 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900/60 border-b border-slate-800/80 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-3.5 px-6">Ingredient Name</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Standard Unit</th>
                  <th className="py-3.5 px-4">Purchase Price</th>
                  <th className="py-3.5 px-6">Verified Source / Supplier</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {filteredIngredients.map((ing) => (
                  <tr
                    key={ing._id}
                    className="hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-6 font-semibold text-white flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center text-[#8B5CF6] flex-shrink-0">
                        <Utensils size={14} />
                      </div>
                      <div>
                        <span>{ing.name}</span>
                        {ing.isDemo && (
                          <span className="ml-2 inline-flex items-center px-1.5 py-0.2 rounded text-[9px] font-medium bg-[#8B5CF6]/10 text-[#8B5CF6] border border-[#8B5CF6]/20">
                            Demo
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700/60">
                        {ing.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-400">{ing.unit}</td>
                    <td className="py-3.5 px-4">
                      <span className="text-base font-bold text-white">
                        ₹{Number(ing.pricePerUnit).toFixed(2)}
                      </span>
                      <span className="text-xs text-slate-400 ml-1">/ {ing.unit}</span>
                    </td>
                    <td className="py-3.5 px-6 text-xs text-slate-400">
                      <div className="flex items-center gap-1.5 text-slate-300">
                        <ShieldCheck size={13} className="text-[#22C55E]" />
                        <span className="truncate max-w-xs">
                          {ing.supplier || ing.priceSource}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditModal(ing)}
                          title="Edit ingredient"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(ing)}
                          title="Delete ingredient"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl bg-[#151D30] border border-slate-800 p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-lg font-bold text-white">
                {editingIngredient ? 'Edit Ingredient' : 'Add New Ingredient'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Ingredient Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Basmati Rice, Cumin Seeds, Milk"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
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
                    Unit of Measurement *
                  </label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Price Per Unit (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="e.g. 48.50"
                  value={formData.pricePerUnit}
                  onChange={(e) => setFormData({ ...formData, pricePerUnit: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Supplier / Mandi
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. APMC Mandi"
                    value={formData.supplier}
                    onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Price Source
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Direct Invoice"
                    value={formData.priceSource}
                    onChange={(e) => setFormData({ ...formData, priceSource: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>
              </div>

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
                    : editingIngredient
                    ? 'Update Ingredient'
                    : 'Create Ingredient'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
