import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Scale, X, Trash2 } from 'lucide-react';
import { restaurantApi } from '../api/restaurantApi';
import EmptyNotice from '../components/EmptyNotice';

const unwrapList = (res) => (Array.isArray(res) ? res : res?.data || []);
const emptyLine = () => ({ variantId: '', quantity: '' });

export default function RestaurantRecipesPage() {
  const [recipes, setRecipes] = useState([]);
  const [catalogue, setCatalogue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form state for adding a recipe
  const [itemId, setItemId] = useState('');
  const [yieldQuantity, setYieldQuantity] = useState('1');
  const [lines, setLines] = useState([emptyLine()]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [recipeRes, itemRes] = await Promise.all([restaurantApi.getRecipes(), restaurantApi.getItems()]);
      setRecipes(unwrapList(recipeRes));
      setCatalogue(unwrapList(itemRes));
    } catch (e) {
      setError(e?.message || 'Could not load recipes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Ingredient variants: every catalogue item's first variant, with the item's base unit.
  const ingredientOptions = catalogue
    .filter((i) => i.variants?.length && i.baseUnit?.id)
    .map((i) => ({ variantId: i.variants[0].id, unitId: i.baseUnit.id, unitCode: i.baseUnit.code, name: i.name }));
  const ingredientByVariant = new Map(ingredientOptions.map((o) => [o.variantId, o]));
  const dishOptions = catalogue.filter((i) => i.kind === 'RECIPE' || i.kind === 'GOODS');

  const handleSaveRecipe = async () => {
    const payloadLines = lines
      .filter((l) => l.variantId && l.quantity)
      .map((l) => ({
        ingredientVariantId: l.variantId,
        unitId: ingredientByVariant.get(l.variantId).unitId,
        quantity: String(l.quantity)
      }));
    if (!itemId || !yieldQuantity || payloadLines.length === 0) {
      setError('Choose a dish, a yield and at least one ingredient with a quantity.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await restaurantApi.createRecipe({ itemId, yieldQuantity: String(yieldQuantity), lines: payloadLines });
      setShowAddModal(false);
      setItemId('');
      setYieldQuantity('1');
      setLines([emptyLine()]);
      await load();
    } catch (e) {
      setError(e?.message || 'Could not save the recipe');
    } finally {
      setSaving(false);
    }
  };

  const filtered = recipes.filter((r) => (r.item?.name || '').toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="owner-page-container min-h-full bg-slate-900 text-slate-100 p-6 space-y-6 font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-500/20 text-orange-400 border border-orange-500/30">
              <Scale className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-extrabold text-white">Recipe & BOM</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">Bill of Materials linking menu items to the raw ingredients they use.</p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-md shadow-orange-950/40 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Create Menu Recipe</span>
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded bg-rose-900 p-3 text-xs text-white">
          {error}
        </p>
      )}

      {/* Search */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search recipes & dishes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
          />
        </div>
        <span className="text-xs text-slate-400 font-medium">Showing {filtered.length} recipes</span>
      </div>

      {/* Recipe Cards Grid */}
      {!loading && recipes.length === 0 && !error ? (
        <EmptyNotice
          title="No recipes yet"
          message={
            dishOptions.length === 0
              ? 'Add menu items and ingredients to your catalogue first, then create a recipe.'
              : 'Create a recipe to link a dish to its ingredients.'
          }
          to={dishOptions.length === 0 ? '/inventory/items/new' : undefined}
          linkLabel="Add menu item"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((r) => (
            <div key={r.id} className="bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-xl space-y-4 transition-all">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold text-orange-400 uppercase tracking-wider">Version {r.version}</span>
                  <h3 className="font-bold text-base text-white mt-0.5">{r.item?.name || 'Unknown item'}</h3>
                </div>
                <span className="text-xs text-slate-400">Yield {Number(r.yieldQuantity)}</span>
              </div>

              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Raw Ingredients (BOM)</span>
                <div className="mt-2 space-y-1.5">
                  {r.lines.map((line) => (
                    <div key={line.id} className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-slate-900/50">
                      <span className="text-slate-300">{ingredientByVariant.get(line.ingredientVariantId)?.name || 'Ingredient'}</span>
                      <span className="text-slate-400 font-mono text-[11px]">
                        {Number(line.quantity)} {ingredientByVariant.get(line.ingredientVariantId)?.unitCode || ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Create Recipe */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-orange-400" />
                <h3 className="font-bold text-base text-white">Create Menu Recipe & BOM</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} className="p-1 rounded-lg text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Menu Item</label>
                <select
                  value={itemId}
                  onChange={(e) => setItemId(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white"
                >
                  <option value="">Select a dish</option>
                  {dishOptions.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Yield (portions)</label>
                <input
                  type="number"
                  min="0"
                  value={yieldQuantity}
                  onChange={(e) => setYieldQuantity(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white font-bold"
                />
              </div>

              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-slate-300">Raw Ingredients</span>
                  <button
                    onClick={() => setLines([...lines, emptyLine()])}
                    className="text-orange-400 hover:text-orange-300 font-bold flex items-center gap-1 text-[11px]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {lines.map((line, i) => (
                    <div key={i} className="flex items-center gap-2 bg-slate-950 p-2 rounded-xl border border-slate-800">
                      <select
                        value={line.variantId}
                        onChange={(e) => setLines(lines.map((l, idx) => (idx === i ? { ...l, variantId: e.target.value } : l)))}
                        className="flex-1 bg-transparent text-slate-200 text-xs focus:outline-none"
                      >
                        <option value="">Select ingredient</option>
                        {ingredientOptions.map((o) => (
                          <option key={o.variantId} value={o.variantId} className="text-slate-900">
                            {o.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="0"
                        value={line.quantity}
                        onChange={(e) => setLines(lines.map((l, idx) => (idx === i ? { ...l, quantity: e.target.value } : l)))}
                        className="w-16 text-center bg-slate-900 border border-slate-700 rounded px-1 py-0.5 text-xs text-white"
                      />
                      <span className="text-slate-400 text-[10px] w-8">{ingredientByVariant.get(line.variantId)?.unitCode || ''}</span>
                      <button
                        onClick={() => setLines(lines.length > 1 ? lines.filter((_, idx) => idx !== i) : [emptyLine()])}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
              <button onClick={() => setShowAddModal(false)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white">
                Cancel
              </button>
              <button
                onClick={handleSaveRecipe}
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 font-bold text-xs text-white"
              >
                {saving ? 'Saving...' : 'Save Recipe'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
