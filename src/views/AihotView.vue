<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  AlertCircle,
  CalendarDays,
  CalendarRange,
  CalendarSearch,
  ExternalLink,
  Newspaper,
  RefreshCw,
  Sparkles,
  Zap
} from '@lucide/vue'
import {
  AIHOT_WEBSITE_URL,
  aihotReportKinds,
  type DailyReport,
  type MonthlyReport,
  type PeriodReport,
  type ReportKind,
  type WeeklyReport
} from '@/api/aihot'
import { useAihotStore } from '@/stores/content'

const aihotStore = useAihotStore()
const activeKind = ref<ReportKind>('daily')
const activeSectionLabel = ref('')

const reportKindIcons = {
  daily: CalendarDays,
  weekly: CalendarRange,
  monthly: CalendarSearch
}

const reportState = computed(() => aihotStore.reports[activeKind.value])
const report = computed(() => reportState.value.report)
const dailyReport = computed<DailyReport | null>(() => {
  return activeKind.value === 'daily' ? report.value as DailyReport : null
})
const weeklyReport = computed<WeeklyReport | null>(() => {
  return activeKind.value === 'weekly' ? report.value as WeeklyReport : null
})
const monthlyReport = computed<MonthlyReport | null>(() => {
  return activeKind.value === 'monthly' ? report.value as MonthlyReport : null
})
const periodReport = computed<PeriodReport | null>(() => {
  return weeklyReport.value ?? monthlyReport.value
})

const featuredSections = computed(() => {
  return report.value?.sections.filter((section) => section.items.length > 0) ?? []
})

const highlights = computed(() => dailyReport.value?.highlights ?? [])
const flashes = computed(() => dailyReport.value?.flashes ?? [])
const hasReportContent = computed(() => {
  return highlights.value.length > 0 || featuredSections.value.length > 0 || flashes.value.length > 0
})

const activeSection = computed(() => {
  return featuredSections.value.find((section) => section.label === activeSectionLabel.value)
    ?? featuredSections.value[0]
})

const activeKindLabel = computed(() => {
  return aihotReportKinds.find((kind) => kind.value === activeKind.value)?.label ?? '报告'
})

const leadTitle = computed(() => {
  if (activeKind.value === 'daily') {
    return dailyReport.value?.lead?.title
      ?? featuredSections.value[0]?.items[0]?.title
      ?? '本期暂无头条'
  }

  return periodReport.value?.headline ?? featuredSections.value[0]?.items[0]?.title ?? '本期暂无头条'
})

const leadParagraph = computed(() => {
  if (activeKind.value === 'daily') {
    return dailyReport.value?.lead?.leadParagraph
      ?? featuredSections.value[0]?.items[0]?.summary
      ?? '来自 AIHOT 的精选 AI 进展与行业观察。'
  }

  return periodReport.value?.overview ?? 'AIHOT 已将本周期的重要内容整理为专题报告。'
})

const formatDay = (value: string) => {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  }).format(new Date(`${value}T00:00:00+08:00`))
}

const formatShortDay = (value: string) => {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'short',
    day: 'numeric'
  }).format(new Date(`${value}T00:00:00+08:00`))
}

const formatReportDate = () => {
  if (activeKind.value === 'daily' && dailyReport.value) {
    return formatDay(dailyReport.value.date)
  }

  if (activeKind.value === 'weekly' && weeklyReport.value) {
    const start = weeklyReport.value.periodStart ? formatShortDay(weeklyReport.value.periodStart) : '周期开始'
    const end = weeklyReport.value.periodEnd ? formatShortDay(weeklyReport.value.periodEnd) : '周期结束'
    return `${start} – ${end} · ${weeklyReport.value.week}`
  }

  if (activeKind.value === 'monthly' && monthlyReport.value) {
    const [year, month] = monthlyReport.value.month.split('-')
    return `${year} 年 ${Number(month)} 月`
  }

  return `最新${activeKindLabel.value}`
}

const formatTime = (value: string) => {
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}

const formatPublishedAt = (value: string | null | undefined) => {
  if (!value) return ''
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'short',
    day: 'numeric'
  }).format(new Date(value))
}

const currentReportKey = computed(() => {
  if (!report.value) return ''
  if ('date' in report.value) return report.value.date
  if ('week' in report.value) return report.value.week
  return report.value.month
})

const reportHref = computed(() => report.value?.links.aihot ?? AIHOT_WEBSITE_URL)

const selectReportKind = async (kind: ReportKind) => {
  if (activeKind.value === kind) return

  activeKind.value = kind
  if (!aihotStore.reports[kind].report) {
    await aihotStore.loadReport(kind)
  }
}

const selectArchivedReport = async (event: Event) => {
  const key = (event.target as HTMLSelectElement).value
  if (!key || key === currentReportKey.value) return

  await aihotStore.loadReport(activeKind.value, key)
}

const refreshReport = async () => {
  await aihotStore.loadReport(activeKind.value, currentReportKey.value || null, true)
}

watch(featuredSections, (sections) => {
  if (!sections.length) {
    activeSectionLabel.value = ''
    return
  }

  if (!sections.some((section) => section.label === activeSectionLabel.value)) {
    activeSectionLabel.value = sections[0].label
  }
})
</script>

<template>
  <main class="report-shell">
    <section class="report-layout">
      <header class="report-hero">
        <div>
          <span class="eyebrow"><Sparkles :size="14" :stroke-width="2.3" />AIHOT 情报档案</span>
          <h1>AI 报告</h1>
          <p>日报追踪当下，周报梳理主线，月报回看趋势。</p>
        </div>

        <div class="hero-actions">
          <a class="source-link" :href="AIHOT_WEBSITE_URL" target="_blank" rel="noopener noreferrer">
            <Sparkles :size="16" :stroke-width="2.3" />
            <span>AIHOT</span>
            <ExternalLink :size="13" :stroke-width="2.3" />
          </a>

          <button class="refresh-button" type="button" :disabled="reportState.loading" @click="refreshReport">
            <RefreshCw :class="{ spinning: reportState.loading }" :size="16" :stroke-width="2.3" />
            <span>刷新</span>
          </button>
        </div>
      </header>

      <nav class="report-kinds" role="tablist" aria-label="报告周期">
        <button
          v-for="kind in aihotReportKinds"
          :key="kind.value"
          class="report-kind"
          :class="{ active: activeKind === kind.value }"
          type="button"
          role="tab"
          :aria-selected="activeKind === kind.value"
          @click="selectReportKind(kind.value)"
        >
          <component :is="reportKindIcons[kind.value]" :size="17" :stroke-width="2.2" />
          <span>{{ kind.label }}</span>
          <small>{{ kind.value === 'daily' ? '每日 08:00' : kind.value === 'weekly' ? '每周一' : '每月初' }}</small>
        </button>
      </nav>

      <div v-if="reportState.report && reportState.archive.length" class="report-toolbar">
        <label>
          <span>选择期次</span>
          <select :value="currentReportKey" @change="selectArchivedReport">
            <option v-for="entry in reportState.archive" :key="entry.key" :value="entry.key">
              {{ entry.label }} · {{ entry.title }}
            </option>
          </select>
        </label>

        <a :href="reportHref" target="_blank" rel="noopener noreferrer">
          在 AIHOT 阅读
          <ExternalLink :size="13" :stroke-width="2.3" />
        </a>
      </div>

      <div v-if="reportState.errorMessage" class="state-card error-card">
        <AlertCircle :size="18" :stroke-width="2.3" />
        <span>{{ reportState.errorMessage }}</span>
      </div>

      <div v-else-if="reportState.loading && !reportState.report" class="state-card">
        <RefreshCw class="spinning" :size="18" :stroke-width="2.3" />
        <span>正在读取 AIHOT {{ activeKindLabel }}</span>
      </div>

      <template v-else-if="report">
        <section class="report-cover">
          <div class="cover-meta">
            <span class="cover-icon">
              <component :is="reportKindIcons[activeKind]" :size="18" :stroke-width="2.3" />
            </span>
            <span>{{ activeKindLabel }}</span>
            <span class="meta-separator"></span>
            <span>{{ formatReportDate() }}</span>
          </div>

          <h2>{{ leadTitle }}</h2>
          <p>{{ leadParagraph }}</p>
        </section>

        <section v-if="highlights.length" class="report-section highlights" aria-labelledby="highlights-title">
          <div class="section-heading">
            <div>
              <span class="section-kicker"><Sparkles :size="14" />今日看点</span>
              <h2 id="highlights-title">值得先读的 AI 进展</h2>
            </div>
            <span>{{ highlights.length }} 条</span>
          </div>

          <div class="highlight-grid">
            <a
              v-for="(item, index) in highlights"
              :key="item.id ?? item.links.original"
              class="highlight-card"
              :href="item.links.original"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span class="highlight-index">{{ String(index + 1).padStart(2, '0') }}</span>
              <strong>{{ item.title }}</strong>
              <p v-if="item.summary">{{ item.summary }}</p>
              <span class="item-source">{{ item.source.name }}</span>
            </a>
          </div>
        </section>

        <section v-if="featuredSections.length" class="report-section" aria-label="报告章节">
          <div class="section-heading">
            <div>
              <span class="section-kicker"><Newspaper :size="14" />专题阅读</span>
              <h2>{{ activeKind === 'daily' ? '按领域浏览' : '本期核心议题' }}</h2>
            </div>
            <span>{{ featuredSections.length }} 个章节</span>
          </div>

          <div class="section-tabs" role="tablist" aria-label="报告章节">
            <button
              v-for="section in featuredSections"
              :key="section.label"
              class="section-tab"
              :class="{ active: section.label === activeSection?.label }"
              type="button"
              role="tab"
              :aria-selected="section.label === activeSection?.label"
              @click="activeSectionLabel = section.label"
            >
              <span>{{ section.label }}</span>
              <strong>{{ section.items.length }}</strong>
            </button>
          </div>

          <article v-if="activeSection" class="section-panel">
            <p v-if="activeSection.summary" class="section-summary">{{ activeSection.summary }}</p>

            <div class="article-grid">
              <a
                v-for="item in activeSection.items"
                :key="item.id ?? item.links.original"
                class="article-card"
                :href="item.links.original"
                target="_blank"
                rel="noopener noreferrer"
              >
                <div class="article-topline">
                  <span class="category-pill">{{ activeSection.label }}</span>
                  <time v-if="item.publishedAt" :datetime="item.publishedAt">
                    {{ formatPublishedAt(item.publishedAt) }}
                  </time>
                </div>
                <strong>{{ item.title }}</strong>
                <p v-if="item.summary">{{ item.summary }}</p>
                <span class="item-source">{{ item.source.name }}</span>
              </a>
            </div>
          </article>
        </section>

        <section v-if="flashes.length" class="report-section" aria-labelledby="flashes-title">
          <div class="section-heading">
            <div>
              <span class="section-kicker"><Zap :size="14" />快讯</span>
              <h2 id="flashes-title">刚刚发生</h2>
            </div>
            <span>{{ flashes.length }} 条</span>
          </div>

          <div class="flash-list">
            <a
              v-for="item in flashes"
              :key="item.id ?? item.links.original"
              class="flash-row"
              :href="item.links.original"
              target="_blank"
              rel="noopener noreferrer"
            >
              <time :datetime="item.publishedAt">{{ formatTime(item.publishedAt) }}</time>
              <strong>{{ item.title }}</strong>
              <span>{{ item.source.name }}</span>
              <ExternalLink :size="14" :stroke-width="2.3" aria-hidden="true" />
            </a>
          </div>
        </section>

        <div v-if="!hasReportContent" class="state-card">
          <Newspaper :size="18" :stroke-width="2.3" />
          <span>本期报告暂时没有新增内容</span>
        </div>

        <footer class="attribution">
          <span>报告内容由</span>
          <a :href="report.attribution?.url ?? reportHref" target="_blank" rel="noopener noreferrer">
            {{ report.attribution?.name ?? 'AIHOT' }}
          </a>
          <span>提供</span>
          <a href="https://aihot.news/terms" target="_blank" rel="noopener noreferrer">使用规则</a>
        </footer>
      </template>
    </section>
  </main>
</template>

<style scoped>
.report-shell {
  min-height: 100vh;
  background:
    radial-gradient(circle at 15% 8%, rgba(89, 184, 255, 0.12), transparent 28rem),
    var(--app-bg);
  color: var(--text-primary);
}

.report-layout {
  width: min(100%, 1120px);
  margin: 0 auto;
  padding: 92px clamp(16px, 4vw, 28px) 56px;
}

.report-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 22px;
}

.eyebrow,
.section-kicker {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--accent-text);
  font-size: 12px;
  font-weight: 850;
  letter-spacing: 0.08em;
}

.report-hero h1 {
  margin: 7px 0 0;
  font-size: clamp(30px, 4vw, 46px);
  line-height: 1.08;
}

.report-hero p {
  margin: 10px 0 0;
  color: var(--text-secondary);
}

.hero-actions,
.refresh-button,
.source-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.hero-actions {
  gap: 10px;
}

.refresh-button,
.source-link {
  height: 38px;
  padding: 0 14px;
  border-radius: 14px;
  font-weight: 750;
  text-decoration: none;
}

.source-link {
  color: var(--text-secondary);
  background: var(--control-bg);
  border: 1px solid var(--card-border);
}

.refresh-button {
  color: var(--accent-text);
  border: 1px solid var(--accent-border);
  background: var(--accent-soft);
  cursor: pointer;
}

.refresh-button:disabled {
  cursor: wait;
  opacity: 0.72;
}

.report-kinds {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 14px;
}

.report-kind {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 2px 10px;
  min-height: 62px;
  padding: 11px 14px;
  color: var(--text-secondary);
  text-align: left;
  background: var(--control-bg);
  border: 1px solid var(--card-border);
  border-radius: 16px;
  cursor: pointer;
  transition: color 180ms ease, background 180ms ease, border-color 180ms ease;
}

.report-kind svg {
  grid-row: 1 / span 2;
}

.report-kind span {
  font-weight: 850;
}

.report-kind small {
  color: var(--text-muted);
  font-size: 11px;
}

.report-kind:hover,
.report-kind.active {
  color: var(--accent-text);
  background: var(--accent-soft);
  border-color: var(--accent-border);
}

.report-kind.active small {
  color: var(--accent-text);
  opacity: 0.76;
}

.report-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin: 14px 0;
  padding: 10px 12px;
  background: var(--control-bg);
  border: 1px solid var(--card-border);
  border-radius: 14px;
}

.report-toolbar label {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.report-toolbar label > span {
  flex-shrink: 0;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 750;
}

.report-toolbar select {
  min-width: 0;
  max-width: 560px;
  height: 32px;
  padding: 0 34px 0 10px;
  color: var(--text-primary);
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 10px;
}

.report-toolbar > a {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--accent-text);
  font-size: 12px;
  font-weight: 750;
  text-decoration: none;
}

.state-card,
.report-cover {
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 22px;
  box-shadow: var(--card-shadow);
}

.state-card {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 72px;
  padding: 0 20px;
  color: var(--text-secondary);
}

.error-card {
  color: #dc2626;
}

.report-cover {
  position: relative;
  overflow: hidden;
  padding: clamp(24px, 4vw, 38px);
}

.report-cover::after {
  content: '';
  position: absolute;
  top: -80px;
  right: -60px;
  width: 230px;
  height: 230px;
  border-radius: 50%;
  background: var(--accent-soft);
  filter: blur(4px);
  pointer-events: none;
}

.cover-meta {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 9px;
  flex-wrap: wrap;
  color: var(--accent-text);
  font-size: 13px;
  font-weight: 800;
}

.cover-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 12px;
  background: var(--accent-soft);
}

.meta-separator {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.55;
}

.report-cover h2 {
  position: relative;
  z-index: 1;
  margin: 20px 0 0;
  max-width: 900px;
  font-size: clamp(26px, 4vw, 42px);
  line-height: 1.16;
}

.report-cover p {
  position: relative;
  z-index: 1;
  margin: 14px 0 0;
  max-width: 920px;
  color: var(--text-secondary);
  line-height: 1.7;
}

.report-section {
  margin-top: 30px;
}

.section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 14px;
}

.section-heading h2 {
  margin: 5px 0 0;
  font-size: clamp(21px, 3vw, 28px);
  line-height: 1.2;
}

.section-heading > span {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 700;
}

.highlight-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.highlight-card {
  display: flex;
  flex-direction: column;
  min-height: 238px;
  padding: 20px;
  color: var(--text-primary);
  text-decoration: none;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 20px;
  box-shadow: var(--card-shadow);
  transition: transform 180ms ease, box-shadow 180ms ease;
}

.highlight-card:hover,
.article-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--card-shadow-hover);
}

.highlight-index {
  margin-bottom: 23px;
  color: var(--accent-text);
  font-size: 12px;
  font-weight: 850;
  letter-spacing: 0.12em;
}

.highlight-card strong,
.article-card strong {
  font-size: 18px;
  line-height: 1.4;
}

.highlight-card p,
.article-card p {
  margin: 9px 0 0;
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  color: var(--text-secondary);
  font-size: 14px;
}

.highlight-card .item-source,
.article-card .item-source {
  margin-top: auto;
  padding-top: 17px;
  color: var(--accent-text);
  font-size: 13px;
  font-weight: 750;
}

.section-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  overflow-x: auto;
  scrollbar-width: none;
}

.section-tabs::-webkit-scrollbar {
  display: none;
}

.section-tab {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-height: 42px;
  padding: 0 14px;
  color: var(--text-secondary);
  background: var(--control-bg);
  border: 1px solid var(--card-border);
  border-radius: 14px;
  cursor: pointer;
  font-weight: 750;
}

.section-tab:hover,
.section-tab.active {
  color: var(--accent-text);
  background: var(--accent-soft);
  border-color: var(--accent-border);
}

.section-tab strong {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 23px;
  height: 22px;
  padding: 0 7px;
  border-radius: 999px;
  background: var(--card-bg);
  font-size: 11px;
}

.section-summary {
  margin: 0 0 12px;
  padding: 13px 15px;
  color: var(--text-secondary);
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  border-radius: 14px;
}

.article-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.article-card {
  display: flex;
  flex-direction: column;
  min-height: 240px;
  padding: 19px;
  color: var(--text-primary);
  text-decoration: none;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 18px;
  box-shadow: var(--card-shadow);
  transition: transform 180ms ease, box-shadow 180ms ease;
}

.article-topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 15px;
}

.article-topline time {
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 700;
}

.category-pill {
  display: inline-flex;
  align-items: center;
  min-height: 25px;
  padding: 0 9px;
  border-radius: 999px;
  color: var(--accent-text);
  background: var(--accent-soft);
  font-size: 11px;
  font-weight: 800;
}

.flash-list {
  overflow: hidden;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 18px;
  box-shadow: var(--card-shadow);
}

.flash-row {
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr) minmax(120px, auto) 16px;
  align-items: center;
  gap: 14px;
  min-height: 58px;
  padding: 12px 18px;
  color: var(--text-primary);
  text-decoration: none;
  border-bottom: 1px solid var(--card-border);
  transition: background 180ms ease;
}

.flash-row:last-child {
  border-bottom: 0;
}

.flash-row:hover {
  background: var(--card-bg-hover);
}

.flash-row time,
.flash-row > span {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 700;
}

.flash-row strong {
  font-size: 14px;
  line-height: 1.45;
}

.flash-row svg {
  color: var(--text-muted);
}

.attribution {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 5px;
  margin-top: 28px;
  color: var(--text-muted);
  font-size: 12px;
}

.attribution a {
  color: var(--accent-text);
  font-weight: 750;
  text-decoration: none;
}

.spinning {
  animation: spin 900ms linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 820px) {
  .highlight-grid,
  .article-grid {
    grid-template-columns: 1fr;
  }

  .highlight-card,
  .article-card {
    min-height: 0;
  }
}

@media (max-width: 640px) {
  .report-layout {
    padding-top: 78px;
  }

  .report-hero {
    align-items: flex-start;
    flex-direction: column;
  }

  .hero-actions {
    width: 100%;
  }

  .source-link,
  .refresh-button {
    justify-content: center;
    flex: 1;
  }

  .report-kinds {
    grid-template-columns: 1fr;
  }

  .report-kind {
    min-height: 54px;
  }

  .report-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .report-toolbar label {
    align-items: stretch;
    flex-direction: column;
  }

  .report-toolbar select {
    width: 100%;
    max-width: none;
  }

  .flash-row {
    grid-template-columns: 46px minmax(0, 1fr) 16px;
  }

  .flash-row > span {
    display: none;
  }
}
</style>
