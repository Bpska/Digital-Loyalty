import React, { useState, useEffect } from 'react';
import {
  UtensilsCrossed,
  Plus,
  Search,
  Layers,
  Sparkles,
  Coffee,
  CheckCircle2,
  DollarSign,
  Scale,
  RefreshCw,
  X,
  Trash2
} from 'lucide-react';
import { restaurantApi } from '../api/restaurantApi';

export default function RestaurantRecipesPage() {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states for adding recipe
  const [menuItemName, setMenuItemName] = useState('Classic Cappuccino (8oz)');
  const [sellingPrice, setSellingPrice] = useState('210');
  const [ingredients, setIngredients] = useState([
    { name: 'Specialty Espresso Beans', qty: '18', unit: 'g', costPerUnit: '1.20' },
    { name: 'Fresh Whole Milk', qty: '180', unit: 'ml', costPerUnit: '0.08' },
    { name: 'Branded 8oz Takeaway Cup', qty: '1', unit: 'pcs', costPerUnit: '6.50' }
  ]);

  const loadRecipes = async () => {
    setLoading(true);
    try {
      const res = await restaurantApi.getRecipes();
      if (res && res.length > 0) {
        setRecipes(res);
      } else {
        setRecipes([
          {
            id: 'rec-1',
            name: 'Oat Milk Flat White',
            category: 'Coffee',
            sellingPrice: 240,
            yieldQty: 1,
            cogs: 42.5,
            ingredients: [
              { name: 'Dark Roast Espresso', qty: '18g', cost: 21.6 },
              { name: 'Barista Oat Milk', qty: '190ml', cost: 18.2 },
              { name: 'Paper Cup & Lid', qty: '1 pcs', cost: 2.7 }
            ]
          },
          {
            id: 'rec-2',
            name: 'Truffle Mushroom Melt Panini',
            category: 'Quick Bites',
            sellingPrice: 380,
            yieldQty: 1,
            cogs: 94.0,
            ingredients: [
              { name: 'Sourdough Panini Bread', qty: '1 loaf', cost: 28.0 },
              { name: 'Portobello Mushrooms', qty: '120g', cost: 34.0 },
              { name: 'Truffle Butter Spread', qty: '15g', cost: 18.0 },
              { name: 'Aged Cheddar Slices', qty: '2 slices', cost: 14.0 }
            ]
          },
          {
            id: 'rec-3',
            name: 'Signature Butter Croissant',
            category: 'Bakery',
            sellingPrice: 180,
            yieldQty: 1,
            cogs: 36.0,
            ingredients: [
              { name: 'French Cultured Butter', qty: '45g', cost: 22.0 },
              { name: 'T55 Pastry Flour', qty: '75g', cost: 8.0 },
              { name: 'Organic Milk & Yeast', qty: '30ml', cost: 6.0 }
            ]
          }
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecipes();
  }, []);

  const totalCalculatedCost = ingredients.reduce((sum, ing) => {
    return sum + (parseFloat(ing.qty || '0') * parseFloat(ing.costPerUnit || '0'));
  }, 0);

  const calculatedMargin =
    parseFloat(sellingPrice || '0') > 0
      ? (((parseFloat(sellingPrice) - totalCalculatedCost) / parseFloat(sellingPrice)) * 100).toFixed(1)
      : '0';

  const handleAddIngredient = () => {
    setIngredients([
      ...ingredients,
      { name: 'New Ingredient', qty: '10', unit: 'g', costPerUnit: '0.50' }
    ]);
  };

  const handleRemoveIngredient = (index) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const handleSaveRecipe = () => {
    setRecipes([
      {
        id: `rec-${Date.now()}`,
        name: menuItemName,
        category: 'Coffee',
        sellingPrice: parseFloat(sellingPrice),
        yieldQty: 1,
        cogs: parseFloat(totalCalculatedCost.toFixed(2)),
        ingredients: ingredients.map((ing) => ({
          name: ing.name,
          qty: `${ing.qty} ${ing.unit}`,
          cost: parseFloat((parseFloat(ing.qty) * parseFloat(ing.costPerUnit)).toFixed(2))
        }))
      },
      ...recipes
    ]);
    setShowAddModal(false);
  };

  const filtered = recipes.filter((r) =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-full bg-slate-900 text-slate-100 p-6 space-y-6 font-sans">
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-500/20 text-orange-400 border border-orange-500/30">
              <Scale className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-extrabold text-white">Cafe Recipe & BOM Costing</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
              FIFO Stock Depletion
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Bill of Materials (BOM) linking cafe menu items to raw ingredients with automated FIFO stock deduction.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-md shadow-orange-950/40 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create Menu Recipe</span>
          </button>
        </div>
      </div>

      {/* ── Search & Filter ── */}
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

        <span className="text-xs text-slate-400 font-medium">
          Showing {filtered.length} recipe configurations
        </span>
      </div>

      {/* ── Recipe Cards Grid ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((r) => {
          const margin = (((r.sellingPrice - r.cogs) / r.sellingPrice) * 100).toFixed(1);
          return (
            <div
              key={r.id}
              className="bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-xl space-y-4 transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold text-orange-400 uppercase tracking-wider">
                    {r.category || 'Beverage'}
                  </span>
                  <h3 className="font-bold text-base text-white mt-0.5">{r.name}</h3>
                </div>
                <span className="px-2 py-0.5 rounded-lg text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  {margin}% Margin
                </span>
              </div>

              {/* Price vs Cost */}
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-900 rounded-xl border border-slate-800/80 text-xs">
                <div>
                  <span className="text-slate-400 text-[11px]">Selling Price</span>
                  <p className="font-extrabold text-sm text-white mt-0.5">₹{r.sellingPrice}</p>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px]">Recipe COGS</span>
                  <p className="font-extrabold text-sm text-orange-400 mt-0.5">₹{r.cogs}</p>
                </div>
              </div>

              {/* Ingredients list */}
              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Raw Ingredients (BOM)
                </span>
                <div className="mt-2 space-y-1.5">
                  {r.ingredients.map((ing, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-slate-900/50"
                    >
                      <span className="text-slate-300">{ing.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 font-mono text-[11px]">{ing.qty}</span>
                        <span className="font-semibold text-orange-400">₹{ing.cost}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Modal: Create Recipe ── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-orange-400" />
                <h3 className="font-bold text-base text-white">Create Menu Recipe & BOM</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Menu Item Name</label>
                <input
                  type="text"
                  value={menuItemName}
                  onChange={(e) => setMenuItemName(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Menu Selling Price (₹)</label>
                <input
                  type="number"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white font-bold"
                />
              </div>

              {/* Ingredients list editor */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-slate-300">Raw Ingredients</span>
                  <button
                    onClick={handleAddIngredient}
                    className="text-orange-400 hover:text-orange-300 font-bold flex items-center gap-1 text-[11px]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {ingredients.map((ing, i) => (
                    <div key={i} className="flex items-center gap-2 bg-slate-950 p-2 rounded-xl border border-slate-800">
                      <input
                        type="text"
                        value={ing.name}
                        onChange={(e) => {
                          const updated = [...ingredients];
                          updated[i].name = e.target.value;
                          setIngredients(updated);
                        }}
                        className="flex-1 bg-transparent text-slate-200 text-xs focus:outline-none"
                      />
                      <input
                        type="text"
                        value={ing.qty}
                        onChange={(e) => {
                          const updated = [...ingredients];
                          updated[i].qty = e.target.value;
                          setIngredients(updated);
                        }}
                        className="w-12 text-center bg-slate-900 border border-slate-700 rounded px-1 py-0.5 text-xs text-white"
                      />
                      <span className="text-slate-400 text-[10px] w-6">{ing.unit}</span>
                      <span className="font-bold text-orange-400 text-xs w-14 text-right">
                        ₹{(parseFloat(ing.qty || '0') * parseFloat(ing.costPerUnit || '0')).toFixed(2)}
                      </span>
                      <button
                        onClick={() => handleRemoveIngredient(i)}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Margin Preview */}
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center text-xs">
                <div>
                  <span className="text-slate-400">Total Recipe Cost:</span>
                  <span className="font-bold text-orange-400 ml-1.5">₹{totalCalculatedCost.toFixed(2)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Gross Margin:</span>
                  <span className="font-extrabold text-emerald-400">{calculatedMargin}%</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveRecipe}
                className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 font-bold text-xs text-white"
              >
                Save Recipe
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

