import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  fetchAihotJson,
  type AihotReport,
  type DailyIndexResponse,
  type DailyReport,
  type DailyResponse,
  type HotTopic,
  type HotTopicsResponse,
  type MonthlyIndexResponse,
  type MonthlyReport,
  type MonthlyResponse,
  type ReportKind,
  type Story,
  type StoryResponse,
  type WeeklyIndexResponse,
  type WeeklyReport,
  type WeeklyResponse
} from '@/api/aihot'

export type {
  AihotReport,
  DailyContentItem,
  DailyFlash,
  DailyReport,
  DailySection,
  HotTopic,
  MonthlyReport,
  ReportKind,
  Story,
  WeeklyReport
} from '@/api/aihot'

type ApiEnvelope<T> = {
  code: number
  message: string
  data: T[]
}

type WeiboItem = {
  title: string
  hot_value?: number
  link?: string
}

type DouyinItem = {
  title: string
  hot_value?: number
  link?: string
}

type RednoteItem = {
  rank?: number
  title: string
  score?: string
  word_type?: string
  link?: string
}

type ZhihuItem = {
  title: string
  detail?: string
  link?: string
  hot_value_desc?: string
}

type BiliItem = {
  title: string
  link?: string
}

type ToutiaoItem = {
  title: string
  hot_value?: number
  link?: string
}

export type ItNewsItem = {
  title: string
  description: string
  link: string
  created: string
  created_at: number
}

export type SourceKey = 'weibo' | 'douyin' | 'rednote' | 'zhihu' | 'bili' | 'toutiao'

export type TrendCard = {
  id: string
  source: SourceKey
  sourceLabel: string
  title: string
  metric?: string
  link: string
  rank: number
}

export type SourceDefinition = {
  key: SourceKey
  label: string
}

export type SourceState = {
  items: TrendCard[]
  loading: boolean
  loaded: boolean
  errorMessage: string
}

export type SourceGroup = SourceDefinition & SourceState & {
  count: number
}

export const sourceDefinitions: SourceDefinition[] = [
  { key: 'weibo', label: '微博' },
  { key: 'douyin', label: '抖音' },
  { key: 'rednote', label: '小红书' },
  { key: 'zhihu', label: '知乎' },
  { key: 'bili', label: 'B站' },
  { key: 'toutiao', label: '今日头条' }
]

const createSourceState = (): SourceState => ({
  items: [],
  loading: false,
  loaded: false,
  errorMessage: ''
})

const hotApiBases = [
  'https://60s.viki.moe',
  'https://60s.qgming.com',
  'https://api.yanyua.icu',
  'https://60s.7se.cn',
  'https://60s.mizhoubaobei.top',
  'https://api.cczo.cc/60s'
] as const

const shuffleArray = <T>(items: readonly T[]) => {
  const shuffled = [...items]

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    const current = shuffled[index]
    shuffled[index] = shuffled[swapIndex]
    shuffled[swapIndex] = current
  }

  return shuffled
}

const createCardId = (source: SourceKey, rank: number, title: string) => {
  return `${source}-${rank}-${title}`
}

const formatHotValue = (value: number | undefined) => {
  return typeof value === 'number' ? value.toLocaleString('zh-CN') : undefined
}

const fetchJson = async <T>(url: string) => {
  const candidates = shuffleArray(hotApiBases)
  const errors: string[] = []

  for (const base of candidates) {
    try {
      const response = await fetch(`${base}${url}`)
      if (!response.ok) throw new Error(`请求失败: ${response.status}`)

      return await response.json() as ApiEnvelope<T>
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      errors.push(`${base}: ${message}`)
    }
  }

  throw new Error(`全部 60s 实例请求失败: ${errors.join(' | ')}`)
}

const normalizeWeibo = (items: WeiboItem[]): TrendCard[] => {
  return items.map((item, index) => ({
    id: createCardId('weibo', index + 1, item.title),
    source: 'weibo',
    sourceLabel: '微博',
    title: item.title,
    metric: formatHotValue(item.hot_value),
    link: item.link ?? 'https://s.weibo.com/top/summary',
    rank: index + 1
  }))
}

const normalizeDouyin = (items: DouyinItem[]): TrendCard[] => {
  return items.map((item, index) => ({
    id: createCardId('douyin', index + 1, item.title),
    source: 'douyin',
    sourceLabel: '抖音',
    title: item.title,
    metric: formatHotValue(item.hot_value),
    link: item.link ?? 'https://www.douyin.com/hot',
    rank: index + 1
  }))
}

const normalizeRednote = (items: RednoteItem[]): TrendCard[] => {
  return items.map((item, index) => ({
    id: createCardId('rednote', item.rank ?? index + 1, item.title),
    source: 'rednote',
    sourceLabel: '小红书',
    title: item.title,
    metric: item.score || item.word_type,
    link: item.link ?? 'https://www.xiaohongshu.com/explore',
    rank: item.rank ?? index + 1
  }))
}

const normalizeZhihu = (items: ZhihuItem[]): TrendCard[] => {
  return items.map((item, index) => ({
    id: createCardId('zhihu', index + 1, item.title),
    source: 'zhihu',
    sourceLabel: '知乎',
    title: item.title,
    metric: item.hot_value_desc,
    link: item.link ?? 'https://www.zhihu.com/hot',
    rank: index + 1
  }))
}

const normalizeBili = (items: BiliItem[]): TrendCard[] => {
  return items.map((item, index) => ({
    id: createCardId('bili', index + 1, item.title),
    source: 'bili',
    sourceLabel: 'B站',
    title: item.title,
    link: item.link ?? 'https://www.bilibili.com/v/popular/rank/all',
    rank: index + 1
  }))
}

const normalizeToutiao = (items: ToutiaoItem[]): TrendCard[] => {
  return items.map((item, index) => ({
    id: createCardId('toutiao', index + 1, item.title),
    source: 'toutiao',
    sourceLabel: '今日头条',
    title: item.title,
    metric: formatHotValue(item.hot_value),
    link: item.link ?? 'https://www.toutiao.com/hot-event/hot-board/',
    rank: index + 1
  }))
}

export const useHotStore = defineStore('hot', () => {
  const sourceStates = reactive<Record<SourceKey, SourceState>>({
    weibo: createSourceState(),
    douyin: createSourceState(),
    rednote: createSourceState(),
    zhihu: createSourceState(),
    bili: createSourceState(),
    toutiao: createSourceState()
  })

  const sourceGroups = computed<SourceGroup[]>(() => {
    return sourceDefinitions.map((definition) => {
      const state = sourceStates[definition.key]

      return {
        ...definition,
        ...state,
        count: state.items.length
      }
    })
  })

  const sourceFetchers: Record<SourceKey, () => Promise<TrendCard[]>> = {
    weibo: async () => {
      const response = await fetchJson<WeiboItem>('/v2/weibo?encoding=json')
      return normalizeWeibo(response.data ?? [])
    },
    douyin: async () => {
      const response = await fetchJson<DouyinItem>('/v2/douyin?encoding=json')
      return normalizeDouyin(response.data ?? [])
    },
    rednote: async () => {
      const response = await fetchJson<RednoteItem>('/v2/rednote?encoding=json')
      return normalizeRednote(response.data ?? [])
    },
    zhihu: async () => {
      const response = await fetchJson<ZhihuItem>('/v2/zhihu?encoding=json')
      return normalizeZhihu(response.data ?? [])
    },
    bili: async () => {
      const response = await fetchJson<BiliItem>('/v2/bili?encoding=json')
      return normalizeBili(response.data ?? [])
    },
    toutiao: async () => {
      const response = await fetchJson<ToutiaoItem>('/v2/toutiao?encoding=json')
      return normalizeToutiao(response.data ?? [])
    }
  }

  const loadSource = async (source: SourceKey, force = false) => {
    const state = sourceStates[source]

    if (state.loading) return
    if (state.loaded && !force) return

    state.loading = true
    state.errorMessage = ''

    try {
      state.items = await sourceFetchers[source]()
      state.loaded = true
    } catch (error) {
      state.errorMessage = error instanceof Error ? error.message : '热点加载失败'

      if (!state.loaded) {
        state.items = []
      }
    } finally {
      state.loading = false
    }
  }

  const preloadSources = async (force = false) => {
    await Promise.allSettled(sourceDefinitions.map((source) => loadSource(source.key, force)))
  }

  return {
    sourceGroups,
    sourceStates,
    loadSource,
    preloadSources
  }
})

type ReportArchiveEntry = {
  key: string
  label: string
  title: string
  generatedAt: string
  url: string
}

type ReportState = {
  report: AihotReport | null
  archive: ReportArchiveEntry[]
  loading: boolean
  loadedKey: string | null
  errorMessage: string
}

const reportConfigs: Record<ReportKind, { path: string; archiveLimit: number }> = {
  daily: { path: '/dailies', archiveLimit: 30 },
  weekly: { path: '/weeklies', archiveLimit: 12 },
  monthly: { path: '/monthlies', archiveLimit: 12 }
}

const createReportState = (): ReportState => ({
  report: null,
  archive: [],
  loading: false,
  loadedKey: null,
  errorMessage: ''
})

const formatMonthDay = (value: string) => {
  const [, month = '', day = ''] = value.split('-')
  return `${Number(month)}月${Number(day)}日`
}

const getReportKey = (report: AihotReport) => {
  if ('date' in report) return report.date
  if ('week' in report) return report.week
  return report.month
}

const getPeriodLabel = (kind: ReportKind, key: string) => {
  if (kind === 'weekly') {
    const week = key.split('-W')[1]
    return week ? `第 ${Number(week)} 周` : key
  }

  if (kind === 'monthly') {
    const [year, month] = key.split('-')
    return `${year} 年 ${Number(month)} 月`
  }

  return formatMonthDay(key)
}

export const useAihotStore = defineStore('aihot-content', () => {
  const reports = reactive<Record<ReportKind, ReportState>>({
    daily: createReportState(),
    weekly: createReportState(),
    monthly: createReportState()
  })

  const hotTopics = ref<HotTopic[]>([])
  const hotTopicsLoading = ref(false)
  const hotTopicsLoaded = ref(false)
  const hotTopicsErrorMessage = ref('')

  const selectedStoryPublicId = ref('')
  const story = ref<Story | null>(null)
  const storyLoading = ref(false)
  const storyErrorMessage = ref('')

  const loadReportArchive = async (kind: ReportKind, force = false) => {
    const config = reportConfigs[kind]
    const data = await fetchAihotJson<
      DailyIndexResponse | WeeklyIndexResponse | MonthlyIndexResponse
    >(
      config.path,
      { limit: config.archiveLimit, lang: 'zh' },
      `${kind}-archive-${config.archiveLimit}-zh`,
      { force }
    )

    if (data.schemaVersion !== 1 || !Array.isArray(data.items)) {
      throw new Error(`${kind} 报告归档响应格式不兼容`)
    }

    if (kind === 'daily') {
      return (data as DailyIndexResponse).items.map<ReportArchiveEntry>((item) => ({
        key: item.date,
        label: getPeriodLabel(kind, item.date),
        title: item.leadTitle ?? '暂无头条',
        generatedAt: item.generatedAt,
        url: item.links.aihot
      }))
    }

    if (kind === 'weekly') {
      return (data as WeeklyIndexResponse).items.map<ReportArchiveEntry>((item) => ({
        key: item.week,
        label: getPeriodLabel(kind, item.week),
        title: item.headline ?? '暂无头条',
        generatedAt: item.generatedAt,
        url: item.links.aihot
      }))
    }

    return (data as MonthlyIndexResponse).items.map<ReportArchiveEntry>((item) => ({
      key: item.month,
      label: getPeriodLabel(kind, item.month),
      title: item.headline ?? '暂无头条',
      generatedAt: item.generatedAt,
      url: item.links.aihot
    }))
  }

  const loadReport = async (kind: ReportKind, reportKey: string | null = null, force = false) => {
    const state = reports[kind]
    const requestedKey = reportKey ?? 'latest'

    if (state.loading) return
    if (!force && state.report && (requestedKey === 'latest' || state.loadedKey === requestedKey)) return

    const config = reportConfigs[kind]
    const endpoint = reportKey
      ? `${config.path}/${encodeURIComponent(reportKey)}`
      : `${config.path}/latest`

    state.loading = true
    state.errorMessage = ''

    const reportRequest = fetchAihotJson<DailyResponse | WeeklyResponse | MonthlyResponse>(
      endpoint,
      { lang: 'zh' },
      `${kind}-${requestedKey}-zh`,
      { force }
    )
    const archiveRequest = state.archive.length
      ? Promise.resolve(state.archive)
      : loadReportArchive(kind, force)

    const [reportResult, archiveResult] = await Promise.allSettled([reportRequest, archiveRequest])

    try {
      if (reportResult.status === 'rejected') throw reportResult.reason

      const response = reportResult.value
      const report = response.report as AihotReport

      if (response.schemaVersion !== 1 || !report) {
        throw new Error('AIHOT 报告响应格式不兼容')
      }

      state.report = report
      state.loadedKey = getReportKey(report)

      if (archiveResult.status === 'fulfilled') {
        state.archive = archiveResult.value
      }
    } catch (error) {
      state.errorMessage = error instanceof Error ? error.message : 'AIHOT 报告加载失败'

      if (!state.report) {
        state.report = null
      }
    } finally {
      state.loading = false
    }
  }

  const loadHotTopics = async (force = false) => {
    if (hotTopicsLoading.value) return
    if (hotTopicsLoaded.value && !force) return

    hotTopicsLoading.value = true
    hotTopicsErrorMessage.value = ''

    try {
      const response = await fetchAihotJson<HotTopicsResponse>(
        '/hot-topics',
        { lang: 'zh' },
        'hot-topics-zh',
        { force }
      )

      if (response.schemaVersion !== 1 || !Array.isArray(response.items)) {
        throw new Error('AIHOT 热榜响应格式不兼容')
      }

      hotTopics.value = response.items
      hotTopicsLoaded.value = true
    } catch (error) {
      hotTopicsErrorMessage.value = error instanceof Error ? error.message : 'AIHOT 热榜加载失败'

      if (!hotTopicsLoaded.value) {
        hotTopics.value = []
      }
    } finally {
      hotTopicsLoading.value = false
    }
  }

  const loadStory = async (publicId: string, force = false) => {
    if (!publicId || storyLoading.value) return
    if (!force && story.value?.publicId === publicId) return

    selectedStoryPublicId.value = publicId
    storyLoading.value = true
    storyErrorMessage.value = ''

    if (story.value?.publicId !== publicId) {
      story.value = null
    }

    try {
      const response = await fetchAihotJson<StoryResponse>(
        `/stories/${encodeURIComponent(publicId)}`,
        { lang: 'zh' },
        `story-${publicId}-zh`,
        { force }
      )

      if (response.schemaVersion !== 1 || !response.story) {
        throw new Error('AIHOT 事件响应格式不兼容')
      }

      story.value = response.story
    } catch (error) {
      storyErrorMessage.value = error instanceof Error ? error.message : 'AIHOT 事件详情加载失败'
    } finally {
      storyLoading.value = false
    }
  }

  const preloadAihot = async (force = false) => {
    await Promise.allSettled([loadReport('daily', null, force), loadHotTopics(force)])
  }

  return {
    reports,
    hotTopics,
    hotTopicsLoading,
    hotTopicsLoaded,
    hotTopicsErrorMessage,
    selectedStoryPublicId,
    story,
    storyLoading,
    storyErrorMessage,
    loadReport,
    loadHotTopics,
    loadStory,
    preloadAihot
  }
})

export const useItNewsStore = defineStore('it-news', () => {
  const items = ref<ItNewsItem[]>([])
  const loading = ref(false)
  const loaded = ref(false)
  const errorMessage = ref('')

  const loadItems = async (force = false) => {
    if (loading.value) return
    if (loaded.value && !force) return

    loading.value = true
    errorMessage.value = ''

    try {
      const response = await fetchJson<ItNewsItem>('/v2/it-news?encoding=json&limit=50')
      items.value = response.data ?? []
      loaded.value = true
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : 'IT 动态加载失败'

      if (!loaded.value) {
        items.value = []
      }
    } finally {
      loading.value = false
    }
  }

  return {
    items,
    loading,
    loaded,
    errorMessage,
    loadItems
  }
})
