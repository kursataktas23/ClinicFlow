import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Survey, CreateSurveyDTO, UpdateSurveyDTO } from '@/types/survey.types'
import { surveyService } from '@/services/survey.service'

export const useSurveyStore = defineStore('survey', () => {
    const surveys = ref<Survey[]>([])
    const total = ref(0)
    const totalPages = ref(0)
    const currentPage = ref(1)
    const isLoading = ref(false)

    async function fetchSurveys(page = 1, limit = 20) {
        isLoading.value = true
        try {
            const res = await surveyService.list({ page, limit })
            surveys.value = res.data.data
            if (res.data.meta) {
                total.value = res.data.meta.total
                totalPages.value = res.data.meta.totalPages
                currentPage.value = res.data.meta.page
            }
        } finally {
            isLoading.value = false
        }
    }

    async function createSurvey(data: CreateSurveyDTO) {
        const res = await surveyService.create(data)
        await fetchSurveys(currentPage.value)
        return res.data
    }

    async function updateSurvey(id: string, data: UpdateSurveyDTO) {
        const res = await surveyService.update(id, data)
        await fetchSurveys(currentPage.value)
        return res.data
    }

    async function deleteSurvey(id: string) {
        await surveyService.delete(id)
        await fetchSurveys(currentPage.value)
    }

    return {
        surveys,
        total,
        totalPages,
        currentPage,
        isLoading,
        fetchSurveys,
        createSurvey,
        updateSurvey,
        deleteSurvey,
    }
})
