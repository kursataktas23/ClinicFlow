import api from './api'
import type { ApiResponse } from '@/types/api.types'
import type { Survey, CreateSurveyDTO, UpdateSurveyDTO } from '@/types/survey.types'

export const surveyService = {
    list(params: { page?: number; limit?: number } = {}) {
        return api.get<ApiResponse<Survey[]>>('/surveys', { params })
    },

    create(data: CreateSurveyDTO) {
        return api.post<ApiResponse<Survey>>('/surveys', data)
    },

    getById(id: string) {
        return api.get<ApiResponse<Survey>>(`/surveys/${id}`)
    },

    update(id: string, data: UpdateSurveyDTO) {
        return api.put<ApiResponse<Survey>>(`/surveys/${id}`, data)
    },

    delete(id: string) {
        return api.delete(`/surveys/${id}`)
    },

    dispatchSurvey(surveyId: string, payload: { patientId: string; channels: string[] }) {
        return api.post(`/surveys/${surveyId}/dispatch`, payload)
    },
}
