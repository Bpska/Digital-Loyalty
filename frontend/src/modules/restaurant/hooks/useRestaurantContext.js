import { useEffect, useState } from 'react';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';

/**
 * Real tenant context for restaurant screens: active branch plus the billing terminal
 * and tax state code from GET /business/setup (needed to place orders).
 */
export function useRestaurantContext() {
  const branch = useMockSessionStore((state) => state.getActiveBranch());
  const [setup, setSetup] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    restaurantApi
      .getBusinessSetup()
      .then((res) => !cancelled && setSetup(res?.data ?? res))
      .catch((e) => !cancelled && setError(e?.message || 'Could not load business setup'));
    return () => {
      cancelled = true;
    };
  }, []);

  return {
    branch,
    branchId: branch?.id || null,
    terminalId: setup?.terminal?.id || null,
    placeOfSupply: setup?.taxProfile?.stateCode || null,
    error,
  };
}
