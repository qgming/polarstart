<script setup lang="ts">
import { computed, watch } from 'vue'
import {
  AlertCircle,
  ChevronRight,
  Clock3,
  ExternalLink,
  FileText,
  Flame,
  Radio,
  RefreshCw,
  Sparkles
} from '@lucide/vue'
import { AIHOT_WEBSITE_URL, type HotTopic } from '@/api/aihot'
import { useAihotStore } from '@/stores/content'

const aihotStore = useAihotStore()

const selectedTopic = computed<HotTopic | null>(() => {
  return aihotStore.hotTopics.find((topic) => topic.storyPublicId === aihotStore.selectedStoryPublicId)
    ?? aihotStore.hotTopics[0]
    ?? null
})

const latestUpdate = computed(() => {
  const values = aihotStore.hotTopics.map((topic) => topic.latestAt).sort()
  return values.at(-1) ?? ''
})

const totalSourceMentions = computed(() => {
  return aihotStore.hotTopics.reduce((total, topic) => total + topic.sourceCount, 0)
})

const storyReports = computed(() => aihotStore.story?.reports.slice(0, 8) ?? [])

const formatDateTime = (value: string) => {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}

const selectStory = async (topic: HotTopic) => {
  if (!topic.storyPublicId) return
  await aihotStore.loadStory(topic.storyPublicId)
}

const refreshTopics = async () => {
  await aihotStore.loadHotTopics(true)
  const firstStory = aihotStore.hotTopics.find((topic) => topic.storyPublicId)
  if (firstStory?.storyPublicId) {
    await aihotStore.loadStory(firstStory.storyPublicId, true)
  }
}

watch(
  () => aihotStore.hotTopics,
  (topics) => {
    if (!topics.length) return

    const firstStory = topics.find((topic) => topic.storyPublicId)
    if (firstStory?.storyPublicId && !aihotStore.selectedStoryPublicId) {
      void aihotStore.loadStory(firstStory.storyPublicId)
    }
  },
  { immediate: true }
)
</script>

<template>
  <main class="hot-topics-shell">
    <section class="hot-topics-layout">
      <header class="topics-hero">
        <div class="hero-copy">
          <span class="eyebrow"><Flame :size="14" :stroke-width="2.35" />AIHOT Top 10</span>
          <h1>AI 热榜</h1>
          <p>按多来源覆盖与讨论热度聚合，快速找到此刻最值得关注的 AI 事件。</p>
        </div>

        <div class="hero-actions">
          <a class="source-link" :href="AIHOT_WEBSITE_URL" target="_blank" rel="noopener noreferrer">
            <Sparkles :size="16" :stroke-width="2.3" />
            <span>AIHOT</span>
            <ExternalLink :size="13" :stroke-width="2.3" />
          </a>

          <button class="refresh-button" type="button" :disabled="aihotStore.hotTopicsLoading" @click="refreshTopics">
            <RefreshCw :class="{ spinning: aihotStore.hotTopicsLoading }" :size="16" :stroke-width="2.3" />
            <span>刷新</span>
          </button>
        </div>
      </header>

      <section v-if="aihotStore.hotTopics.length" class="hot-summary" aria-label="热榜概况">
        <div>
          <span>当前上榜</span>
          <strong>{{ aihotStore.hotTopics.length }}</strong>
          <small>条事件</small>
        </div>
        <div>
          <span>来源覆盖</span>
          <strong>{{ totalSourceMentions }}</strong>
          <small>次提及</small>
        </div>
        <div>
          <span>最近更新</span>
          <strong class="summary-time">{{ latestUpdate ? formatDateTime(latestUpdate) : '—' }}</strong>
        </div>
      </section>

      <div v-if="aihotStore.hotTopicsErrorMessage" class="state-card error-card">
        <AlertCircle :size="18" :stroke-width="2.3" />
        <span>{{ aihotStore.hotTopicsErrorMessage }}</span>
      </div>

      <div v-else-if="aihotStore.hotTopicsLoading && !aihotStore.hotTopicsLoaded" class="state-card">
        <RefreshCw class="spinning" :size="18" :stroke-width="2.3" />
        <span>正在读取 AIHOT 热榜</span>
      </div>

      <div v-else-if="!aihotStore.hotTopics.length" class="state-card">
        <Radio :size="18" :stroke-width="2.3" />
        <span>当前暂时没有上榜事件</span>
      </div>

      <div v-else class="topics-grid">
        <section class="rank-list" aria-label="AI 热榜排名">
          <article
            v-for="topic in aihotStore.hotTopics"
            :key="topic.id"
            class="rank-card"
            :class="{
              selected: selectedTopic?.id === topic.id,
              featured: topic.rank === 1
            }"
          >
            <button
              class="rank-button"
              type="button"
              :disabled="!topic.storyPublicId || aihotStore.storyLoading"
              :aria-pressed="selectedTopic?.id === topic.id"
              @click="selectStory(topic)"
            >
              <span class="rank-number">{{ String(topic.rank).padStart(2, '0') }}</span>

              <span class="rank-content">
                <span class="rank-kicker">
                  <span>{{ topic.sourceCount }} 家来源</span>
                  <span>{{ topic.signalCount }} 条信号</span>
                  <time :datetime="topic.latestAt">{{ formatDateTime(topic.latestAt) }}</time>
                </span>
                <strong>{{ topic.title }}</strong>
                <span class="source-row">
                  <span v-for="source in topic.sourceNames.slice(0, 3)" :key="source">{{ source }}</span>
                  <span v-if="topic.sourceNames.length > 3">+{{ topic.sourceNames.length - 3 }}</span>
                </span>
              </span>

              <ChevronRight class="rank-arrow" :size="18" :stroke-width="2.3" aria-hidden="true" />
            </button>
          </article>
        </section>

        <aside class="story-panel" aria-live="polite">
          <div v-if="aihotStore.storyLoading && !aihotStore.story" class="story-loading">
            <RefreshCw class="spinning" :size="20" :stroke-width="2.3" />
            <span>正在整理事件脉络</span>
          </div>

          <div v-else-if="aihotStore.storyErrorMessage" class="story-error">
            <AlertCircle :size="18" :stroke-width="2.3" />
            <strong>事件详情暂时不可用</strong>
            <p>{{ aihotStore.storyErrorMessage }}</p>
            <a
              v-if="selectedTopic"
              :href="selectedTopic.links.original"
              target="_blank"
              rel="noopener noreferrer"
            >
              阅读原始报道
              <ExternalLink :size="13" />
            </a>
          </div>

          <template v-else-if="aihotStore.story">
            <div class="story-status-row">
              <span class="story-rank">
                <Flame :size="14" :stroke-width="2.3" />
                热榜第 {{ selectedTopic?.rank ?? '—' }} 位
              </span>
              <span class="story-status" :class="aihotStore.story.status">
                {{ aihotStore.story.status === 'active' ? '持续发酵' : '已有定论' }}
              </span>
            </div>

            <h2>{{ aihotStore.story.title }}</h2>
            <p class="story-digest">
              {{ aihotStore.story.digest ?? aihotStore.story.latest }}
            </p>

            <div class="story-metrics">
              <div><strong>{{ aihotStore.story.sourceCount }}</strong><span>来源</span></div>
              <div><strong>{{ aihotStore.story.reportCount }}</strong><span>报道</span></div>
              <div><strong>{{ formatDateTime(aihotStore.story.latestAt) }}</strong><span>最新进展</span></div>
            </div>

            <div class="timeline-heading">
              <div>
                <span><Clock3 :size="13" />事件时间线</span>
                <strong>最新报道</strong>
              </div>
              <span>{{ aihotStore.story.reportCount }} 条</span>
            </div>

            <div class="story-timeline">
              <a
                v-for="report in storyReports"
                :key="report.id"
                :href="report.links.original ?? report.links.aihot"
                target="_blank"
                rel="noopener noreferrer"
              >
                <time :datetime="report.publishedAt">{{ formatDateTime(report.publishedAt) }}</time>
                <div>
                  <h3>{{ report.title }}</h3>
                  <p v-if="report.summary">{{ report.summary }}</p>
                  <span>
                    {{ report.source.name }}
                    <b v-if="report.source.firstParty">官方信源</b>
                  </span>
                </div>
              </a>
            </div>

            <div class="story-actions">
              <a :href="aihotStore.story.links.aihot" target="_blank" rel="noopener noreferrer">
                <FileText :size="14" />
                查看完整事件
              </a>
              <a
                v-if="selectedTopic"
                :href="selectedTopic.links.original"
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink :size="14" />
                原始报道
              </a>
            </div>
          </template>

          <div v-else-if="selectedTopic" class="story-fallback">
            <span class="story-rank">
              <Flame :size="14" :stroke-width="2.3" />
              热榜第 {{ selectedTopic.rank }} 位
            </span>
            <h2>{{ selectedTopic.title }}</h2>
            <p>该热点暂未生成事件时间线，可以先阅读原始报道。</p>
            <a :href="selectedTopic.links.original" target="_blank" rel="noopener noreferrer">
              阅读原文
              <ExternalLink :size="13" />
            </a>
          </div>
        </aside>
      </div>

      <footer class="attribution">
        <span>热榜数据由</span>
        <a :href="AIHOT_WEBSITE_URL" target="_blank" rel="noopener noreferrer">AIHOT</a>
        <span>提供</span>
        <a href="https://aihot.news/terms" target="_blank" rel="noopener noreferrer">使用规则</a>
      </footer>
    </section>
  </main>
</template>

<style scoped>
.hot-topics-shell {
  min-height: 100vh;
  background:
    radial-gradient(circle at 82% 3%, rgba(255, 112, 84, 0.1), transparent 26rem),
    var(--app-bg);
  color: var(--text-primary);
}

.hot-topics-layout {
  width: min(100%, 1160px);
  margin: 0 auto;
  padding: 92px clamp(16px, 4vw, 28px) 56px;
}

.topics-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 20px;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--accent-text);
  font-size: 12px;
  font-weight: 850;
  letter-spacing: 0.08em;
}

.hero-copy h1 {
  margin: 7px 0 0;
  font-size: clamp(30px, 4vw, 46px);
  line-height: 1.08;
}

.hero-copy p {
  max-width: 690px;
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
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  cursor: pointer;
}

.refresh-button:disabled {
  cursor: wait;
  opacity: 0.72;
}

.hot-summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-bottom: 14px;
  padding: 14px 18px;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 18px;
  box-shadow: var(--card-shadow);
}

.hot-summary > div {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  padding: 0 18px;
  border-right: 1px solid var(--card-border);
}

.hot-summary > div:first-child {
  padding-left: 0;
}

.hot-summary > div:last-child {
  padding-right: 0;
  border-right: 0;
}

.hot-summary span,
.hot-summary small {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 700;
}

.hot-summary strong {
  font-size: 24px;
  line-height: 1;
}

.hot-summary .summary-time {
  overflow: hidden;
  font-size: 15px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.state-card {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 72px;
  padding: 0 20px;
  color: var(--text-secondary);
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 22px;
  box-shadow: var(--card-shadow);
}

.error-card {
  color: #dc2626;
}

.topics-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(360px, 0.92fr);
  align-items: start;
  gap: 14px;
}

.rank-list {
  display: grid;
  gap: 9px;
}

.rank-card {
  overflow: hidden;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 18px;
  box-shadow: var(--card-shadow);
  transition: border-color 180ms ease, box-shadow 180ms ease;
}

.rank-card:hover,
.rank-card.selected {
  border-color: var(--accent-border);
  box-shadow: var(--card-shadow-hover);
}

.rank-card.featured {
  background:
    linear-gradient(110deg, var(--accent-soft), transparent 58%),
    var(--card-bg);
}

.rank-button {
  width: 100%;
  display: grid;
  grid-template-columns: 50px minmax(0, 1fr) 20px;
  align-items: center;
  gap: 13px;
  min-height: 98px;
  padding: 14px 16px;
  color: inherit;
  text-align: left;
  background: transparent;
  border: 0;
  cursor: pointer;
}

.rank-button:disabled {
  cursor: default;
}

.rank-number {
  align-self: start;
  padding-top: 2px;
  color: var(--text-muted);
  font-size: 19px;
  font-weight: 900;
  letter-spacing: -0.04em;
}

.featured .rank-number,
.selected .rank-number {
  color: var(--accent-text);
}

.rank-content {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.rank-kicker {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 700;
}

.rank-kicker > * + *::before {
  content: '·';
  margin-right: 8px;
}

.rank-content > strong {
  margin-top: 8px;
  font-size: 16px;
  line-height: 1.4;
}

.source-row {
  display: flex;
  gap: 5px;
  min-width: 0;
  margin-top: 10px;
  overflow: hidden;
}

.source-row > span {
  flex: 0 0 auto;
  max-width: 175px;
  overflow: hidden;
  padding: 3px 7px;
  color: var(--text-secondary);
  background: var(--control-bg);
  border: 1px solid var(--card-border);
  border-radius: 999px;
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rank-arrow {
  color: var(--text-muted);
}

.story-panel {
  position: sticky;
  top: 68px;
  min-height: 480px;
  overflow: hidden;
  padding: clamp(20px, 3vw, 28px);
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 22px;
  box-shadow: var(--card-shadow);
}

.story-loading {
  min-height: 420px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--text-secondary);
}

.story-error,
.story-fallback {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.story-error {
  gap: 8px;
  min-height: 420px;
  color: #dc2626;
}

.story-error p,
.story-fallback p {
  color: var(--text-secondary);
}

.story-error a,
.story-fallback a {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-top: 8px;
  color: var(--accent-text);
  font-weight: 750;
  text-decoration: none;
}

.story-status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.story-rank,
.story-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  padding: 0 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 800;
}

.story-rank {
  color: var(--accent-text);
  background: var(--accent-soft);
}

.story-status {
  color: #f97316;
  background: rgba(249, 115, 22, 0.12);
}

.story-status.settled {
  color: #16a34a;
  background: rgba(22, 163, 74, 0.12);
}

.story-panel > h2,
.story-fallback h2 {
  margin: 20px 0 0;
  font-size: clamp(23px, 3vw, 32px);
  line-height: 1.22;
}

.story-digest {
  margin: 13px 0 0;
  color: var(--text-secondary);
  line-height: 1.68;
}

.story-metrics {
  display: grid;
  grid-template-columns: 0.6fr 0.6fr 1.4fr;
  gap: 8px;
  margin-top: 18px;
}

.story-metrics > div {
  min-width: 0;
  padding: 10px;
  background: var(--control-bg);
  border: 1px solid var(--card-border);
  border-radius: 12px;
}

.story-metrics strong,
.story-metrics span {
  display: block;
}

.story-metrics strong {
  overflow: hidden;
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.story-metrics span {
  margin-top: 3px;
  color: var(--text-muted);
  font-size: 10px;
}

.timeline-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-top: 24px;
  padding-bottom: 9px;
  border-bottom: 1px solid var(--card-border);
}

.timeline-heading > div span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--accent-text);
  font-size: 11px;
  font-weight: 800;
}

.timeline-heading strong {
  display: block;
  margin-top: 4px;
}

.timeline-heading > span {
  color: var(--text-muted);
  font-size: 11px;
}

.story-timeline {
  max-height: 470px;
  overflow-y: auto;
  scrollbar-width: thin;
}

.story-timeline > a {
  display: grid;
  grid-template-columns: 78px minmax(0, 1fr);
  gap: 12px;
  padding: 14px 2px;
  color: var(--text-primary);
  text-decoration: none;
  border-bottom: 1px solid var(--card-border);
}

.story-timeline > a:last-child {
  border-bottom: 0;
}

.story-timeline time {
  color: var(--text-muted);
  font-size: 10px;
  font-weight: 700;
}

.story-timeline h3 {
  margin: 0;
  font-size: 13px;
  line-height: 1.45;
}

.story-timeline p {
  margin: 6px 0 0;
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  color: var(--text-secondary);
  font-size: 11px;
}

.story-timeline div > span {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 7px;
  color: var(--text-muted);
  font-size: 10px;
}

.story-timeline b {
  padding: 2px 5px;
  color: var(--accent-text);
  background: var(--accent-soft);
  border-radius: 999px;
  font-size: 9px;
}

.story-actions {
  display: flex;
  gap: 8px;
  margin-top: 16px;
}

.story-actions a {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 10px;
  color: var(--accent-text);
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  border-radius: 11px;
  font-size: 12px;
  font-weight: 750;
  text-decoration: none;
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

@media (max-width: 900px) {
  .topics-grid {
    grid-template-columns: 1fr;
  }

  .story-panel {
    position: static;
    min-height: 0;
  }

  .story-loading,
  .story-error {
    min-height: 260px;
  }
}

@media (max-width: 640px) {
  .hot-topics-layout {
    padding-top: 78px;
  }

  .topics-hero {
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

  .hot-summary {
    grid-template-columns: 1fr 1fr;
  }

  .hot-summary > div {
    padding: 7px 12px;
  }

  .hot-summary > div:nth-child(2) {
    border-right: 0;
  }

  .hot-summary > div:last-child {
    grid-column: 1 / -1;
    margin-top: 7px;
    padding: 10px 0 0;
    border-top: 1px solid var(--card-border);
  }

  .rank-button {
    grid-template-columns: 40px minmax(0, 1fr) 16px;
    gap: 9px;
    min-height: 92px;
    padding: 13px 12px;
  }

  .rank-number {
    font-size: 16px;
  }

  .source-row > span:nth-child(n + 3) {
    display: none;
  }

  .story-panel {
    padding: 18px;
  }

  .story-metrics {
    grid-template-columns: 1fr 1fr;
  }

  .story-metrics > div:last-child {
    grid-column: 1 / -1;
  }

  .story-timeline > a {
    grid-template-columns: 64px minmax(0, 1fr);
    gap: 9px;
  }
}
</style>
