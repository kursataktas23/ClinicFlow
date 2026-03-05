<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { reportService } from '@/services/report.service'
import type { DoctorReport } from '@/types/report.types'
import StatCard from '@/components/common/StatCard.vue'
import { Bar, Line, Doughnut } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Title, Tooltip, Legend, Filler)

const route = useRoute()
const authStore = useAuthStore()

const report = ref<DoctorReport | null>(null)
const isLoading = ref(true)
const error = ref('')

const doctorId = computed(() => route.params.id as string)

onMounted(async () => {
  try {
    const res = await reportService.getDoctorReport(doctorId.value)
    report.value = res.data.data
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Rapor yüklenemedi'
  } finally {
    isLoading.value = false
  }
})

const ratingDistributionData = computed(() => {
  if (!report.value) return null
  const dist = report.value.rating_distribution
  return {
    labels: ['1 ★', '2 ★', '3 ★', '4 ★', '5 ★'],
    datasets: [
      {
        data: [dist['1'] || 0, dist['2'] || 0, dist['3'] || 0, dist['4'] || 0, dist['5'] || 0],
        backgroundColor: ['#ef4444', '#f97316', '#f59e0b', '#22c55e', '#10b981'],
        borderRadius: 6,
      },
    ],
  }
})

const monthlyTrendData = computed(() => {
  if (!report.value) return null
  const trend = [...report.value.monthly_trend].reverse()
  return {
    labels: trend.map((t) => t.month),
    datasets: [
      {
        label: 'Ortalama Puan',
        data: trend.map((t) => t.average_rating),
        borderColor: '#4f46e5',
        backgroundColor: 'rgba(79, 70, 229, 0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#4f46e5',
        pointRadius: 4,
      },
    ],
  }
})

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } },
    x: { grid: { display: false } },
  },
}

const lineOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    y: { min: 0, max: 5, grid: { color: 'rgba(0,0,0,0.05)' } },
    x: { grid: { display: false } },
  },
}
</script>

<template>
  <div class="report-page">
    <!-- Loading -->
    <div v-if="isLoading" class="loading-state">
      <i class="pi pi-spin pi-spinner" style="font-size: 2rem; color: var(--primary)"></i>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="error-state card">
      <i class="pi pi-exclamation-circle" style="font-size: 2rem; color: var(--danger)"></i>
      <p>{{ error }}</p>
    </div>

    <!-- Report Content -->
    <template v-else-if="report">
      <!-- Satisfaction Gauge & Stats -->
      <div class="report-overview card-premium card">
        <div class="overview-header">
          <div class="doctor-profile">
            <div class="doctor-avatar">
              <i class="pi pi-user-circle"></i>
            </div>
            <div class="doctor-meta">
              <h2>Doktor Performans Raporu</h2>
              <p>{{ report.doctor.email }}</p>
            </div>
          </div>
          <div class="satisfaction-gauge">
            <div class="gauge-value">
              <span class="score">{{ report.overall.average_rating ? report.overall.average_rating.toFixed(1) : '0.0' }}</span>
              <span class="label">Genel Memnuniyet</span>
            </div>
            <div class="gauge-star">
              <i v-for="i in 5" :key="i" class="pi" :class="i <= Math.round(report.overall.average_rating || 0) ? 'pi-star-fill active' : 'pi-star'"></i>
            </div>
          </div>
        </div>

        <div class="stat-row">
          <div class="stat-item">
            <span class="stat-label">Toplam Geri Bildirim</span>
            <span class="stat-value">{{ report.overall.total_feedback }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">Son 30 Gün Puan</span>
            <span class="stat-value" :class="report.trend_30_days.average_rating ? (report.trend_30_days.average_rating >= 4 ? 'text-success' : 'text-warning') : ''">
              {{ report.trend_30_days.average_rating ? report.trend_30_days.average_rating.toFixed(1) : '—' }}
            </span>
          </div>
          <div class="stat-item">
            <span class="stat-label">Son 30 Gün Feedback</span>
            <span class="stat-value">{{ report.trend_30_days.feedback_count }}</span>
          </div>
        </div>
      </div>

      <!-- Charts -->
      <div class="charts-grid">
        <div class="card chart-card">
          <h3>Rating Dağılımı</h3>
          <div class="chart-container">
            <Bar v-if="ratingDistributionData" :data="ratingDistributionData" :options="chartOptions" />
          </div>
        </div>
        <div class="card chart-card">
          <h3>Aylık Trend</h3>
          <div class="chart-container">
            <Line v-if="monthlyTrendData" :data="monthlyTrendData" :options="lineOptions" />
          </div>
        </div>
      </div>

      <!-- AI Coaching Section -->
      <div v-if="report.ai_coaching" class="card ai-coaching-card card-premium">
        <div class="ai-header">
          <div class="ai-title">
            <i class="pi pi-sparkles"></i>
            <h3>Yapay Zeka Performans Koçu</h3>
          </div>
          <Tag value="Premium AI" severity="info" rounded />
        </div>

        <p class="ai-assessment">{{ report.ai_coaching.overallAssessment }}</p>

        <div class="ai-details-grid">
          <!-- Strengths -->
          <div class="ai-section">
            <h4 class="text-success"><i class="pi pi-plus-circle"></i> Güçlü Yönler</h4>
            <ul>
              <li v-for="item in report.ai_coaching.strengths" :key="item">{{ item }}</li>
            </ul>
          </div>

          <!-- Improvements -->
          <div class="ai-section">
            <h4 class="text-warning"><i class="pi pi-arrow-up-right"></i> Gelişim Alanları</h4>
            <ul>
              <li v-for="item in report.ai_coaching.improvements" :key="item">{{ item }}</li>
            </ul>
          </div>

          <!-- Action Items -->
          <div class="ai-section">
            <h4 class="text-primary"><i class="pi pi-check-square"></i> Aksiyon Önerileri</h4>
            <ul class="action-list">
              <li v-for="item in report.ai_coaching.actionItems" :key="item">
                <i class="pi pi-check"></i> <span>{{ item }}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <!-- Recent Feedback -->
      <div class="card recent-feedback">
        <h3>Son Geri Bildirimler</h3>
        <div v-if="report.recent_feedback.length === 0" class="empty-feedback">
          <i class="pi pi-inbox"></i>
          <span>Henüz geri bildirim bulunmuyor</span>
        </div>
        <div v-else class="feedback-list">
          <div v-for="fb in report.recent_feedback" :key="fb.id" class="feedback-item">
            <div class="feedback-rating">
              <span class="rating-badge" :class="`rating-${fb.rating}`">
                {{ fb.rating }} <i class="pi pi-star-fill"></i>
              </span>
              <span class="feedback-via badge-secondary badge">{{ fb.submitted_via }}</span>
              <span v-if="fb.patient_name" class="feedback-patient">
                <i class="pi pi-user"></i>
                <router-link :to="`/patients/${fb.patient_id}`">{{ fb.patient_name }}</router-link>
              </span>
            </div>
            <div v-if="fb.responses && fb.responses.length" class="feedback-responses">
              <details>
                <summary>Anket Detayları</summary>
                <div class="responses-grid">
                  <div v-for="res in fb.responses" :key="res.question_text" class="response-item">
                    <span class="response-q">{{ res.question_text }}</span>
                    <span class="response-a">{{ res.answer_text || res.answer_value }}</span>
                  </div>
                </div>
              </details>
            </div>
            <p v-if="fb.comment" class="feedback-comment">{{ fb.comment }}</p>
            <span class="feedback-date">{{ new Date(fb.created_at).toLocaleDateString('tr-TR') }}</span>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.report-page {
  animation: slideIn 0.5s ease-out;
  padding-bottom: 3rem;
}

@keyframes slideIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Premium Overview Card */
.report-overview {
  margin-bottom: 2rem;
  padding: 2rem;
  background: var(--surface-card);
  border: 1px solid var(--surface-border);
  position: relative;
  overflow: hidden;
}

.report-overview::after {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  width: 300px;
  height: 300px;
  background: radial-gradient(circle at top right, var(--primary-light), transparent);
  opacity: 0.1;
  pointer-events: none;
}

.overview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2.5rem;
  gap: 2rem;
  flex-wrap: wrap;
}

.doctor-profile {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}

.doctor-avatar i {
  font-size: 4rem;
  color: var(--primary);
  opacity: 0.8;
}

.doctor-meta h2 {
  font-size: 2rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  margin: 0;
  background: var(--text-color);
  -webkit-background-clip: text;
}

.doctor-meta p {
  color: var(--text-muted);
  font-size: var(--font-size-sm);
  margin-top: 0.25rem;
}

.satisfaction-gauge {
  text-align: center;
  padding: 1.5rem 2rem;
  background: var(--surface-ground);
  border-radius: var(--radius-xl);
  border: 1px solid var(--surface-border);
}

.gauge-value {
  display: flex;
  flex-direction: column;
  margin-bottom: 0.75rem;
}

.gauge-value .score {
  font-size: 2.5rem;
  font-weight: 800;
  color: var(--primary);
  line-height: 1;
}

.gauge-value .label {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--text-muted);
  margin-top: 0.25rem;
}

.gauge-star {
  display: flex;
  gap: 0.25rem;
  justify-content: center;
  color: var(--surface-border);
}

.gauge-star .active {
  color: #f59e0b;
}

.stat-row {
  display: flex;
  gap: 3rem;
  padding-top: 2rem;
  border-top: 1px solid var(--surface-border);
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.stat-label {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
  font-weight: 500;
}

.stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-color);
}

/* AI Coaching Styles */
.ai-coaching-card {
  margin-bottom: 1.5rem;
  border: 1px solid rgba(99, 102, 241, 0.2) !important;
  position: relative;
  overflow: hidden;
}

.ai-coaching-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #6366f1, #8b5cf6, #d946ef);
}

.ai-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.25rem;
}

.ai-title {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: var(--primary);
}

.ai-title i {
  font-size: 1.25rem;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.ai-title h3 {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: 700;
  letter-spacing: -0.01em;
}

.ai-assessment {
  font-size: var(--font-size-base);
  line-height: 1.6;
  color: var(--text-color);
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: var(--primary-light);
  border-radius: var(--radius-md);
  font-style: italic;
}

.ai-details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.5rem;
}

.ai-section h4 {
  font-size: var(--font-size-sm);
  font-weight: 700;
  margin-bottom: 0.75rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.ai-section ul {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.ai-section li {
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  line-height: 1.4;
  position: relative;
  padding-left: 1.25rem;
}

.ai-section li::before {
  content: '•';
  position: absolute;
  left: 0;
  color: var(--primary);
  font-weight: bold;
}

.action-list li {
  padding-left: 0;
  display: flex;
  align-items: flex-start;
  gap: 0.625rem;
}

.action-list li::before { display: none; }

.action-list i {
  color: var(--primary);
  font-size: 12px;
  margin-top: 3px;
  flex-shrink: 0;
}

.text-success { color: #10b981; }
.text-warning { color: #f59e0b; }
.text-primary { color: #4f46e5; }

.loading-state,
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding: 3rem;
  text-align: center;
}

.charts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.chart-card h3 {
  font-size: var(--font-size-base);
  font-weight: 600;
  margin-bottom: 1rem;
}

.chart-container {
  height: 260px;
  position: relative;
}

.recent-feedback h3 {
  font-size: var(--font-size-base);
  font-weight: 600;
  margin-bottom: 1rem;
}

.empty-feedback {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 2rem;
  color: var(--text-muted);
}

.empty-feedback i {
  font-size: 2rem;
}

.feedback-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.feedback-item {
  padding: 0.875rem;
  background: var(--surface-ground);
  border-radius: var(--radius-md);
  border: 1px solid var(--surface-border);
}

.feedback-rating {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.375rem;
}

.rating-badge {
  font-size: var(--font-size-xs);
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.rating-badge i { font-size: 10px; }

.rating-5 { background: #d1fae5; color: #065f46; }
.rating-4 { background: #d1fae5; color: #065f46; }
.rating-3 { background: #fef3c7; color: #92400e; }
.rating-2 { background: #fee2e2; color: #991b1b; }
.rating-1 { background: #fee2e2; color: #991b1b; }

.feedback-comment {
  font-size: var(--font-size-sm);
  color: var(--text-color);
  margin-bottom: 0.25rem;
  line-height: 1.5;
}

.feedback-date {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

.feedback-patient {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--primary);
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: 0.5rem;
}

.feedback-patient a:hover {
  text-decoration: underline;
}

.feedback-responses {
  margin-top: 0.5rem;
  margin-bottom: 0.5rem;
  background: var(--surface);
  border-radius: var(--radius-sm);
  border: 1px solid var(--surface-border);
}

.feedback-responses details {
  padding: 0.4rem;
}

.feedback-responses summary {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  cursor: pointer;
}

.responses-grid {
  display: grid;
  gap: 0.4rem;
  padding-top: 0.5rem;
}

.response-item {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.response-q {
  font-size: 10px;
  color: var(--text-muted);
}

.response-a {
  font-size: var(--font-size-xs);
  font-weight: 500;
  color: var(--text-color);
}

@media (max-width: 768px) {
  .charts-grid {
    grid-template-columns: 1fr;
  }
}
</style>
