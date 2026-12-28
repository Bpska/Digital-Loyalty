import { useMutation, useQueryClient } from '@tanstack/react-query';

/**
 * Reusable optimistic UI mutation hook built on @tanstack/react-query.
 * Immediately updates cached query state on click, rolls back cleanly on error,
 * and revalidates in the background when settled.
 */
export function useOptimisticMutation({
  queryKey,
  mutationFn,
  updater,
  onSuccess,
  onError,
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey });
      const previousData = queryClient.getQueryData(queryKey);
      if (typeof updater === 'function') {
        queryClient.setQueryData(queryKey, (old) => updater(old, variables));
      }
      return { previousData };
    },
    onError: (error, variables, context) => {
      if (context?.previousData !== undefined) {
        queryClient.setQueryData(queryKey, context.previousData);
      }
      onError?.(error, variables, context);
    },
    onSuccess: (data, variables, context) => {
      onSuccess?.(data, variables, context);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });
}

export default useOptimisticMutation;
