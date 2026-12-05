import type {
  DailyActivity,
  ListeningActivity,
  ListensOptions,
  ListensPayload,
  Listen,
  StatsOptions,
  TokenValidation,
  TopArtists,
  TopRecordings,
  TopReleaseGroups,
  TopReleases,
} from './types'

const DEFAULT_BASE_URL = 'https://api.listenbrainz.org'

export interface ListenBrainzClientOptions {
  /** The user's token from https://listenbrainz.org/settings/. */
  token?: string
  /** ListenBrainz asks for `AppName/version ( contact-url )`. */
  userAgent: string
  baseUrl?: string
  /** How many times to retry a request rejected with 429. */
  maxRetries?: number
}

export class ListenBrainzError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly path: string,
  ) {
    super(`ListenBrainz ${status} on ${path}: ${message}`)
    this.name = 'ListenBrainzError'
  }
}

type Query = Record<string, string | number | boolean | undefined>

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * A small, dependency-free ListenBrainz client.
 *
 * Requests go out one at a time. The client reads the X-RateLimit-* headers, waits
 * when the window runs out, and retries 429 responses after the reset time.
 */
export class ListenBrainzClient {
  private token?: string
  private readonly userAgent: string
  private readonly baseUrl: string
  private readonly maxRetries: number
  private queue: Promise<unknown> = Promise.resolve()
  private rateLimitedUntil = 0

  constructor(options: ListenBrainzClientOptions) {
    this.token = options.token
    this.userAgent = options.userAgent
    this.baseUrl = options.baseUrl ?? DEFAULT_BASE_URL
    this.maxRetries = options.maxRetries ?? 2
  }

  setToken(token: string | undefined) {
    this.token = token
  }

  // MARK: Auth

  /** Checks a token without storing it. Returns the user name when the token is valid. */
  async validateToken(token: string): Promise<TokenValidation> {
    return (await this.get<TokenValidation>('/1/validate-token', {}, token))!
  }

  // MARK: Listens

  async getListens(userName: string, options: ListensOptions = {}): Promise<ListensPayload> {
    if (options.minTs !== undefined && options.maxTs !== undefined) {
      throw new Error('ListenBrainz accepts only one of minTs and maxTs per request.')
    }
    const body = await this.get<{ payload: ListensPayload }>(`/1/user/${enc(userName)}/listens`, {
      count: options.count,
      max_ts: options.maxTs,
      min_ts: options.minTs,
    })
    return body!.payload
  }

  /** The track the user is playing right now, if any. */
  async getPlayingNow(userName: string): Promise<Listen | undefined> {
    const body = await this.get<{ payload: ListensPayload }>(`/1/user/${enc(userName)}/playing-now`)
    return body!.payload.listens[0]
  }

  async getListenCount(userName: string): Promise<number> {
    const body = await this.get<{ payload: { count: number } }>(`/1/user/${enc(userName)}/listen-count`)
    return body!.payload.count
  }

  // MARK: Statistics
  // Each returns `null` when ListenBrainz hasn't calculated the stats yet (HTTP 204).

  getTopArtists(userName: string, options?: StatsOptions) {
    return this.stats<TopArtists>(userName, 'artists', options)
  }

  getTopReleases(userName: string, options?: StatsOptions) {
    return this.stats<TopReleases>(userName, 'releases', options)
  }

  getTopReleaseGroups(userName: string, options?: StatsOptions) {
    return this.stats<TopReleaseGroups>(userName, 'release-groups', options)
  }

  getTopRecordings(userName: string, options?: StatsOptions) {
    return this.stats<TopRecordings>(userName, 'recordings', options)
  }

  getListeningActivity(userName: string, options?: Pick<StatsOptions, 'range'>) {
    return this.stats<ListeningActivity>(userName, 'listening-activity', options)
  }

  getDailyActivity(userName: string, options?: Pick<StatsOptions, 'range'>) {
    return this.stats<DailyActivity>(userName, 'daily-activity', options)
  }

  private async stats<T>(userName: string, kind: string, options: StatsOptions = {}): Promise<T | null> {
    const body = await this.get<{ payload: T }>(`/1/stats/user/${enc(userName)}/${kind}`, {
      range: options.range,
      count: options.count,
      offset: options.offset,
    })
    return body ? body.payload : null
  }

  // MARK: Transport

  /** Returns `null` for 204 No Content. */
  private get<T>(path: string, query: Query = {}, tokenOverride?: string): Promise<T | null> {
    return this.enqueue(() => this.send<T>('GET', path, query, undefined, tokenOverride))
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task, task)
    this.queue = run.catch(() => undefined)
    return run
  }

  private async send<T>(
    method: 'GET' | 'POST',
    path: string,
    query: Query,
    body: unknown,
    tokenOverride: string | undefined,
    attempt = 0,
  ): Promise<T | null> {
    const wait = this.rateLimitedUntil - Date.now()
    if (wait > 0) await sleep(wait)

    const url = new URL(path, this.baseUrl)
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, String(value))
    }

    const headers: Record<string, string> = { 'User-Agent': this.userAgent, Accept: 'application/json' }
    const token = tokenOverride ?? this.token
    if (token) headers.Authorization = `Token ${token}`
    if (body !== undefined) headers['Content-Type'] = 'application/json'

    const response = await fetch(url.href, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })

    this.trackRateLimit(response.headers)

    if (response.status === 429 && attempt < this.maxRetries) {
      return this.send<T>(method, path, query, body, tokenOverride, attempt + 1)
    }
    if (response.status === 204) return null
    if (response.status < 200 || response.status >= 300) {
      throw new ListenBrainzError(response.status, await errorMessage(response), path)
    }
    return (await response.json()) as T
  }

  private trackRateLimit(headers: Headers) {
    const remaining = Number(headers.get('X-RateLimit-Remaining'))
    const resetIn = Number(headers.get('X-RateLimit-Reset-In'))
    if (headers.get('X-RateLimit-Remaining') !== null && remaining <= 0 && resetIn > 0) {
      this.rateLimitedUntil = Date.now() + resetIn * 1000
    }
  }
}

const enc = encodeURIComponent

async function errorMessage(response: { text(): Promise<string> }): Promise<string> {
  const text = await response.text().catch(() => '')
  try {
    const parsed = JSON.parse(text) as { error?: string }
    return parsed.error ?? text
  } catch {
    return text
  }
}
