import React, { useEffect, useState } from 'react';
import { restaurantApi } from '../api/restaurantApi';

export default function RestaurantRecipesPage() {
  const [recipes, setRecipes] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    restaurantApi.getRecipes()
      .then((result) => setRecipes(Array.isArray(result?.data) ? result.data : Array.isArray(result) ? result : []))
      .catch((requestError) => setError(requestError?.message || 'Could not load recipes'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="min-h-screen bg-slate-900 p-6 text-slate-100">
      <h1 className="text-2xl font-bold">Restaurant recipes</h1>
      {error && <p role="alert" className="mt-4 rounded bg-rose-900 p-3">{error}</p>}
      {loading && <p className="mt-4">Loading recipes…</p>}
      {!loading && recipes.length === 0 && <p className="mt-4 text-slate-400">No recipes configured.</p>}
      <ul className="mt-6 space-y-2">{recipes.map((recipe) => (
        <li key={recipe.id} className="rounded border border-slate-700 p-3">{recipe.item?.name || recipe.name || recipe.id}</li>
      ))}</ul>
      <p className="mt-8 text-amber-200">Recipe editing requires saved catalogue items and ingredient variants.</p>
    </main>
  );
}
