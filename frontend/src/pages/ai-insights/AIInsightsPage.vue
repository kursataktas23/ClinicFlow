<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { aiInsightsService } from '@/services/ai-insights.service'
import StatCard from '@/components/common/StatCard.vue'
import type { AIDashboard, AIAlert } from '@/types/ai.types'
import { useToast } from 'primevue/usetoast'

const toast = useToast()
const isLoading = ref(true)
const dashboard = ref<AIDashboard | null>(null)
const alerts = ref<AIAlert[]>([])
const alertsLoading = ref(false)
const activeTab = ref<'overview' | 'alerts' | 'at-risk'>('overview')

onMounted(async () => {
  try {
    const [dashRes, alertsRes] = await Promise.all([
      aiInsightsService.getDashboard(),
      aiInsightsService.getAlerts({ limit: 10, status: 'open' }),
    ])
    dashboard.value = dashRes.data.data
    alerts.value = alertsRes.data.data || []
  } catch {
    toast.add({ severity: 'error', summary: 'Hata', detail: 'AI verileri yüklenemedi', life: 4000 })
  } finally {
    isLoading.value = false
  }
})

const sentimentData = computed(() => {
  if (!dashboard.value) return []
  const s = dashboard.value.sentiment_overview
  return [
    { label: 'Pozitif', count: s.positive, color: '#10b981', icon: 'pi pi-face-smile' },
    { label: 'Nötr', count: s.neutral, color: '#6b7280', icon: 'pi pi-minus-circle' },
    { label: 'Negatif', count: s.negative, color: '#f59e0b', icon: 'pi pi-face-frown' },
    { label: 'Kritik', count: s.critical, color: '#ef4444', icon: 'pi pi-exclamation-circle' },
  ]
})

const sentimentTotal = computed(() => {
  return sentimentData.value.reduce((sum, d) => sum + d.count, 0) || 1
})

const severityClass = (severity: string) => {
  const map: Record<string, string> = {
    critical: 'badge-danger',
    high: 'badge-warning',
    medium: 'badge-primary',
    low: 'badge-secondary',
  }
  return map[severity] || 'badge-secondary'
}

const statusLabel = (status: string) => {
  const map: Record<string, string> = {
    open: 'Açık',
    acknowledged: 'İnceleniyor',
    resolved: 'Çözüldü',
    dismissed: 'Reddedildi',
  }
  return map[status] || status
}

const statusClass = (status: string) => {
  const map: Record<string, string> = {
    open: 'badge-danger',
    acknowledged: 'badge-warning',
    resolved: 'badge-success',
    dismissed: 'badge-secondary',
  }
  return map[status] || 'badge-secondary'
}

const timeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins} dk önce`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} saat önce`
  const days = Math.floor(hours / 24)
  return `${days} gün önce`
}

const updateAlertStatus = async (alertId: string, status: string) => {
  try {
    await aiInsightsService.updateAlertStatus(alertId, status)
    const idx = alerts.value.findIndex((a) => a.id === alertId)
    if (idx !== -1 && alerts.value[idx]) {
      alerts.value[idx]!.status = status as AIAlert['status']
    }
    toast.add({
      severity: 'success',
      summary: 'Başarılı',
      detail: 'Alert durumu güncellendi',
      life: 3000,
    })
  } catch {
    toast.add({ severity: 'error', summary: 'Hata', detail: 'Durum güncellenemedi', life: 4000 })
  }
}

const stars = (rating: number) => '⭐'.repeat(rating) + '☆'.repeat(5 - rating)
</script>

<template>
  <div class="ai-page">
    <div class="page-header">
      <div>
        <h1>
          <i class="pi pi-sparkles" style="margin-right: 0.5rem; color: var(--primary)"></i>
          AI Insights
        </h1>
        <p class="page-subtitle">Yapay zeka destekli hasta geri bildirim analizi</p>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="stat-grid">
      <div v-for="i in 4" :key="i" class="card skeleton-card">
        <div class="skeleton skeleton-icon"></div>
        <div class="skeleton-body">
          <div class="skeleton skeleton-text-sm"></div>
          <div class="skeleton skeleton-text-lg"></div>
        </div>
      </div>
    </div>

    <template v-if="!isLoading && dashboard">
      <!-- Stats Row -->
      <div class="stat-grid">
        <StatCard
          title="Analiz Edilen"
          :value="dashboard.sentiment_overview.total_analyzed"
          icon="pi pi-microchip-ai"
          severity="primary"
        />
        <StatCard
          title="Riskli Hasta"
          :value="dashboard.sentiment_overview.at_risk"
          icon="pi pi-exclamation-triangle"
          severity="danger"
        />
        <StatCard
          title="Açık Alert"
          :value="dashboard.alerts.open"
          icon="pi pi-bell"
          severity="warning"
        />
        <StatCard
          title="Duygu Skoru"
          :value="dashboard.sentiment_overview.avg_sentiment_score?.toFixed(2) ?? '—'"
          icon="pi pi-chart-line"
          severity="success"
        />
      </div>

      <!-- Tab Navigation -->
      <div class="ai-tabs">
        <button
          class="ai-tab"
          :class="{ active: activeTab === 'overview' }"
          @click="activeTab = 'overview'"
        >
          <i class="pi pi-chart-pie"></i>
          Duygu Analizi
        </button>
        <button
          class="ai-tab"
          :class="{ active: activeTab === 'alerts' }"
          @click="activeTab = 'alerts'"
        >
          <i class="pi pi-bell"></i>
          Alertler
          <span v-if="dashboard.alerts.open > 0" class="tab-badge">{{ dashboard.alerts.open }}</span>
        </button>
        <button
          class="ai-tab"
          :class="{ active: activeTab === 'at-risk' }"
          @click="activeTab = 'at-risk'"
        >
          <i class="pi pi-exclamation-triangle"></i>
          Riskli Hastalar
        </button>
      </div>

      <!-- ===== Overview Tab ===== -->
      <div v-if="activeTab === 'overview'" class="tab-content">
        <div class="sentiment-grid">
          <!-- Donut Chart Card -->
          <div class="card sentiment-chart-card">
            <h3>Duygu Dağılımı</h3>
            <div class="donut-container">
              <svg viewBox="0 0 36 36" class="donut-chart">
                <circle
                  v-for="(item, idx) in sentimentData"
                  :key="idx"
                  class="donut-segment"
                  cx="18"
                  cy="18"
                  r="15.9155"
                  fill="none"
                  :stroke="item.color"
                  stroke-width="3.5"
                  :stroke-dasharray="`${(item.count / sentimentTotal) * 100} ${100 - (item.count / sentimentTotal) * 100}`"
                  :stroke-dashoffset="-sentimentData.slice(0, idx).reduce((acc, d) => acc + (d.count / sentimentTotal) * 100, 0) + 25"
                />
              </svg>
              <div class="donut-center">
                <span class="donut-total">{{ dashboard.sentiment_overview.total_analyzed }}</span>
                <span class="donut-label">toplam</span>
              </div>
            </div>
            <div class="sentiment-legend">
              <div v-for="item in sentimentData" :key="item.label" class="legend-item">
                <span class="legend-dot" :style="{ background: item.color }"></span>
                <span class="legend-label">{{ item.label }}</span>
                <span class="legend-count">{{ item.count }}</span>
              </div>
            </div>
          </div>

          <!-- Alert Summary Card -->
          <div class="card alert-summary-card">
            <h3>Alert Özeti</h3>
            <div class="alert-stats-grid">
              <div class="alert-stat">
                <span class="alert-stat-value" style="color: var(--danger)">{{ dashboard.alerts.critical }}</span>
                <span class="alert-stat-label">Kritik</span>
              </div>
              <div class="alert-stat">
                <span class="alert-stat-value" style="color: var(--warning)">{{ dashboard.alerts.high }}</span>
                <span class="alert-stat-label">Yüksek</span>
              </div>
              <div class="alert-stat">
                <span class="alert-stat-value" style="color: var(--primary)">{{ dashboard.alerts.open }}</span>
                <span class="alert-stat-label">Açık</span>
              </div>
              <div class="alert-stat">
                <span class="alert-stat-value" style="color: var(--success)">{{ dashboard.alerts.resolved }}</span>
                <span class="alert-stat-label">Çözülen</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ===== Alerts Tab ===== -->
      <div v-if="activeTab === 'alerts'" class="tab-content">
        <div v-if="alerts.length === 0" class="empty-state">
          <i class="pi pi-check-circle"></i>
          <p>Açık alert bulunmuyor. Her şey yolunda! 🎉</p>
        </div>
        <div v-else class="alerts-list">
          <div v-for="alert in alerts" :key="alert.id" class="card alert-card">
            <div class="alert-header">
              <div class="alert-title-row">
                <span :class="['badge', severityClass(alert.severity)]">
                  {{ alert.severity.toUpperCase() }}
                </span>
                <span class="alert-title">{{ alert.title }}</span>
              </div>
              <span :class="['badge', statusClass(alert.status)]">
                {{ statusLabel(alert.status) }}
              </span>
            </div>

            <div class="alert-body">
              <div class="alert-feedback-info">
                <span class="alert-rating">{{ stars(alert.rating) }}</span>
                <span class="alert-time">{{ timeAgo(alert.created_at) }}</span>
                <span v-if="alert.patient_name" class="alert-patient">
                  <i class="pi pi-user"></i>
                  <router-link :to="`/patients/${alert.patient_id}`">{{ alert.patient_name }}</router-link>
                </span>
              </div>
              <div v-if="alert.responses && alert.responses.length" class="alert-details">
                <details>
                  <summary>Anket Detayları</summary>
                  <div class="details-grid">
                    <div v-for="res in alert.responses" :key="res.question_text" class="details-item">
                      <span class="details-q">{{ res.question_text }}</span>
                      <span class="details-a">{{ res.answer_text || res.answer_value }}</span>
                    </div>
                  </div>
                </details>
              </div>
              <p class="alert-comment" v-if="alert.comment">"{{ alert.comment }}"</p>
              <p class="alert-description" v-if="alert.description">
                <i class="pi pi-microchip-ai"></i> {{ alert.description }}
              </p>
            </div>

            <div class="alert-actions" v-if="alert.status === 'open'">
              <button class="btn btn-sm btn-outline" @click="updateAlertStatus(alert.id, 'acknowledged')">
                <i class="pi pi-eye"></i> İncele
              </button>
              <button class="btn btn-sm btn-success" @click="updateAlertStatus(alert.id, 'resolved')">
                <i class="pi pi-check"></i> Çözüldü
              </button>
              <button class="btn btn-sm btn-ghost" @click="updateAlertStatus(alert.id, 'dismissed')">
                <i class="pi pi-times"></i> Reddet
              </button>
            </div>
            <div class="alert-actions" v-else-if="alert.status === 'acknowledged'">
              <button class="btn btn-sm btn-success" @click="updateAlertStatus(alert.id, 'resolved')">
                <i class="pi pi-check"></i> Çözüldü
              </button>
              <button class="btn btn-sm btn-ghost" @click="updateAlertStatus(alert.id, 'dismissed')">
                <i class="pi pi-times"></i> Reddet
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- ===== At-Risk Tab ===== -->
      <div v-if="activeTab === 'at-risk'" class="tab-content">
        <div v-if="!dashboard.at_risk_feedbacks.length" class="empty-state">
          <i class="pi pi-shield"></i>
          <p>Riskli hasta geri bildirimi bulunmuyor.</p>
        </div>
        <div v-else class="risk-list">
          <div v-for="fb in dashboard.at_risk_feedbacks" :key="fb.id" class="card risk-card">
            <div class="risk-header">
              <div>
                <span class="risk-rating">{{ stars(fb.rating) }}</span>
                <span :class="['badge', fb.sentiment === 'critical' ? 'badge-danger' : 'badge-warning']">
                  {{ fb.sentiment }}
                </span>
              </div>
              <span class="risk-time">{{ timeAgo(fb.created_at) }}</span>
            </div>

            <div v-if="fb.patient_name" class="risk-patient">
              <i class="pi pi-user"></i>
              <router-link :to="`/patients/${fb.patient_id}`">{{ fb.patient_name }}</router-link>
            </div>

            <p class="risk-comment" v-if="fb.comment">"{{ fb.comment }}"</p>

            <div class="risk-ai" v-if="fb.ai_summary">
              <div class="risk-ai-section">
                <span class="risk-ai-label"><i class="pi pi-microchip-ai"></i> AI Özet</span>
                <p>{{ fb.ai_summary }}</p>
              </div>
            </div>

            <div class="risk-tags" v-if="fb.ai_tags && fb.ai_tags.length">
              <span v-for="tag in fb.ai_tags" :key="tag" class="risk-tag">{{ tag }}</span>
            </div>

            <div class="risk-suggestion" v-if="fb.ai_suggested_response">
              <span class="risk-suggestion-label">💡 Önerilen Yanıt</span>
              <p class="risk-suggestion-text">"{{ fb.ai_suggested_response }}"</p>
            </div>

            <div v-if="fb.responses && fb.responses.length" class="risk-details">
              <details>
                <summary>Anket Detayları</summary>
                <div class="details-grid">
                  <div v-for="res in fb.responses" :key="res.question_text" class="details-item">
                    <span class="details-q">{{ res.question_text }}</span>
                    <span class="details-a">{{ res.answer_text || res.answer_value }}</span>
                  </div>
                </div>
              </details>
            </div>

            <div class="risk-meta">
              <span class="risk-survey"><i class="pi pi-list"></i> {{ fb.survey_title }}</span>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- No data -->
    <div v-if="!isLoading && !dashboard" class="empty-state">
      <i class="pi pi-microchip-ai"></i>
      <p>Henüz AI analizi yapılmamış. Hasta geri bildirimleri geldikçe burası dolar.</p>
    </div>
  </div>
</template>

<style scoped>
.ai-page {
  animation: countUp 0.4s ease-out;
}

.page-subtitle {
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  margin-top: 0.25rem;
}

/* Tabs */
.ai-tabs {
  display: flex;
  gap: 0.25rem;
  padding: 4px;
  background: var(--surface-ground);
  border-radius: var(--radius-lg);
  margin-bottom: 1.5rem;
  width: fit-content;
}

.ai-tab {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1.25rem;
  border: none;
  background: transparent;
  border-radius: var(--radius-md);
  font-family: var(--font-family);
  font-size: var(--font-size-sm);
  font-weight: 500;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all var(--transition-fast);
  position: relative;
}

.ai-tab:hover {
  color: var(--text-color);
  background: var(--surface-hover);
}

.ai-tab.active {
  background: var(--surface);
  color: var(--primary);
  box-shadow: var(--shadow-sm);
}

.tab-badge {
  background: var(--danger);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 9999px;
  min-width: 18px;
  text-align: center;
}

.tab-content {
  animation: countUp 0.3s ease-out;
}

/* Sentiment */
.sentiment-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
}

.sentiment-chart-card h3,
.alert-summary-card h3 {
  font-size: var(--font-size-lg);
  font-weight: 600;
  margin-bottom: 1.25rem;
}

.donut-container {
  position: relative;
  width: 180px;
  height: 180px;
  margin: 0 auto 1.25rem;
}

.donut-chart {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.donut-segment {
  transition: stroke-dasharray 0.6s ease;
}

.donut-center {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

.donut-total {
  display: block;
  font-size: var(--font-size-2xl);
  font-weight: 700;
  color: var(--text-color);
}

.donut-label {
  font-size: var(--font-size-xs);
  color: var(--text-secondary);
}

.sentiment-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: center;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--font-size-sm);
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.legend-count {
  font-weight: 600;
  color: var(--text-color);
}

.legend-label {
  color: var(--text-secondary);
}

/* Alert Stats */
.alert-stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.5rem;
}

.alert-stat {
  text-align: center;
  padding: 1rem;
  background: var(--surface-ground);
  border-radius: var(--radius-lg);
}

.alert-stat-value {
  display: block;
  font-size: var(--font-size-3xl);
  font-weight: 700;
}

.alert-stat-label {
  font-size: var(--font-size-xs);
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-top: 0.25rem;
}

/* Alert Cards */
.alerts-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.alert-card {
  padding: 1.25rem;
}

.alert-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.75rem;
}

.alert-title-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.alert-title {
  font-weight: 600;
  font-size: var(--font-size-sm);
}

.alert-body {
  margin-bottom: 0.75rem;
}

.alert-feedback-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}

.alert-rating {
  font-size: var(--font-size-sm);
}

.alert-time {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

.alert-comment {
  font-size: var(--font-size-sm);
  color: var(--text-color);
  font-style: italic;
  margin-bottom: 0.5rem;
  line-height: 1.5;
}

.alert-description {
  font-size: var(--font-size-sm);
  color: var(--primary);
  background: var(--primary-light);
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius-md);
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
}

.alert-actions {
  display: flex;
  gap: 0.5rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--surface-border);
}

.alert-patient, .risk-patient {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--primary);
  display: flex;
  align-items: center;
  gap: 4px;
}

.alert-patient a:hover, .risk-patient a:hover {
  text-decoration: underline;
}

.alert-details, .risk-details {
  margin-top: 0.75rem;
  background: var(--surface-ground);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.alert-details details, .risk-details details {
  padding: 0.5rem;
}

.alert-details summary, .risk-details summary {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--text-secondary);
  cursor: pointer;
  user-select: none;
}

.details-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.5rem;
  padding-top: 0.75rem;
  padding-bottom: 0.25rem;
}

.details-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  border-bottom: 1px solid var(--surface-border);
  padding-bottom: 4px;
}

.details-item:last-child {
  border-bottom: none;
}

.details-q {
  font-size: 11px;
  color: var(--text-muted);
}

.details-a {
  font-size: var(--font-size-sm);
  font-weight: 500;
  color: var(--text-color);
}

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5rem 1rem;
  border-radius: var(--radius-md);
  font-family: var(--font-family);
  font-size: var(--font-size-xs);
  font-weight: 500;
  cursor: pointer;
  border: 1px solid var(--surface-border);
  background: var(--surface);
  color: var(--text-color);
  transition: all var(--transition-fast);
}

.btn:hover {
  background: var(--surface-hover);
  box-shadow: var(--shadow-sm);
}

.btn-sm {
  padding: 0.375rem 0.75rem;
}

.btn-outline {
  border-color: var(--primary);
  color: var(--primary);
}

.btn-outline:hover {
  background: var(--primary-light);
}

.btn-success {
  background: var(--success);
  color: #fff;
  border-color: var(--success);
}

.btn-success:hover {
  opacity: 0.9;
}

.btn-ghost {
  background: transparent;
  border-color: transparent;
  color: var(--text-muted);
}

.btn-ghost:hover {
  color: var(--text-secondary);
  background: var(--surface-ground);
}

/* Risk Cards */
.risk-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.risk-card {
  padding: 1.25rem;
}

.risk-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.75rem;
}

.risk-header > div {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.risk-time {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

.risk-comment {
  font-size: var(--font-size-sm);
  color: var(--text-color);
  font-style: italic;
  margin-bottom: 0.75rem;
  line-height: 1.5;
}

.risk-ai {
  background: var(--primary-light);
  border-radius: var(--radius-md);
  padding: 0.75rem 1rem;
  margin-bottom: 0.75rem;
}

.risk-ai-label {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--primary);
  text-transform: uppercase;
  letter-spacing: 0.03em;
  display: flex;
  align-items: center;
  gap: 0.375rem;
  margin-bottom: 0.375rem;
}

.risk-ai p {
  font-size: var(--font-size-sm);
  color: var(--text-color);
  margin: 0;
}

.risk-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin-bottom: 0.75rem;
}

.risk-tag {
  display: inline-block;
  background: var(--primary-100);
  color: var(--primary-700);
  padding: 2px 10px;
  border-radius: 9999px;
  font-size: var(--font-size-xs);
  font-weight: 500;
}

.risk-suggestion {
  background: #f0fdf4;
  border-radius: var(--radius-md);
  padding: 0.75rem 1rem;
  margin-bottom: 0.75rem;
}

html.dark .risk-suggestion {
  background: #064e3b;
}

.risk-suggestion-label {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: #166534;
  margin-bottom: 0.375rem;
  display: block;
}

html.dark .risk-suggestion-label {
  color: #34d399;
}

.risk-suggestion-text {
  font-size: var(--font-size-sm);
  color: #14532d;
  font-style: italic;
  margin: 0;
}

html.dark .risk-suggestion-text {
  color: #a7f3d0;
}

.risk-meta {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.risk-survey i {
  margin-right: 0.25rem;
}

/* Empty */
.empty-state {
  text-align: center;
  padding: 3rem 1rem;
  color: var(--text-muted);
}

.empty-state i {
  font-size: 2.5rem;
  margin-bottom: 0.75rem;
  display: block;
  opacity: 0.5;
}

.empty-state p {
  font-size: var(--font-size-sm);
}

/* Skeleton */
.skeleton-card {
  display: flex;
  gap: 1rem;
  padding: 1.25rem;
}

.skeleton {
  background: linear-gradient(90deg, var(--surface-ground) 25%, var(--surface-hover) 50%, var(--surface-ground) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: var(--radius-sm);
}

.skeleton-icon {
  width: 44px;
  height: 44px;
  border-radius: var(--radius-lg);
  flex-shrink: 0;
}

.skeleton-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.skeleton-text-sm { height: 12px; width: 60%; }
.skeleton-text-lg { height: 24px; width: 40%; }

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

/* Responsive */
@media (max-width: 768px) {
  .sentiment-grid {
    grid-template-columns: 1fr;
  }
  .ai-tabs {
    width: 100%;
    overflow-x: auto;
  }
  .alert-stats-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 0.75rem;
  }
}
</style>
