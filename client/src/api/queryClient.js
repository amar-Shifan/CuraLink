import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Don't retry client errors (404, 403...), only flaky network/server errors
      retry: (count, err) => count < 2 && (!err.response || err.response.status >= 500),
    },
  },
});
