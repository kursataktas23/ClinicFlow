<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import { useClinicStore } from '@/stores/clinic.store'
import { useSurveyStore } from '@/stores/survey.store'
import { dashboardService } from '@/services/dashboard.service'
import type { ClinicDashboard } from '@/types/dashboard.types'
import StatCard from '@/components/common/StatCard.vue'
import Tag from 'primevue/tag'
import Button from 'primevue/button'
import { ROLES, SUBSCRIPTION_LABELS, SUBSCRIPTION_SEVERITY } from '@/utils/constants'

const authStore = useAuthStore()
const clinicStore = useClinicStore()
const surveyStore = useSurveyStore()
const isLoading = ref(true)
const dashboard = ref<ClinicDashboard | null>(null)

onMounted(async () => {
  try {
    const role = authStore.userRole
    if (role === ROLES.CLINIC_ADMIN || role === ROLES.DOCTOR) {
      await Promise.all([clinicStore.fetchClinic(), surveyStore.fetchSurveys(1, 100)])
    }
    if (role === ROLES.CLINIC_ADMIN || role === ROLES.DOCTOR) {
      try {
        const { data: res } = await dashboardService.getClinicDashboard()
        dashboard.value = res.data
      } catch { /* ignore — dashboard data is optional */ }
    }
  } finally {
    isLoading.value = false
  }
})

const greeting = (() => {
  const h = new Date().getHours()
  if (h < 12) return 'Günaydın'
  if (h < 18) return 'İyi günler'
  return 'İyi akşamlar'
})()

// Health Score color
function scoreColor(score: number) {
  if (score >= 80) return '#22c55e'
  if (score >= 60) return '#eab308'
  if (score >= 40) return '#f97316'
  return '#ef4444'
}

function scoreLabel(score: number) {
  if (score >= 80) return 'Mükemmel'
  if (score >= 60) return 'İyi'
  if (score >= 40) return 'Dikkat'
  return 'Kritik'
}

// Heatmap helpers
const dayLabels = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt']
const heatmapMax = computed(() => {
  if (!dashboard.value?.heatmap.length) return 1
  return Math.max(...dashboard.value.heatmap.map(c => c.count), 1)
})

function getHeatmapValue(day: number, hour: number): number {
  if (!dashboard.value) return 0
  const cell = dashboard.value.heatmap.find(c => c.day_of_week === day && c.hour === hour)
  return cell?.count || 0
}

function heatmapColor(count: number) {
  if (count === 0) return 'var(--surface-ground)'
  const intensity = Math.min(count / heatmapMax.value, 1)
  const alpha = 0.15 + intensity * 0.85
  return `rgba(99, 102, 241, ${alpha})`
}

function sentimentSeverity(s: string): string {
  if (s === 'critical') return 'danger'
  if (s === 'negative') return 'warn'
  if (s === 'positive') return 'success'
  return 'secondary'
}

function ratingStars(r: number): string {
  return '★'.repeat(r) + '☆'.repeat(5 - r)
}

function timeAgo(d: string): string {
  const diff = Date.now() - new Date(d).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Az önce'
  if (mins < 60) return `${mins}dk önce`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}sa önce`
  const days = Math.floor(hours / 24)
  return `${days}g önce`
}

function severityIcon(s: string): string {
  if (s === 'critical') return 'pi pi-exclamation-circle'
  if (s === 'high') return 'pi pi-exclamation-triangle'
  return 'pi pi-info-circle'
}

function sentPercent(key: string): string {
  if (!dashboard.value) return '0%'
  const d = dashboard.value.sentiment
  const total = (d.positive || 0) + (d.neutral || 0) + (d.negative || 0) + (d.critical || 0)
  if (total === 0) return '0%'
  return (((d as any)[key] / total) * 100).toFixed(0) + '%'
}
</script>

<template>
  <div class="dashboard-page">
    <div class="page-header">
      <div>
        <h1>{{ greeting }} 👋</h1>
        <p class="page-subtitle">{{ clinicStore.clinic?.name || authStore.user?.email }}</p>
      </div>
    </div>

    <!-- Loading skeleton -->
    <div v-if="isLoading" class="stat-grid">
      <div v-for="i in 4" :key="i" class="card skeleton-card">
        <div class="skeleton skeleton-icon"></div>
        <div class="skeleton-body">
          <div class="skeleton skeleton-text-sm"></div>
          <div class="skeleton skeleton-text-lg"></div>
        </div>
      </div>
    </div>

    <!-- clinic_admin & doctor dashboard -->
    <template v-if="!isLoading && (authStore.isClinicAdmin || authStore.isDoctor)">
      <!-- Subscription warning banners -->
      <div v-if="clinicStore.clinic?.subscription_status === 'inactive'" class="alert-banner alert-warning">
        <i class="pi pi-info-circle"></i>
        <span>Platformu kullanmak için abonelik başlatmanız gerekmektedir.</span>
        <router-link to="/billing" class="alert-action">Abone Ol →</router-link>
      </div>
      <div v-if="clinicStore.clinic?.subscription_status === 'past_due'" class="alert-banner alert-orange">
        <i class="pi pi-exclamation-triangle"></i>
        <span>Ödemeniz gecikmiş. Lütfen ödeme bilgilerinizi güncelleyin.</span>
        <router-link to="/billing" class="alert-action">Ödeme Yap →</router-link>
      </div>

      <!-- Pulse Dashboard (if data loaded) -->
      <template v-if="dashboard">
        <!-- Health Score + Key Stats Row -->
        <div class="pulse-grid">
          <!-- Health Score Gauge -->
          <div class="health-gauge card-elevated">
            <h3>{{ authStore.isDoctor ? 'Kişisel Sağlık Skoru' : 'Klinik Sağlık Skoru' }}</h3>
            <div class="gauge-circle">
              <svg viewBox="0 0 120 120" class="gauge-svg">
                <circle cx="60" cy="60" r="50" fill="none" stroke="var(--surface-ground)" stroke-width="10" />
                <circle
                  cx="60" cy="60" r="50" fill="none"
                  :stroke="scoreColor(dashboard.health_score.score)"
                  stroke-width="10"
                  stroke-linecap="round"
                  :stroke-dasharray="`${dashboard.health_score.score * 3.14} 314`"
                  transform="rotate(-90 60 60)"
                  class="gauge-arc"
                />
              </svg>
              <div class="gauge-value">
                <span class="gauge-number">{{ dashboard.health_score.score }}</span>
                <span class="gauge-label">{{ scoreLabel(dashboard.health_score.score) }}</span>
              </div>
            </div>
            <div class="health-components">
              <div class="hc-item">
                <span class="hc-label">Puan</span>
                <div class="hc-bar"><div class="hc-fill" :style="{ width: dashboard.health_score.components.rating + '%', background: '#6366f1' }"></div></div>
                <span class="hc-val">{{ dashboard.health_score.components.rating }}</span>
              </div>
              <div class="hc-item">
                <span class="hc-label">Trend</span>
                <div class="hc-bar"><div class="hc-fill" :style="{ width: dashboard.health_score.components.trend + '%', background: '#8b5cf6' }"></div></div>
                <span class="hc-val">{{ dashboard.health_score.components.trend }}</span>
              </div>
              <div class="hc-item">
                <span class="hc-label">Duygu</span>
                <div class="hc-bar"><div class="hc-fill" :style="{ width: dashboard.health_score.components.sentiment + '%', background: '#a855f7' }"></div></div>
                <span class="hc-val">{{ dashboard.health_score.components.sentiment }}</span>
              </div>
              <div class="hc-item">
                <span class="hc-label">Sadakat</span>
                <div class="hc-bar"><div class="hc-fill" :style="{ width: dashboard.health_score.components.retention + '%', background: '#c084fc' }"></div></div>
                <span class="hc-val">{{ dashboard.health_score.components.retention }}</span>
              </div>
            </div>
          </div>

          <!-- Key Stats -->
          <div class="key-stats">
            <StatCard
              title="Toplam Geri Bildirim"
              :value="dashboard.stats.total_feedbacks"
              icon="pi pi-comments"
              severity="primary"
            />
            <StatCard
              title="Ort. Puan (30g)"
              :value="dashboard.stats.avg_30d_rating ? Number(dashboard.stats.avg_30d_rating).toFixed(1) : '—'"
              icon="pi pi-star-fill"
              severity="success"
            />
            <StatCard
              title="Hasta Sayısı"
              :value="dashboard.stats.total_patients"
              icon="pi pi-users"
              severity="primary"
            />
            <StatCard
              title="Yüksek Riskli"
              :value="dashboard.churn_overview.high_risk"
              icon="pi pi-exclamation-triangle"
              :severity="dashboard.churn_overview.high_risk > 0 ? 'danger' : 'success'"
            />
          </div>
        </div>

        <!-- Second Row: Sentiment + Churn Radar + Action Center -->
        <div class="insight-grid">
          <!-- Sentiment Distribution -->
          <div class="sentiment-card card-elevated">
            <h3><i class="pi pi-chart-pie"></i> Duygu Dağılımı (30g)</h3>
            <div class="sentiment-bars">
              <div class="sent-row">
                <span class="sent-label">😊 Pozitif</span>
                <div class="sent-bar"><div class="sent-fill sent-positive" :style="{ width: sentPercent('positive') }"></div></div>
                <span class="sent-count">{{ dashboard.sentiment.positive }}</span>
              </div>
              <div class="sent-row">
                <span class="sent-label">😐 Nötr</span>
                <div class="sent-bar"><div class="sent-fill sent-neutral" :style="{ width: sentPercent('neutral') }"></div></div>
                <span class="sent-count">{{ dashboard.sentiment.neutral }}</span>
              </div>
              <div class="sent-row">
                <span class="sent-label">😟 Negatif</span>
                <div class="sent-bar"><div class="sent-fill sent-negative" :style="{ width: sentPercent('negative') }"></div></div>
                <span class="sent-count">{{ dashboard.sentiment.negative }}</span>
              </div>
              <div class="sent-row">
                <span class="sent-label">🚨 Kritik</span>
                <div class="sent-bar"><div class="sent-fill sent-critical" :style="{ width: sentPercent('critical') }"></div></div>
                <span class="sent-count">{{ dashboard.sentiment.critical }}</span>
              </div>
            </div>
          </div>

          <!-- Churn Radar -->
          <div class="churn-card card-elevated">
            <h3><i class="pi pi-shield"></i> Hasta Sadakat Radarı</h3>
            <div class="churn-rings">
              <div class="churn-ring ring-safe">
                <span class="ring-num">{{ dashboard.churn_overview.low_risk }}</span>
                <span class="ring-label">Düşük</span>
              </div>
              <div class="churn-ring ring-warn">
                <span class="ring-num">{{ dashboard.churn_overview.medium_risk }}</span>
                <span class="ring-label">Orta</span>
              </div>
              <div class="churn-ring ring-danger">
                <span class="ring-num">{{ dashboard.churn_overview.high_risk }}</span>
                <span class="ring-label">Yüksek</span>
              </div>
            </div>
            <router-link to="/patients" class="view-all-link">Tüm Hastaları Gör →</router-link>
          </div>

          <!-- Action Center -->
          <div class="action-card card-elevated">
            <h3><i class="pi pi-bolt"></i> Aksiyon Merkezi</h3>
            <div v-if="dashboard.pending_actions.length === 0" class="empty-actions">
              <i class="pi pi-check-circle"></i>
              <p>Bekleyen aksiyon yok ✨</p>
            </div>
            <div v-else class="action-list">
              <div v-for="action in dashboard.pending_actions" :key="action.id" class="action-item">
                <i :class="severityIcon(action.severity)" :style="{ color: action.severity === 'critical' ? 'var(--danger)' : 'var(--warning)' }"></i>
                <div class="action-content">
                  <p class="action-desc">{{ action.description }}</p>
                  <div class="action-meta">
                    <span v-if="action.patient_name" class="action-patient">
                      <i class="pi pi-user"></i>
                      <router-link :to="`/patients/${action.patient_id}`">{{ action.patient_name }}</router-link>
                    </span>
                    <span class="action-time">{{ timeAgo(action.created_at) }}</span>
                  </div>
                </div>
              </div>
            </div>
            <router-link to="/ai-insights" class="view-all-link">Tüm Alertleri Gör →</router-link>
          </div>
        </div>

        <!-- Question Analysis Row -->
        <div v-if="dashboard.question_breakdown.length > 0" class="question-analysis card-elevated mb-6">
          <h3><i class="pi pi-list"></i> Detaylı Soru Analizi</h3>
          <div class="question-grid">
            <div v-for="qb in dashboard.question_breakdown" :key="qb.question_text" class="question-report-item">
              <div class="qb-info">
                <span class="qb-text">{{ qb.question_text }}</span>
                <span class="qb-meta">{{ qb.total_answers }} yanıt</span>
              </div>
              
              <div v-if="qb.question_type === 'rating' || qb.question_type === 'nps'" class="qb-value">
                <span class="qb-avg">{{ qb.avg_value }}</span>
                <div class="qb-mini-bar">
                  <div class="qb-fill" :style="{ width: (Number(qb.avg_value) / (qb.question_type === 'nps' ? 10 : 5) * 100) + '%' }"></div>
                </div>
              </div>
              <div v-else-if="qb.question_type === 'multiple_choice'" class="qb-choice">
                <span class="qb-top-label">En Çok:</span>
                <Tag :value="qb.top_choice" severity="info" />
              </div>
            </div>
          </div>
        </div>

        <!-- Third Row: Heatmap + Recent Feed -->
        <div class="bottom-grid">
          <!-- Feedback Heatmap -->
          <div class="heatmap-card card-elevated">
            <h3><i class="pi pi-th-large"></i> Geri Bildirim Isı Haritası (30g)</h3>
            <div class="heatmap-grid">
              <div class="heatmap-row header-row">
                <span class="hm-day"></span>
                <span v-for="h in [8,9,10,11,12,13,14,15,16,17,18,19,20]" :key="h" class="hm-hour">{{ h }}</span>
              </div>
              <div v-for="d in 7" :key="d" class="heatmap-row">
                <span class="hm-day">{{ dayLabels[d % 7] }}</span>
                <div
                  v-for="h in [8,9,10,11,12,13,14,15,16,17,18,19,20]"
                  :key="h"
                  class="hm-cell"
                  :style="{ background: heatmapColor(getHeatmapValue(d % 7, h)) }"
                  :title="`${dayLabels[d % 7]} ${h}:00 — ${getHeatmapValue(d % 7, h)} feedback`"
                ></div>
              </div>
            </div>
          </div>

          <!-- Recent Feedback Stream -->
          <div class="feed-card card-elevated">
            <h3><i class="pi pi-bolt"></i> Son Geri Bildirimler</h3>
            <div v-if="dashboard.recent_feedbacks.length === 0" class="empty-feed">
              <p>Henüz geri bildirim yok</p>
            </div>
            <div v-else class="feed-list">
              <div v-for="fb in dashboard.recent_feedbacks" :key="fb.id" class="feed-item">
                <div class="feed-header">
                  <span class="feed-rating" :class="`rating-${fb.rating}`">{{ ratingStars(fb.rating) }}</span>
                  <span class="feed-time">{{ timeAgo(fb.created_at) }}</span>
                </div>
                <p v-if="fb.ai_summary" class="feed-summary">{{ fb.ai_summary }}</p>
                <p v-else-if="fb.comment" class="feed-comment">"{{ fb.comment.substring(0, 80) }}{{ fb.comment.length > 80 ? '...' : '' }}"</p>
                <div class="feed-meta">
                  <Tag :value="fb.survey_title" severity="info" class="feed-tag" />
                  <Tag v-if="fb.sentiment" :value="fb.sentiment" :severity="sentimentSeverity(fb.sentiment) as any" class="feed-tag" />
                  <Tag v-if="authStore.isClinicAdmin && fb.doctor_name" :value="fb.doctor_name" severity="secondary" class="feed-tag" icon="pi pi-user" />
                  <router-link v-if="fb.patient_id" :to="`/patients/${fb.patient_id}`" class="feed-patient">
                    {{ fb.patient_name || 'Hasta Profili' }}
                  </router-link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- Fallback: basic dashboard if no pulse data -->
      <template v-else>
        <div class="stat-grid">
          <StatCard title="Toplam Anket" :value="surveyStore.surveys.length" icon="pi pi-list" severity="primary" />
          <StatCard title="Aktif Anket" :value="surveyStore.surveys.filter(s => s.is_active).length" icon="pi pi-check-circle" severity="success" />
          <StatCard title="Abonelik" :value="SUBSCRIPTION_LABELS[clinicStore.clinic?.subscription_status || 'inactive'] || 'Pasif'" icon="pi pi-credit-card" :severity="(SUBSCRIPTION_SEVERITY[clinicStore.clinic?.subscription_status || 'inactive'] as any) || 'secondary'" />
          <StatCard title="Klinik" :value="clinicStore.clinic?.name || '—'" icon="pi pi-building" severity="primary" />
        </div>
      </template>

      <!-- Quick links -->
      <div class="quick-links">
        <h2>Hızlı Erişim</h2>
        <div class="quick-grid">
          <router-link to="/surveys" class="quick-card card-elevated">
            <i class="pi pi-plus-circle"></i><span>Yeni Anket</span>
          </router-link>
          <router-link to="/patients" class="quick-card card-elevated">
            <i class="pi pi-id-card"></i><span>Hastalar</span>
          </router-link>
          <router-link :to="`/reports/doctor/${authStore.user?.id}`" class="quick-card card-elevated">
            <i class="pi pi-chart-bar"></i><span>Raporlar</span>
          </router-link>
          <router-link to="/ai-insights" class="quick-card card-elevated">
            <i class="pi pi-sparkles"></i><span>AI Insights</span>
          </router-link>
        </div>
      </div>
    </template>

    <!-- super_admin dashboard -->
    <template v-if="!isLoading && authStore.isSuperAdmin">
      <div class="stat-grid">
        <StatCard title="Platform" value="ClinicFlow" icon="pi pi-globe" severity="primary" />
      </div>
      <div class="quick-links">
        <h2>Yönetim</h2>
        <div class="quick-grid">
          <router-link to="/admin/clinics" class="quick-card card-elevated">
            <i class="pi pi-building"></i><span>Tüm Klinikleri Yönet</span>
          </router-link>
          <router-link to="/users" class="quick-card card-elevated">
            <i class="pi pi-users"></i><span>Kullanıcıları Yönet</span>
          </router-link>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.dashboard-page {
  animation: countUp 0.4s ease-out;
}

.page-subtitle {
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  margin-top: 0.25rem;
}

/* Pulse Grid */
.pulse-grid {
  display: grid;
  grid-template-columns: 300px 1fr;
  gap: 1.5rem;
  margin-bottom: 1.5rem;
}

/* Health Gauge */
.health-gauge {
  padding: 1.25rem;
  text-align: center;
}

.health-gauge h3 {
  font-size: var(--font-size-sm);
  font-weight: 600;
  margin-bottom: 1rem;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.gauge-circle {
  position: relative;
  width: 140px;
  height: 140px;
  margin: 0 auto 1rem;
}

.gauge-svg {
  width: 100%;
  height: 100%;
}

.gauge-arc {
  transition: stroke-dasharray 1s ease;
}

.gauge-value {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

.gauge-number {
  font-size: 2rem;
  font-weight: 800;
  display: block;
  line-height: 1;
}

.gauge-label {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
  margin-top: 0.25rem;
  display: block;
}

.health-components {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.hc-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.hc-label {
  font-size: 11px;
  color: var(--text-muted);
  width: 48px;
  text-align: right;
}

.hc-bar {
  flex: 1;
  height: 6px;
  background: var(--surface-ground);
  border-radius: 3px;
  overflow: hidden;
}

.hc-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.8s ease;
}

.hc-val {
  font-size: 11px;
  font-weight: 600;
  width: 24px;
}

/* Key Stats */
.key-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

/* Insight Grid */
.insight-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 1.5rem;
  margin-bottom: 1.5rem;
}

/* Sentiment Card */
.sentiment-card {
  padding: 1.25rem;
}

.sentiment-card h3, .churn-card h3, .action-card h3, .heatmap-card h3, .feed-card h3 {
  font-size: var(--font-size-sm);
  font-weight: 600;
  margin-bottom: 1rem;
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.sentiment-bars {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.sent-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.sent-label {
  font-size: var(--font-size-xs);
  width: 72px;
}

.sent-bar {
  flex: 1;
  height: 8px;
  background: var(--surface-ground);
  border-radius: 4px;
  overflow: hidden;
}

.sent-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.6s ease;
}

.sent-positive { background: #22c55e; }
.sent-neutral { background: #94a3b8; }
.sent-negative { background: #f97316; }
.sent-critical { background: #ef4444; }

.sent-count {
  font-size: var(--font-size-xs);
  font-weight: 600;
  width: 28px;
  text-align: right;
}

/* Churn Radar */
.churn-card {
  padding: 1.25rem;
  text-align: center;
}

.churn-rings {
  display: flex;
  justify-content: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.churn-ring {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 3px solid;
}

.ring-safe { border-color: #22c55e; background: rgba(34,197,94,0.08); }
.ring-warn { border-color: #f97316; background: rgba(249,115,22,0.08); }
.ring-danger { border-color: #ef4444; background: rgba(239,68,68,0.08); }

.ring-num {
  font-size: var(--font-size-lg);
  font-weight: 700;
}

.ring-label {
  font-size: 10px;
  color: var(--text-muted);
}

.view-all-link {
  font-size: var(--font-size-xs);
  color: var(--primary);
  text-decoration: none;
  font-weight: 500;
}

.view-all-link:hover { text-decoration: underline; }

/* Action Center */
.action-card {
  padding: 1.25rem;
}

.empty-actions {
  text-align: center;
  padding: 1.5rem 0;
  color: var(--text-muted);
}

.empty-actions i {
  font-size: 1.5rem;
  color: var(--success);
  margin-bottom: 0.5rem;
}

.action-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.action-item {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.5rem;
  background: var(--surface-ground);
  border-radius: var(--radius-sm);
}

.action-item i {
  margin-top: 2px;
  flex-shrink: 0;
}

.action-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.action-desc {
  font-size: var(--font-size-sm);
  color: var(--text-color);
  line-height: 1.4;
  margin: 0;
}

.action-meta {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.action-patient {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 11px;
  font-weight: 600;
  color: var(--primary);
}

.action-patient a {
  color: inherit;
  text-decoration: none;
}

.action-patient a:hover {
  text-decoration: underline;
}

.action-time {
  font-size: 10px;
  color: var(--text-muted);
}

/* Bottom Grid */
.bottom-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
  margin-bottom: 1.5rem;
}

/* Heatmap */
.heatmap-card {
  padding: 1.25rem;
  overflow-x: auto;
}

.heatmap-grid {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.heatmap-row {
  display: flex;
  align-items: center;
  gap: 2px;
}

.header-row {
  margin-bottom: 2px;
}

.hm-day {
  width: 32px;
  font-size: 10px;
  color: var(--text-muted);
  text-align: right;
  padding-right: 4px;
  flex-shrink: 0;
}

.hm-hour {
  flex: 1;
  font-size: 9px;
  color: var(--text-muted);
  text-align: center;
}

.hm-cell {
  flex: 1;
  height: 18px;
  border-radius: 3px;
  transition: background 0.3s;
  cursor: default;
}

.hm-cell:hover {
  outline: 2px solid var(--primary);
}

/* Feed Card */
.feed-card {
  padding: 1.25rem;
}

.feed-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.feed-item {
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--surface-border);
}

.feed-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.feed-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.25rem;
}

.feed-rating {
  letter-spacing: 1px;
  font-size: var(--font-size-sm);
}

.rating-5, .rating-4 { color: #f59e0b; }
.rating-3 { color: #94a3b8; }
.rating-2, .rating-1 { color: #ef4444; }

.feed-time {
  font-size: 10px;
  color: var(--text-muted);
}

.feed-summary, .feed-comment {
  font-size: var(--font-size-xs);
  color: var(--text-secondary);
  line-height: 1.4;
  margin-bottom: 0.25rem;
}

.feed-comment { font-style: italic; }

.feed-meta {
  display: flex;
  gap: 0.375rem;
  align-items: center;
  flex-wrap: wrap;
}

.feed-tag { font-size: 10px !important; }

.feed-patient {
  font-size: 10px;
  color: var(--primary);
  text-decoration: none;
  font-weight: 500;
}

.empty-feed {
  text-align: center;
  padding: 2rem 0;
  color: var(--text-muted);
}

/* Question Analysis */
.question-analysis {
  padding: 1.5rem;
}

.question-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.25rem;
}

.question-report-item {
  background: var(--surface-card);
  border: 1px solid var(--surface-border);
  padding: 1rem;
  border-radius: var(--radius-md);
}

.qb-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.75rem;
}

.qb-text {
  font-size: var(--font-size-sm);
  font-weight: 600;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.qb-meta {
  font-size: 10px;
  color: var(--text-muted);
  white-space: nowrap;
}

.qb-value {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.qb-avg {
  font-size: var(--font-size-lg);
  font-weight: 700;
  color: var(--primary);
}

.qb-mini-bar {
  flex: 1;
  height: 8px;
  background: var(--surface-ground);
  border-radius: 4px;
  overflow: hidden;
}

.qb-fill {
  height: 100%;
  background: var(--primary);
  border-radius: 4px;
}

.qb-choice {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: var(--font-size-xs);
}

.qb-top-label {
  color: var(--text-muted);
}

/* Standard shared styles */
.stat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.quick-links {
  margin-top: 0.5rem;
}

.quick-links h2 {
  font-size: var(--font-size-base);
  font-weight: 600;
  margin-bottom: 0.75rem;
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 0.75rem;
}

.quick-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 0.5rem;
  padding: 1.25rem;
  text-decoration: none;
  color: var(--text-color);
  transition: all var(--transition-fast);
}

.quick-card:hover {
  border-color: var(--primary);
  transform: translateY(-2px);
}

.quick-card i {
  font-size: 1.25rem;
  color: var(--primary);
}

.quick-card span {
  font-size: var(--font-size-sm);
  font-weight: 500;
}

/* Alert banners */
.alert-banner {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.875rem 1.25rem;
  border-radius: var(--radius-md);
  margin-bottom: 1.5rem;
  font-size: var(--font-size-sm);
}

.alert-warning { background: #fef3c7; color: #92400e; }
.alert-orange { background: #ffedd5; color: #9a3412; }
.alert-danger { background: #fee2e2; color: #991b1b; }

.alert-action {
  margin-left: auto;
  font-weight: 600;
  white-space: nowrap;
  color: inherit;
  text-decoration: none;
}

/* Skeleton */
.skeleton-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.25rem;
}

.skeleton {
  background: linear-gradient(90deg, var(--surface-ground) 25%, var(--surface-hover) 50%, var(--surface-ground) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: var(--radius-sm);
}

.skeleton-icon { width: 40px; height: 40px; border-radius: var(--radius-md); }
.skeleton-body { flex: 1; display: flex; flex-direction: column; gap: 0.5rem; }
.skeleton-text-sm { height: 12px; width: 60%; }
.skeleton-text-lg { height: 20px; width: 40%; }

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

@media (max-width: 1024px) {
  .pulse-grid {
    grid-template-columns: 1fr;
  }
  .insight-grid {
    grid-template-columns: 1fr;
  }
  .bottom-grid {
    grid-template-columns: 1fr;
  }
}
</style>
