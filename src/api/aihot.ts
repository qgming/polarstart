export const AIHOT_WEBSITE_URL = 'https://aihot.news'

export const aihotReportKinds = [
  { value: 'daily', label: '日报' },
  { value: 'weekly', label: '周报' },
  { value: 'monthly', label: '月报' }
] as const

export type ReportKind = (typeof aihotReportKinds)[number]['value']

export type AihotAttribution = {
  name: string
  url: string
}

export type DailyContentItem = {
  id: string | null
  title: string
  summary: string
  source: {
    id?: string
    name: string
  }
  links: {
    aihot: string | null
    original: string
  }
  publishedAt?: string | null
  attribution?: AihotAttribution
}

export type DailySection = {
  label: string
  summary?: string | null
  items: DailyContentItem[]
}

export type DailyFlash = {
  id: string | null
  title: string
  source: {
    id?: string
    name: string
  }
  links: {
    aihot: string | null
    original: string
  }
  publishedAt: string
  attribution?: AihotAttribution
}

export type DailyReport = {
  date: string
  generatedAt: string
  windowStart: string
  windowEnd: string
  links: {
    aihot: string
  }
  attribution?: AihotAttribution
  lead: {
    title: string
    leadParagraph: string
  } | null
  sections: DailySection[]
  flashes: DailyFlash[]
  highlights?: DailyContentItem[]
}

export type DailyResponse = {
  schemaVersion: 1
  report: DailyReport
}

export type PeriodReport = {
  periodStart: string | null
  periodEnd: string | null
  generatedAt: string
  windowStart: string
  windowEnd: string
  links: {
    aihot: string
  }
  attribution?: AihotAttribution
  headline: string | null
  overview: string | null
  sections: DailySection[]
}

export type WeeklyReport = PeriodReport & {
  week: string
}

export type MonthlyReport = PeriodReport & {
  month: string
}

export type AihotReport = DailyReport | WeeklyReport | MonthlyReport

export type WeeklyResponse = {
  schemaVersion: 1
  report: WeeklyReport
}

export type MonthlyResponse = {
  schemaVersion: 1
  report: MonthlyReport
}

export type DailyEntry = {
  date: string
  generatedAt: string
  leadTitle: string | null
  leadParagraph: string | null
  links: {
    aihot: string
  }
  attribution?: AihotAttribution
}

export type PeriodEntry = {
  periodStart: string | null
  periodEnd: string | null
  generatedAt: string
  headline: string | null
  links: {
    aihot: string
  }
  attribution?: AihotAttribution
}

export type WeeklyEntry = PeriodEntry & {
  week: string
}

export type MonthlyEntry = PeriodEntry & {
  month: string
}

export type DailyIndexResponse = {
  schemaVersion: 1
  count: number
  items: DailyEntry[]
}

export type WeeklyIndexResponse = {
  schemaVersion: 1
  count: number
  items: WeeklyEntry[]
}

export type MonthlyIndexResponse = {
  schemaVersion: 1
  count: number
  items: MonthlyEntry[]
}

export type HotTopic = {
  rank: number
  id: string
  storyPublicId?: string
  title: string
  source: {
    name: string
  }
  links: {
    aihot: string
    original: string
    story?: string
  }
  sourceCount: number
  signalCount: number
  participantCount?: number
  sourceNames: string[]
  latestAt: string
}

export type HotTopicsResponse = {
  schemaVersion: 1
  count: number
  items: HotTopic[]
}

export type StoryReport = {
  id: string
  title: string
  summary: string | null
  source: {
    id?: string
    name: string
    firstParty: boolean
  }
  publishedAt: string
  links: {
    aihot: string
    original?: string
  }
}

export type StoryNeighbor = {
  publicId: string
  title: string
  relation: string
  links: {
    aihot: string
    api: string
  }
}

export type Story = {
  publicId: string
  title: string
  status: 'active' | 'settled'
  sourceCount: number
  reportCount: number
  firstReportAt: string
  latestAt: string
  latest: string
  digest: string | null
  digestUpdatedAt: string | null
  links: {
    aihot: string
  }
  reports: StoryReport[]
  storyline: StoryNeighbor[]
  related: StoryNeighbor[]
}

export type StoryResponse = {
  schemaVersion: 1
  story: Story
}

type AihotProblem = {
  title?: string
  status?: number
  detail?: string
  code?: string
  requestId?: string
  retryAfter?: number
}

type AihotFetchOptions = {
  force?: boolean
}

type CachedAihotResponse<T> = {
  payload: T
  etag: string | null
  expiresAt: number
}

const AIHOT_API_BASE = '/aihot-api'
const AIHOT_CACHE_PREFIX = 'polarstart-aihot-v1:'

const createAihotApiUrl = (path: string, query?: Record<string, string | number | null | undefined>) => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const searchParams = new URLSearchParams()

  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      searchParams.set(key, String(value))
    }
  })

  const queryString = searchParams.toString()
  return `${AIHOT_API_BASE}${normalizedPath}${queryString ? `?${queryString}` : ''}`
}

const getCacheStorage = () => {
  if (typeof window === 'undefined') return null

  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

const readCachedResponse = <T>(cacheKey: string): CachedAihotResponse<T> | null => {
  const storage = getCacheStorage()
  if (!storage) return null

  try {
    const rawCache = storage.getItem(`${AIHOT_CACHE_PREFIX}${cacheKey}`)
    if (!rawCache) return null

    const cache = JSON.parse(rawCache) as CachedAihotResponse<T>
    if (!cache || typeof cache.expiresAt !== 'number' || !('payload' in cache)) {
      storage.removeItem(`${AIHOT_CACHE_PREFIX}${cacheKey}`)
      return null
    }

    return cache
  } catch {
    storage.removeItem(`${AIHOT_CACHE_PREFIX}${cacheKey}`)
    return null
  }
}

const writeCachedResponse = <T>(cacheKey: string, response: Response, payload: T) => {
  const storage = getCacheStorage()
  if (!storage) return

  const cacheControl = response.headers.get('cache-control') ?? ''
  const maxAgeMatch = cacheControl.match(/(?:^|,)\s*max-age=(\d+)/i)
  const maxAge = maxAgeMatch ? Number(maxAgeMatch[1]) : 0
  const cache: CachedAihotResponse<T> = {
    payload,
    etag: response.headers.get('etag'),
    expiresAt: Date.now() + maxAge * 1000
  }

  try {
    storage.setItem(`${AIHOT_CACHE_PREFIX}${cacheKey}`, JSON.stringify(cache))
  } catch {
    return
  }
}

const createRequestError = async (response: Response) => {
  let problem: AihotProblem | null = null

  try {
    problem = await response.json() as AihotProblem
  } catch {
    problem = null
  }

  const retryAfter = response.headers.get('retry-after') ?? problem?.retryAfter
  const detail = problem?.detail ?? problem?.title ?? response.statusText
  const code = problem?.code ? `（${problem.code}）` : ''
  const retryHint = retryAfter ? `，请 ${retryAfter} 秒后重试` : ''

  return new Error(`AIHOT 请求失败${code}：${detail || `HTTP ${response.status}`}${retryHint}`)
}

export const fetchAihotJson = async <T>(
  path: string,
  query: Record<string, string | number | null | undefined> | undefined,
  cacheKey: string,
  options: AihotFetchOptions = {}
) => {
  const cached = readCachedResponse<T>(cacheKey)

  if (!options.force && cached && cached.expiresAt > Date.now()) {
    return cached.payload
  }

  const request = (etag?: string) => {
    const headers = new Headers({ Accept: 'application/json' })
    if (etag) headers.set('If-None-Match', etag)

    return fetch(createAihotApiUrl(path, query), {
      headers,
      cache: options.force ? 'no-cache' : 'default'
    })
  }

  let response = await request(cached?.etag ?? undefined)

  if (response.status === 304) {
    if (cached) return cached.payload
    response = await request()
  }

  if (!response.ok) {
    throw await createRequestError(response)
  }

  const payload = await response.json() as T
  writeCachedResponse(cacheKey, response, payload)
  return payload
}
