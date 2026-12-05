import { infiniteQueryOptions, queryOptions, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useSession } from '../state/auth'
import type { ListenBrainzClient, StatsOptions, StatsRange } from './listenbrainz'

const STATS_STALE_TIME = 60 * 60_000
const LISTENS_PAGE_SIZE = 50

/** Query keys start with the user name, so one user's cache never leaks into another's. */
export const listenBrainzQueries = {
  listens: (client: ListenBrainzClient, userName: string) =>
    infiniteQueryOptions({
      queryKey: [userName, 'listens'],
      queryFn: ({ pageParam }) => client.getListens(userName, { count: LISTENS_PAGE_SIZE, maxTs: pageParam }),
      initialPageParam: undefined as number | undefined,
      // Each page asks for listens older than the last one shown.
      getNextPageParam: (page) => {
        const oldest = page.listens.at(-1)?.listened_at
        return page.listens.length < LISTENS_PAGE_SIZE || oldest === undefined ? undefined : oldest
      },
    }),

  playingNow: (client: ListenBrainzClient, userName: string) =>
    queryOptions({
      queryKey: [userName, 'playing-now'],
      queryFn: async () => (await client.getPlayingNow(userName)) ?? null,
      staleTime: 15_000,
      refetchInterval: 30_000,
    }),

  listenCount: (client: ListenBrainzClient, userName: string) =>
    queryOptions({
      queryKey: [userName, 'listen-count'],
      queryFn: () => client.getListenCount(userName),
    }),

  topArtists: (client: ListenBrainzClient, userName: string, options: StatsOptions = {}) =>
    queryOptions({
      queryKey: [userName, 'stats', 'artists', options],
      queryFn: () => client.getTopArtists(userName, options),
      staleTime: STATS_STALE_TIME,
    }),

  topReleases: (client: ListenBrainzClient, userName: string, options: StatsOptions = {}) =>
    queryOptions({
      queryKey: [userName, 'stats', 'releases', options],
      queryFn: () => client.getTopReleases(userName, options),
      staleTime: STATS_STALE_TIME,
    }),

  topRecordings: (client: ListenBrainzClient, userName: string, options: StatsOptions = {}) =>
    queryOptions({
      queryKey: [userName, 'stats', 'recordings', options],
      queryFn: () => client.getTopRecordings(userName, options),
      staleTime: STATS_STALE_TIME,
    }),

  listeningActivity: (client: ListenBrainzClient, userName: string, range: StatsRange = 'all_time') =>
    queryOptions({
      queryKey: [userName, 'stats', 'listening-activity', range],
      queryFn: () => client.getListeningActivity(userName, { range }),
      staleTime: STATS_STALE_TIME,
    }),
}

// Hooks for the signed-in user. Screens can call these directly.

export function useListens() {
  const { client, userName } = useSession()
  return useInfiniteQuery(listenBrainzQueries.listens(client, userName))
}

export function usePlayingNow() {
  const { client, userName } = useSession()
  return useQuery(listenBrainzQueries.playingNow(client, userName))
}

export function useListenCount() {
  const { client, userName } = useSession()
  return useQuery(listenBrainzQueries.listenCount(client, userName))
}

export function useTopArtists(options?: StatsOptions) {
  const { client, userName } = useSession()
  return useQuery(listenBrainzQueries.topArtists(client, userName, options))
}

export function useTopReleases(options?: StatsOptions) {
  const { client, userName } = useSession()
  return useQuery(listenBrainzQueries.topReleases(client, userName, options))
}

export function useTopRecordings(options?: StatsOptions) {
  const { client, userName } = useSession()
  return useQuery(listenBrainzQueries.topRecordings(client, userName, options))
}

export function useListeningActivity(range?: StatsRange) {
  const { client, userName } = useSession()
  return useQuery(listenBrainzQueries.listeningActivity(client, userName, range))
}
