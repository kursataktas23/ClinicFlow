import { publicApi } from './api'
import type { ApiResponse } from '@/types/api.types'
import type { Feedback, SubmitFeedbackDTO } from '@/types/feedback.types'
import type { Survey } from '@/types/survey.types'

export const feedbackService = {
    submit(surveyId: string, data: SubmitFeedbackDTO) {
        return publicApi.post<ApiResponse<Feedback>>(`/feedback/${surveyId}`, data)
    },

    getSurvey(surveyId: string) {
        return publicApi.get<ApiResponse<Survey>>(`/feedback/${surveyId}`)
    },
}
