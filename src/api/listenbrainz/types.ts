// Response and request shapes for the ListenBrainz API.
// Reference: https://listenbrainz.readthedocs.io/en/latest/users/api/index.html

/** Time ranges accepted by the statistics and art endpoints. */
export type StatsRange =
  | 'this_week'
  | 'this_month'
  | 'this_year'
  | 'week'
  | 'month'
  | 'quarter'
  | 'year'
  | 'half_yearly'
  | 'all_time'

export interface TokenValidation {
  code: number
  message: string
  valid: boolean
  /** Present only when `valid` is true. */
  user_name?: string
}

export interface MappedArtist {
  artist_mbid: string
  artist_credit_name: string
  join_phrase: string
}

/** MusicBrainz data that ListenBrainz matched to a listen. */
export interface MbidMapping {
  recording_mbid?: string
  recording_name?: string
  release_mbid?: string
  artist_mbids?: string[]
  artists?: MappedArtist[]
  /** Cover Art Archive image id, used to build artwork URLs. */
  caa_id?: number
  caa_release_mbid?: string
}

export interface TrackMetadata {
  artist_name: string
  track_name: string
  release_name?: string
  additional_info?: Record<string, unknown>
  mbid_mapping?: MbidMapping
}

export interface Listen {
  /** UNIX seconds. Absent on playing-now entries. */
  listened_at?: number
  inserted_at?: number
  recording_msid?: string
  user_name: string
  playing_now?: boolean
  track_metadata: TrackMetadata
}

export interface ListensPayload {
  count: number
  user_id: string
  listens: Listen[]
  latest_listen_ts?: number
  oldest_listen_ts?: number
  playing_now?: boolean
}

interface StatsEnvelope {
  user_id: string
  range: StatsRange
  from_ts: number
  to_ts: number
  last_updated: number
  count: number
  offset?: number
}

export interface ArtistStat {
  artist_name: string
  artist_mbid?: string
  listen_count: number
}

export interface ReleaseStat {
  release_name: string
  release_mbid?: string
  artist_name: string
  artist_mbids?: string[]
  listen_count: number
  caa_id?: number
  caa_release_mbid?: string
}

export interface ReleaseGroupStat {
  release_group_name: string
  release_group_mbid?: string
  artist_name: string
  artist_mbids?: string[]
  listen_count: number
  caa_id?: number
  caa_release_mbid?: string
}

export interface RecordingStat {
  track_name: string
  recording_mbid?: string
  release_name?: string
  release_mbid?: string
  artist_name: string
  artist_mbids?: string[]
  listen_count: number
  caa_id?: number
  caa_release_mbid?: string
}

export interface TopArtists extends StatsEnvelope {
  artists: ArtistStat[]
  total_artist_count: number
}

export interface TopReleases extends StatsEnvelope {
  releases: ReleaseStat[]
  total_release_count: number
}

export interface TopReleaseGroups extends StatsEnvelope {
  release_groups: ReleaseGroupStat[]
  total_release_group_count: number
}

export interface TopRecordings extends StatsEnvelope {
  recordings: RecordingStat[]
  total_recording_count: number
}

export interface ListeningActivity {
  user_id: string
  range: StatsRange
  from_ts: number
  to_ts: number
  last_updated: number
  listening_activity: {
    from_ts: number
    to_ts: number
    time_range: string
    listen_count: number
  }[]
}

export type Weekday = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday'

export interface DailyActivity {
  user_id: string
  range: StatsRange
  from_ts: number
  to_ts: number
  last_updated: number
  daily_activity: Record<Weekday, { hour: number; listen_count: number }[]>
}

export interface PageOptions {
  /** Defaults to 25 on the server. Capped at 1000. */
  count?: number
  offset?: number
}

export interface StatsOptions extends PageOptions {
  range?: StatsRange
}

export interface ListensOptions {
  /** Max 1000. */
  count?: number
  /** Listens strictly before this UNIX time. Can't be combined with `minTs`. */
  maxTs?: number
  /** Listens strictly after this UNIX time. Can't be combined with `maxTs`. */
  minTs?: number
}
