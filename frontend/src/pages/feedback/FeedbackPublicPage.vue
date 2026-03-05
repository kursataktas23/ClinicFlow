<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { feedbackService } from '@/services/feedback.service'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import Textarea from 'primevue/textarea'
import InputText from 'primevue/inputtext'

import type { Survey } from '@/types/survey.types'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const surveyId = computed(() => route.params.survey_id as string)
const via = computed(() => (route.query.via as string) || 'link')

const survey = ref<Survey | null>(null)
const isLoading = ref(true)
const isSubmitting = ref(false)

// Form State
const rating = ref(0)
const hoverRating = ref(0)
const comment = ref('')
const patientPhone = ref('')
const patientEmail = ref('')
const responses = ref<any[]>([])

onMounted(async () => {
  try {
    const res = await feedbackService.getSurvey(surveyId.value)
    survey.value = res.data.data
    // Initialize responses array
    if (survey.value?.questions) {
      responses.value = survey.value.questions.map(() => ({
        value: null,
        text: ''
      }))
    }
  } catch (err) {
    toast.add({ severity: 'error', summary: 'Hata', detail: 'Anket bulunamadı', life: 5000 })
  } finally {
    isLoading.value = false
  }
})

function setRating(val: number) {
  rating.value = val
}

const isFormValid = computed(() => {
  if (!survey.value) return false
  
  // Legacy mode check
  if (!survey.value.questions || survey.value.questions.length === 0) {
    return rating.value > 0
  }

  // Multi-question mode check
  return survey.value.questions.every((q, idx) => {
    if (!q.required) return true
    const resp = responses.value[idx]
    return resp.value !== null && resp.value !== ''
  })
})

async function submitFeedback() {
  if (!isFormValid.value) {
    toast.add({ severity: 'warn', summary: 'Uyarı', detail: 'Lütfen zorunlu alanları doldurun', life: 3000 })
    return
  }

  isSubmitting.value = true
  try {
    const payload: any = {
      phone: patientPhone.value || (route.query.phone as string) || undefined,
      email: patientEmail.value || (route.query.email as string) || undefined,
      name: (route.query.name as string) || undefined,
    }

    if (!survey.value?.questions || survey.value.questions.length === 0) {
      // Legacy Submission
      payload.rating = rating.value
      payload.comment = comment.value || undefined
    } else {
      // Multi-question Submission
      // Find the "primary" rating (first rating/nps question)
      const primaryIdx = survey.value.questions.findIndex(q => q.type === 'rating' || q.type === 'nps')
      payload.rating = primaryIdx !== -1 ? Number(responses.value[primaryIdx].value) : 5
      
      // Find the "primary" comment (first open_text)
      const commentIdx = survey.value.questions.findIndex(q => q.type === 'open_text')
      payload.comment = commentIdx !== -1 ? responses.value[commentIdx].value : ''

      payload.responses = survey.value.questions.map((q, idx) => ({
        questionIndex: idx,
        questionText: q.text,
        questionType: q.type,
        answerValue: String(responses.value[idx].value || ''),
        answerText: responses.value[idx].text || String(responses.value[idx].value || '')
      }))
    }

    await feedbackService.submit(surveyId.value, payload)
    router.push('/feedback/success')
  } catch (err: any) {
    toast.add({ severity: 'error', summary: 'Hata', detail: 'Geri bildirim gönderilemedi', life: 4000 })
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="feedback-page">
    <div v-if="isLoading" class="loading-state">
      <i class="pi pi-spin pi-spinner text-4xl text-white"></i>
    </div>

    <div v-else-if="survey" class="feedback-card">
      <div class="feedback-header">
        <div class="clinic-logo">
          <i class="pi pi-heart-fill"></i>
        </div>
        <h1>{{ survey.title }}</h1>
        <p v-if="survey.description">{{ survey.description }}</p>
        <p v-else>Deneyiminizi puanlayarak bize yardımcı olabilirsiniz.</p>
      </div>

      <form @submit.prevent="submitFeedback" class="feedback-form">
        <!-- Multi-Question Mode -->
        <template v-if="survey.questions && survey.questions.length > 0">
          <div v-for="(q, idx) in survey.questions" :key="q.id" class="question-item">
            <label class="q-label">
              {{ q.text }}
              <span v-if="q.required" class="text-danger">*</span>
            </label>

            <!-- RATING TYPE -->
            <div v-if="q.type === 'rating'" class="q-stars">
              <button
                v-for="star in 5"
                :key="star"
                type="button"
                class="star-btn"
                :class="{ filled: star <= (responses[idx].hover || responses[idx].value) }"
                @click="responses[idx].value = star"
                @mouseenter="responses[idx].hover = star"
                @mouseleave="responses[idx].hover = 0"
              >
                <i :class="star <= (responses[idx].hover || responses[idx].value) ? 'pi pi-star-fill' : 'pi pi-star'"></i>
              </button>
            </div>

            <!-- NPS TYPE -->
            <div v-else-if="q.type === 'nps'" class="q-nps">
              <div class="nps-grid">
                <button
                  v-for="val in 11"
                  :key="val - 1"
                  type="button"
                  class="nps-btn"
                  :class="{ active: responses[idx].value === (val - 1) }"
                  @click="responses[idx].value = val - 1"
                >
                  {{ val - 1 }}
                </button>
              </div>
              <div class="nps-labels">
                <span>Hiç Memnun Değilim</span>
                <span>Çok Memnunum</span>
              </div>
            </div>

            <!-- MULTIPLE CHOICE -->
            <div v-else-if="q.type === 'multiple_choice'" class="q-choice">
              <div 
                v-for="opt in q.options" 
                :key="opt" 
                class="choice-item"
                :class="{ active: responses[idx].value === opt }"
                @click="responses[idx].value = opt; responses[idx].text = opt"
              >
                <i :class="responses[idx].value === opt ? 'pi pi-check-circle' : 'pi pi-circle'"></i>
                <span>{{ opt }}</span>
              </div>
            </div>

            <!-- YES/NO -->
            <div v-else-if="q.type === 'yes_no'" class="q-yesno">
              <Button 
                label="Evet" 
                icon="pi pi-check" 
                :outlined="responses[idx].value !== 'yes'"
                @click="responses[idx].value = 'yes'; responses[idx].text = 'Evet'"
              />
              <Button 
                label="Hayır" 
                icon="pi pi-times" 
                severity="danger"
                :outlined="responses[idx].value !== 'no'"
                @click="responses[idx].value = 'no'; responses[idx].text = 'Hayır'"
              />
            </div>

            <!-- OPEN TEXT -->
            <div v-else-if="q.type === 'open_text'" class="q-text">
              <Textarea v-model="responses[idx].value" rows="3" class="w-full" placeholder="Cevabınız..." />
            </div>
          </div>
        </template>

        <!-- Legacy / Fallback Mode -->
        <template v-else>
          <div class="rating-section text-center">
            <label>Deneyiminizi Puanlayın</label>
            <div class="stars flex justify-center gap-2">
              <button
                v-for="star in 5"
                :key="star"
                type="button"
                class="star-btn"
                :class="{ filled: star <= (hoverRating || rating) }"
                @click="setRating(star)"
                @mouseenter="hoverRating = star"
                @mouseleave="hoverRating = 0"
              >
                <i :class="star <= (hoverRating || rating) ? 'pi pi-star-fill' : 'pi pi-star'"></i>
              </button>
            </div>
          </div>

          <div class="form-group mt-4">
            <label>Yorumunuz (Opsiyonel)</label>
            <Textarea v-model="comment" rows="4" class="w-full" placeholder="Görüşlerinizi bizimle paylaşın..." />
          </div>
        </template>

        <!-- Patient Info -->
        <div class="patient-section">
          <p class="section-hint">
            <i class="pi pi-info-circle"></i>
            İletişim bilgilerinizi bırakarak size özel takip yapılmasını sağlayabilirsiniz.
          </p>
          <div class="form-row">
            <div class="form-group">
              <label>Telefon (Opsiyonel)</label>
              <InputText v-model="patientPhone" placeholder="+90 5XX XXX XXXX" class="w-full" />
            </div>
            <div class="form-group">
              <label>E-posta (Opsiyonel)</label>
              <InputText v-model="patientEmail" placeholder="ornek@email.com" class="w-full" />
            </div>
          </div>
        </div>

        <Button
          type="submit"
          :label="isSubmitting ? 'Gönderiliyor...' : 'Gönder'"
          icon="pi pi-send"
          class="w-full submit-btn"
          :loading="isSubmitting"
          :disabled="!isFormValid"
        />
      </form>

      <div class="feedback-footer">
        <span>ClinicFlow ile güçlendirilmiştir</span>
      </div>
    </div>

    <div v-else class="error-state text-white text-center">
      <i class="pi pi-exclamation-triangle text-4xl mb-4"></i>
      <h2>Anket bulunamadı veya süresi dolmuş.</h2>
    </div>
  </div>
</template>

<style scoped>
.feedback-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  padding: 2rem 1rem;
}

.feedback-card {
  background: var(--surface);
  border-radius: 1.5rem;
  padding: 2.5rem;
  width: 100%;
  max-width: 550px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
}

.feedback-header {
  text-align: center;
  margin-bottom: 2.5rem;
}

.clinic-logo {
  width: 64px;
  height: 64px;
  margin: 0 auto 1.25rem;
  border-radius: 1rem;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 1.75rem;
}

.feedback-header h1 {
  font-size: 1.5rem;
  font-weight: 700;
  margin-bottom: 0.5rem;
}

.feedback-header p {
  color: var(--text-secondary);
  font-size: 0.9375rem;
}

.feedback-form {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.question-item {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.q-label {
  font-weight: 600;
  font-size: 1rem;
  color: var(--text-primary);
}

.text-danger {
  color: #ef4444;
  margin-left: 2px;
}

/* Star Rating */
.q-stars {
  display: flex;
  justify-content: center;
  gap: 0.75rem;
}

.star-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 2.5rem;
  color: #e5e7eb;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  padding: 0;
}

.star-btn.filled {
  color: #fbbf24;
  transform: scale(1.1);
}

.star-btn:hover {
  transform: scale(1.2);
}

/* NPS */
.nps-grid {
  display: grid;
  grid-template-columns: repeat(11, 1fr);
  gap: 4px;
  margin-bottom: 0.5rem;
}

.nps-btn {
  aspect-ratio: 1;
  border: 1px solid #e5e7eb;
  background: #fff;
  border-radius: 6px;
  font-weight: 600;
  font-size: 0.875rem;
  cursor: pointer;
  transition: all 0.2s;
}

.nps-btn:hover {
  border-color: #6366f1;
  color: #6366f1;
  background: #f5f3ff;
}

.nps-btn.active {
  background: #6366f1;
  color: #fff;
  border-color: #6366f1;
}

.nps-labels {
  display: flex;
  justify-content: space-between;
  font-size: 0.75rem;
  color: var(--text-muted);
}

/* Choice */
.choice-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.875rem 1rem;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  cursor: pointer;
  transition: all 0.2s;
  margin-bottom: 0.5rem;
}

.choice-item:hover {
  border-color: #6366f1;
  background: #f5f3ff;
}

.choice-item.active {
  border-color: #6366f1;
  background: #f5f3ff;
  color: #4338ca;
}

.choice-item i {
  font-size: 1.25rem;
  color: #9ca3af;
}

.choice-item.active i {
  color: #6366f1;
}

.q-yesno {
  display: flex;
  gap: 1rem;
}

.q-yesno button {
  flex: 1;
}

.patient-section {
  border-top: 1px solid #f3f4f6;
  padding-top: 1.5rem;
}

.section-hint {
  font-size: 0.75rem;
  color: var(--text-muted);
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.submit-btn {
  height: 52px;
  font-size: 1rem;
  font-weight: 600;
  border-radius: 0.75rem;
  background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
  border: none;
}

.feedback-footer {
  text-align: center;
  margin-top: 2rem;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.loading-state, .error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.w-full { width: 100%; }

@media (max-width: 640px) {
  .nps-grid {
    grid-template-columns: repeat(6, 1fr);
  }
}
</style>

