import api from './api'
import type { ApiResponse } from '@/types/api.types'
import type { AIDashboard, AIAlert } from '@/types/ai.types'

export const aiInsightsService = {
    getDashboard() {
        return api.get<ApiResponse<AIDashboard>>('/ai-insights/dashboard')
    },

    getAlerts(params?: { page?: number; limit?: number; status?: string; severity?: string }) {
        return api.get<ApiResponse<AIAlert[]>>('/ai-insights/alerts', { params })
    },

    getAlertDetail(alertId: string) {
        return api.get<ApiResponse<AIAlert>>(`/ai-insights/alerts/${alertId}`)
    },

    updateAlertStatus(alertId: string, status: string) {
        return api.patch<ApiResponse<AIAlert>>(`/ai-insights/alerts/${alertId}/status`, { status })
    },
}
