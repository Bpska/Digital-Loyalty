import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { creatorsApi } from '../api/creatorsApi';

export const CREATOR_KEYS = {
  all: ['creators'],
  dashboard: () => [...CREATOR_KEYS.all, 'dashboard'],
};

/**
 * Hook to retrieve creator dashboard metrics and details.
 */
export function useCreatorDashboard() {
  const navigate = useNavigate();
  const token = typeof window !== 'undefined' ? localStorage.getItem('creatorToken') : null;

  const query = useQuery({
    queryKey: CREATOR_KEYS.dashboard(),
    queryFn: async () => {
      const res = await creatorsApi.getDashboard(token);
      return res?.data ?? res;
    },
    enabled: Boolean(token),
    staleTime: 60 * 1000, // 1 min stale time
    retry: 1,
  });

  return {
    ...query,
    token,
    creatorName: (typeof window !== 'undefined' ? localStorage.getItem('creatorName') : null) || 'Partner',
    logout: () => {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('creatorToken');
        localStorage.removeItem('creatorName');
      }
      navigate('/partner-program');
    },
  };
}

/**
 * Hook to submit a withdrawal request.
 */
export function useCreatorWithdrawal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => creatorsApi.requestWithdrawal(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CREATOR_KEYS.dashboard() });
    },
  });
}
