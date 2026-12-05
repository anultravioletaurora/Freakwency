import { environmentManager, QueryClient } from '@tanstack/react-query'
import { ListenBrainzError } from './listenbrainz'

// NitroUI's runtime has no `window`, which TanStack Query reads as "running on a server":
// no retries, no refetch intervals, and cached data never garbage-collected. This is a client.
environmentManager.setIsServer(() => false)

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // ListenBrainz stats are recalculated at most daily; listens change more often.
      staleTime: 60_000,
      retry: (failureCount, error) => {
        // Client errors (bad user name, bad token) won't fix themselves.
        if (error instanceof ListenBrainzError && error.status >= 400 && error.status < 500 && error.status !== 429) {
          return false
        }
        return failureCount < 2
      },
    },
  },
})
