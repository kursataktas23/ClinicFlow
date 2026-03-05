<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { patientService } from '@/services/patient.service'
import type { PatientJourney, PatientJourneyFeedback } from '@/types/patient.types'
import { surveyService } from '@/services/survey.service'
import type { Survey } from '@/types/survey.types'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import Dialog from 'primevue/dialog'
import Dropdown from 'primevue/dropdown'
import Checkbox from 'primevue/checkbox'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const patientId = computed(() => route.params.id as string)
const journey = ref<PatientJourney | null>(null)
const isLoading = ref(true)

// Survey Distribution
const surveys = ref<Survey[]>([])
const isSurveyDialogVisible = ref(false)
const isSending = ref(false)
const selectedSurveyId = ref<string | null>(null)
const selectedChannels = ref<string[]>(['email', 'sms'])

async function fetchJourney() {
  isLoading.value = true
  try {
    const { data: res } = await patientService.getJourney(patientId.value)
    journey.value = res.data
  } catch {
    toast.add({ severity: 'error', summary: 'Hata', detail: 'Hasta bilgileri yüklenemedi', life: 3000 })
  } finally {
    isLoading.value = false
  }
}

async function openSurveyDialog() {
  isSurveyDialogVisible.value = true
  if (surveys.value.length === 0) {
    try {
      const { data: res } = await surveyService.list({ limit: 100 })
      surveys.value = res.data.filter(s => s.is_active)
      if (surveys.value.length > 0) {
        selectedSurveyId.value = surveys.value[0]?.id || null
      }
    } catch {
      toast.add({ severity: 'error', summary: 'Hata', detail: 'Anket listesi yüklenemedi', life: 3000 })
    }
  }
}

async function sendSurvey() {
  if (!selectedSurveyId.value) return
  if (selectedChannels.value.length === 0) {
    toast.add({ severity: 'warn', summary: 'Uyarı', detail: 'En az bir gönderim kanalı seçmelisiniz', life: 3000 })
    return
  }

  isSending.value = true
  try {
    await surveyService.dispatchSurvey(selectedSurveyId.value, {
      patientId: patientId.value,
      channels: selectedChannels.value,
    })
    toast.add({ severity: 'success', summary: 'Başarılı', detail: 'Anket gönderim kuyruğuna eklendi', life: 3000 })
    isSurveyDialogVisible.value = false
  } catch (err: any) {
    const msg = err.response?.data?.message || 'Anket gönderilemedi'
    toast.add({ severity: 'error', summary: 'Hata', detail: msg, life: 4000 })
  } finally {
    isSending.value = false
  }
}

function churnSeverity(score: number): string {
  if (score >= 0.7) return 'danger'
  if (score >= 0.4) return 'warn'
  return 'success'
}

function churnLabel(score: number): string {
  if (score >= 0.7) return 'Yüksek Risk'
  if (score >= 0.4) return 'Orta Risk'
  return 'Düşük Risk'
}

function sentimentIcon(s: string | null): string {
  if (s === 'positive') return 'pi pi-face-smile'
  if (s === 'neutral') return 'pi pi-minus-circle'
  if (s === 'negative') return 'pi pi-face-frown'
  if (s === 'critical') return 'pi pi-exclamation-triangle'
  return 'pi pi-circle'
}

function sentimentColor(s: string | null): string {
  if (s === 'positive') return 'var(--success)'
  if (s === 'neutral') return 'var(--text-muted)'
  if (s === 'negative') return 'var(--warning)'
  if (s === 'critical') return 'var(--danger)'
  return 'var(--text-muted)'
}

function ratingStars(r: number): string {
  return '★'.repeat(r) + '☆'.repeat(5 - r)
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatDateTime(d: string) {
  return new Date(d).toLocaleDateString('tr-TR', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

onMounted(fetchJourney)
</script>

<template>
  <div class="patient-detail-page">
    <!-- Back button -->
    <Button
      label="Hastalar"
      icon="pi pi-arrow-left"
      text
      class="back-btn"
      @click="router.push('/patients')"
    />

    <!-- Loading -->
    <div v-if="isLoading" class="loading-grid">
      <div class="card skeleton-card" style="height: 200px"></div>
      <div class="card skeleton-card" style="height: 300px"></div>
    </div>

    <template v-if="!isLoading && journey">
      <!-- Patient Profile Card -->
      <div class="profile-card card-elevated">
        <div class="profile-header">
          <div class="profile-avatar">
            <i class="pi pi-user"></i>
          </div>
          <div class="profile-info">
            <h1>{{ journey.patient.full_name || 'İsimsiz Hasta' }}</h1>
            <div class="profile-contacts">
              <span v-if="journey.patient.phone" class="contact-badge">
                <i class="pi pi-phone"></i> {{ journey.patient.phone }}
              </span>
              <span v-if="journey.patient.email" class="contact-badge">
                <i class="pi pi-envelope"></i> {{ journey.patient.email }}
              </span>
            </div>
          </div>
          <Tag
            :value="churnLabel(journey.patient.churn_risk_score)"
            :severity="churnSeverity(journey.patient.churn_risk_score) as any"
            class="churn-badge"
          />
        </div>

        <div class="profile-stats">
          <div class="profile-stat">
            <span class="stat-number">{{ journey.patient.total_visits }}</span>
            <span class="stat-desc">Toplam Ziyaret</span>
          </div>
          <div class="profile-stat">
            <span class="stat-number">{{ journey.stats.average_rating ? Number(journey.stats.average_rating).toFixed(1) : '—' }}</span>
            <span class="stat-desc">Ort. Puan</span>
          </div>
          <div class="profile-stat">
            <span class="stat-number">{{ journey.stats.total_feedbacks }}</span>
            <span class="stat-desc">Geri Bildirim</span>
          </div>
          <div class="profile-stat">
            <span class="stat-number">{{ formatDate(journey.patient.first_visit_at) }}</span>
            <span class="stat-desc">İlk Ziyaret</span>
          </div>
          <div class="profile-stat">
            <span class="stat-number">{{ formatDate(journey.patient.last_visit_at) }}</span>
            <span class="stat-desc">Son Ziyaret</span>
          </div>
        </div>
      </div>

      <!-- Action Bar -->
      <div class="action-bar mb-4">
        <Button
          label="Anket Gönder"
          icon="pi pi-send"
          severity="primary"
          @click="openSurveyDialog"
        />
      </div>

      <!-- AI Churn Risk Analysis -->
      <div class="churn-section card-elevated" v-if="journey.patient.churn_risk_score > 0 || journey.churn">
        <h2><i class="pi pi-chart-line"></i> Hasta Kaybı Risk Analizi</h2>
        <div class="churn-gauge">
          <div class="gauge-bar">
            <div
              class="gauge-fill"
              :style="{
                width: `${journey.patient.churn_risk_score * 100}%`,
                background: journey.patient.churn_risk_score >= 0.7
                  ? 'linear-gradient(90deg, #f97316, #ef4444)'
                  : journey.patient.churn_risk_score >= 0.4
                    ? 'linear-gradient(90deg, #eab308, #f97316)'
                    : 'linear-gradient(90deg, #22c55e, #84cc16)'
              }"
            ></div>
          </div>
          <span class="gauge-label">{{ (journey.patient.churn_risk_score * 100).toFixed(0) }}%</span>
        </div>

        <!-- AI Analysis Details -->
        <template v-if="journey.churn">
          <!-- Risk Factors -->
          <div v-if="journey.churn.factors.length > 0" class="churn-factors">
            <h3><i class="pi pi-exclamation-circle"></i> Risk Faktörleri</h3>
            <ul>
              <li v-for="(factor, idx) in journey.churn.factors" :key="idx">{{ factor }}</li>
            </ul>
          </div>

          <!-- Recommended Action -->
          <div v-if="journey.churn.recommendedAction" class="churn-action">
            <h3><i class="pi pi-lightbulb"></i> Önerilen Aksiyon</h3>
            <p>{{ journey.churn.recommendedAction }}</p>
          </div>

          <!-- Meta -->
          <div class="churn-meta">
            <Tag :value="journey.churn.method === 'ai' ? 'AI Analiz' : 'Heuristik'" severity="info" />
            <span class="churn-date">Son analiz: {{ formatDateTime(journey.churn.analyzedAt) }}</span>
          </div>
        </template>

        <p v-else class="churn-desc">Bu skor, hastanın kliniğe tekrar gelmeme olasılığını gösterir.</p>
      </div>

      <!-- Journey Timeline -->
      <div class="journey-section">
        <h2><i class="pi pi-history"></i> Hasta Yolculuğu</h2>

        <div v-if="journey.feedbacks.length === 0" class="empty-timeline card-elevated">
          <i class="pi pi-inbox"></i>
          <p>Henüz geri bildirim yok</p>
        </div>

        <div v-else class="timeline">
          <div
            v-for="(fb, idx) in journey.feedbacks"
            :key="fb.id"
            class="timeline-item card-elevated"
          >
            <div class="timeline-dot" :style="{ borderColor: sentimentColor(fb.sentiment) }">
              <i :class="sentimentIcon(fb.sentiment)" :style="{ color: sentimentColor(fb.sentiment) }"></i>
            </div>

            <div class="timeline-content">
              <div class="timeline-header">
                <span class="timeline-rating" :class="`rating-${fb.rating}`">
                  {{ ratingStars(fb.rating) }}
                </span>
                <span class="timeline-date">{{ formatDateTime(fb.created_at) }}</span>
              </div>

              <div class="timeline-survey">
                <Tag :value="fb.survey_title" severity="info" />
                <Tag v-if="fb.submitted_via" :value="fb.submitted_via" severity="secondary" />
                <Tag v-if="fb.is_at_risk" value="Risk" severity="danger" icon="pi pi-exclamation-triangle" />
              </div>

              <p v-if="fb.comment" class="timeline-comment">
                "{{ fb.comment }}"
              </p>

              <div v-if="fb.ai_summary || (fb.responses && fb.responses.length) || (fb.ai_tags && fb.ai_tags.length)" class="ai-section">
                <p v-if="fb.ai_summary" class="feedback-ai-summary">
                  <i class="pi pi-microchip-ai"></i> {{ fb.ai_summary }}
                </p>
                <div v-if="fb.responses && fb.responses.length" class="feedback-responses-mini">
                  <details>
                    <summary>Anket Detayları</summary>
                    <div class="mini-responses-grid">
                      <div v-for="res in fb.responses" :key="res.question_text" class="mini-response-item">
                        <span class="mini-q">{{ res.question_text }}</span>
                        <span class="mini-a">{{ res.answer_text || res.answer_value }}</span>
                      </div>
                    </div>
                  </details>
                </div>
                <div v-if="fb.ai_tags && fb.ai_tags.length" class="feedback-tags">
                  <Tag v-for="tag in fb.ai_tags" :key="tag" :value="tag" severity="secondary" class="ai-tag" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- Survey Selection Dialog -->
    <Dialog
      v-model:visible="isSurveyDialogVisible"
      header="Anket Gönder"
      :modal="true"
      :style="{ width: '400px' }"
      class="survey-dialog"
    >
      <div class="survey-form">
        <div class="form-group mb-4">
          <label class="block mb-2 font-medium">Gönderilecek Anket</label>
          <Dropdown
            v-model="selectedSurveyId"
            :options="surveys"
            optionLabel="title"
            optionValue="id"
            placeholder="Anket seçin"
            class="w-full"
          />
        </div>

        <div class="form-group mb-4">
          <label class="block mb-2 font-medium">Gönderim Kanalları</label>
          <div class="flex flex-column gap-2">
            <div class="flex align-items-center">
              <Checkbox v-model="selectedChannels" value="email" inputId="ch-email" />
              <label for="ch-email" class="ml-2">E-posta ({{ journey?.patient.email || 'Tanımlı değil' }})</label>
            </div>
            <div class="flex align-items-center">
              <Checkbox v-model="selectedChannels" value="sms" inputId="ch-sms" />
              <label for="ch-sms" class="ml-2">SMS ({{ journey?.patient.phone || 'Tanımlı değil' }})</label>
            </div>
          </div>
        </div>

        <p class="text-xs text-muted mb-4">
          * Anket linki otomatik olarak eknelecektir.
        </p>
      </div>

      <template #footer>
        <Button label="İptal" text severity="secondary" @click="isSurveyDialogVisible = false" />
        <Button
          label="Gönder"
          icon="pi pi-send"
          :loading="isSending"
          @click="sendSurvey"
          :disabled="!selectedSurveyId || selectedChannels.length === 0"
        />
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
.action-bar {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.survey-form {
  padding-top: 0.5rem;
}

.flex-column { flex-direction: column; }
.mb-4 { margin-bottom: 1rem; }
.ml-2 { margin-left: 0.5rem; }
.w-full { width: 100%; }

.patient-detail-page {
  animation: countUp 0.4s ease-out;
}

.back-btn {
  margin-bottom: 1rem;
}

/* Profile Card */
.profile-card {
  padding: 1.5rem;
  margin-bottom: 1.5rem;
}

.profile-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.profile-avatar {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--primary), #8b5cf6);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 1.5rem;
  flex-shrink: 0;
}

.profile-info { flex: 1; }

.profile-info h1 {
  font-size: var(--font-size-xl);
  font-weight: 700;
  margin-bottom: 0.375rem;
}

.profile-contacts {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.contact-badge {
  font-size: var(--font-size-xs);
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  gap: 0.25rem;
  background: var(--surface-ground);
  padding: 0.25rem 0.625rem;
  border-radius: var(--radius-full);
}

.churn-badge {
  flex-shrink: 0;
}

.profile-stats {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
}

.profile-stat {
  flex: 1;
  min-width: 100px;
  text-align: center;
  padding: 0.75rem;
  background: var(--surface-ground);
  border-radius: var(--radius-md);
}

.stat-number {
  font-size: var(--font-size-lg);
  font-weight: 700;
  display: block;
}

.stat-desc {
  font-size: 10px;
  color: var(--text-muted);
  text-transform: uppercase;
  margin-top: 0.125rem;
  display: block;
}

/* Churn */
.churn-section {
  padding: 1.25rem;
  margin-bottom: 1.5rem;
}

.churn-section h2 {
  font-size: var(--font-size-base);
  font-weight: 600;
  margin-bottom: 0.75rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.churn-gauge {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.gauge-bar {
  flex: 1;
  height: 12px;
  background: var(--surface-ground);
  border-radius: var(--radius-full);
  overflow: hidden;
}

.gauge-fill {
  height: 100%;
  border-radius: var(--radius-full);
  transition: width 0.8s ease;
}

.gauge-label {
  font-size: var(--font-size-lg);
  font-weight: 700;
  min-width: 48px;
}

.churn-desc {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
  margin-top: 0.5rem;
}

.churn-factors {
  margin-top: 1rem;
  background: var(--surface-ground);
  border-radius: var(--radius-md);
  padding: 0.875rem 1rem;
}

.churn-factors h3 {
  font-size: var(--font-size-sm);
  font-weight: 600;
  margin-bottom: 0.5rem;
  display: flex;
  align-items: center;
  gap: 0.375rem;
  color: var(--warning);
}

.churn-factors ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.churn-factors li {
  font-size: var(--font-size-sm);
  padding: 0.25rem 0;
  padding-left: 1.25rem;
  position: relative;
}

.churn-factors li::before {
  content: '•';
  position: absolute;
  left: 0.25rem;
  color: var(--warning);
  font-weight: bold;
}

.churn-action {
  margin-top: 0.75rem;
  background: linear-gradient(135deg, rgba(99,102,241,0.06), rgba(139,92,246,0.06));
  border: 1px solid rgba(99,102,241,0.15);
  border-radius: var(--radius-md);
  padding: 0.875rem 1rem;
}

.churn-action h3 {
  font-size: var(--font-size-sm);
  font-weight: 600;
  margin-bottom: 0.375rem;
  display: flex;
  align-items: center;
  gap: 0.375rem;
  color: var(--primary);
}
.feedback-ai-summary {
  font-size: var(--font-size-sm);
  line-height: 1.4;
  background: var(--surface-ground);
  border-radius: var(--radius-md);
  padding: 0.625rem 0.875rem;
  margin-bottom: 0.5rem;
  display: flex;
  align-items: flex-start;
  gap: 0.375rem;
  color: var(--text-secondary);
}

.feedback-ai-summary i {
  color: var(--primary);
}

.feedback-responses-mini {
  margin-top: 0.5rem;
  margin-bottom: 0.5rem;
  background: var(--surface);
  border-radius: var(--radius-sm);
  border: 1px solid var(--surface-border);
}

.feedback-responses-mini details {
  padding: 0.4rem;
}

.feedback-responses-mini summary {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  cursor: pointer;
}

.mini-responses-grid {
  display: grid;
  gap: 0.4rem;
  padding-top: 0.5rem;
}

.mini-response-item {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.mini-q {
  font-size: 10px;
  color: var(--text-muted);
}

.mini-a {
  font-size: 11px;
  font-weight: 500;
  color: var(--text-color);
}

.feedback-tags {
  display: flex;
  gap: 0.375rem;
  flex-wrap: wrap;
}
.churn-action p {
  font-size: var(--font-size-sm);
  line-height: 1.5;
}

.churn-meta {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.75rem;
}

.churn-date {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

/* Journey */
.journey-section {
  margin-top: 0.5rem;
}

.journey-section h2 {
  font-size: var(--font-size-lg);
  font-weight: 600;
  margin-bottom: 1rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.timeline {
  position: relative;
  padding-left: 2rem;
}

.timeline::before {
  content: '';
  position: absolute;
  left: 0.75rem;
  top: 0;
  bottom: 0;
  width: 2px;
  background: var(--surface-border);
}

.timeline-item {
  position: relative;
  padding: 1rem 1.25rem;
  margin-bottom: 0.75rem;
  margin-left: 0.5rem;
}

.timeline-dot {
  position: absolute;
  left: -2.5rem;
  top: 1.25rem;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--surface);
  border: 2px solid;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  z-index: 1;
}

.timeline-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.timeline-rating {
  font-size: 1rem;
  letter-spacing: 2px;
}

.rating-5, .rating-4 { color: #f59e0b; }
.rating-3 { color: #94a3b8; }
.rating-2, .rating-1 { color: #ef4444; }

.timeline-date {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

.timeline-survey {
  display: flex;
  gap: 0.375rem;
  margin-bottom: 0.5rem;
  flex-wrap: wrap;
}

.timeline-comment {
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  font-style: italic;
  margin-bottom: 0.5rem;
  line-height: 1.5;
}

.ai-section {
  background: var(--surface-ground);
  border-radius: var(--radius-md);
  padding: 0.625rem 0.875rem;
  margin-bottom: 0.5rem;
}

.ai-badge {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--primary);
  margin-bottom: 0.25rem;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.ai-text {
  font-size: var(--font-size-sm);
  line-height: 1.4;
}

.ai-tags {
  display: flex;
  gap: 0.375rem;
  flex-wrap: wrap;
}

.ai-tag {
  font-size: 10px !important;
}

.empty-timeline {
  text-align: center;
  padding: 2rem;
  color: var(--text-muted);
}

.empty-timeline i {
  font-size: 2rem;
  margin-bottom: 0.5rem;
}

/* Loading */
.loading-grid {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.skeleton-card {
  background: linear-gradient(90deg, var(--surface-ground) 25%, var(--surface-hover) 50%, var(--surface-ground) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: var(--radius-lg);
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

@media (max-width: 768px) {
  .profile-stats {
    gap: 0.5rem;
  }
  .profile-stat {
    min-width: 80px;
  }
}
</style>
