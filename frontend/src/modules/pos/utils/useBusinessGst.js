import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { httpClient } from '@/core/api/httpClient';
import { useAuthStore } from '@/shared/store/authStore';
import { businessGstSettings } from './businessGst';

export function useBusinessGst() {
  const businessId = useAuthStore(state => state.user?.businessId || state.user?.business?.id);
  const query = useQuery({
    queryKey: ['business-gst', businessId],
    enabled: Boolean(businessId),
    queryFn: async () => (await httpClient.get('/business/setup/tax')).data,
    retry: false,
    refetchOnMount: 'always',
  });
  useEffect(() => {
    const reload = () => query.refetch();
    window.addEventListener('business_tax_updated', reload);
    return () => window.removeEventListener('business_tax_updated', reload);
  }, [query.refetch]);
  return { ...businessGstSettings(query.data), gstin: query.data?.gstin || '', loading: query.isFetching, error: query.isError, ready: Boolean(businessId) && query.isSuccess && !query.isFetching, retry: query.refetch };
}
