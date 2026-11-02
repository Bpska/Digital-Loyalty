import { useCallback, useEffect, useState } from 'react';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';

/** Tables, open sessions and kitchen stations for a branch (GET /business/restaurant/setup). */
export function useFloor(branchId) {
  const [floor, setFloor] = useState({ tables: [], sessions: [], stations: [] });
  const [loading, setLoading] = useState(Boolean(branchId));
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    if (!branchId) {
      setFloor({ tables: [], sessions: [], stations: [] });
      setLoading(false);
      return;
    }
    try {
      const res = await restaurantApi.getFloorPlan(branchId);
      const data = res?.data ?? res;
      setFloor({
        tables: data?.tables || [],
        sessions: data?.sessions || [],
        stations: data?.stations || [],
      });
      setError('');
    } catch (e) {
      setError(e?.message || 'Could not load the floor plan');
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...floor, loading, error, reload };
}
