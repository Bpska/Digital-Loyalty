import { useEffect, useState } from 'react';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import { isSoldOutToday } from '../utils/soldOut';

const SELLABLE_KINDS = ['GOODS', 'RECIPE', 'COMBO'];

/** Dine-in price: branch/channel specific price if present, otherwise the item MRP. */
function priceOf(item, branchId) {
  const variant = item.variants?.[0];
  const prices = variant?.prices || [];
  const menu = variant?.attributes?.menu || item.menuDetails || {};
  const match =
    prices.find((p) => p.branchId === branchId && (!p.channel || p.channel === 'DINE_IN')) ||
    prices.find((p) => !p.branchId && (!p.channel || p.channel === 'DINE_IN'));
  const value = menu.discountedPrice ?? menu.sellingPrice ?? match?.price ?? prices[0]?.price ?? item.mrp;
  return value === null || value === undefined || value === '' ? null : Number(value);
}

/** Real menu from GET /business/catalogue/items, mapped for order taking. */
export function useMenuItems(branchId) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    // Refreshed quietly, so a dish marked sold out elsewhere shows up here too.
    const load = () => restaurantApi
      .getItems()
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res) ? res : res?.data || [];
        setItems(
          list
            .filter((item) => SELLABLE_KINDS.includes(item.kind) && item.variants?.length)
            .map((item) => ({
              id: item.id,
              name: item.name,
              category: item.category?.name || 'Uncategorised',
              price: priceOf(item, branchId),
              isVeg: item.isVeg !== false,
              soldOut: isSoldOutToday(item),
              variantId: item.variants[0].id,
              unitId: item.baseUnit?.id || item.baseUnitId || null,
            }))
        );
      })
      .catch((e) => !cancelled && setError(e?.message || 'Could not load menu items'))
      .finally(() => !cancelled && setLoading(false));
    load();
    const timer = setInterval(load, 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [branchId]);

  return { items, loading, error };
}
