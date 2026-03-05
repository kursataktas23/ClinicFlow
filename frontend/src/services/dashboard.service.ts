import api from './api'
import type { ApiResponse } from '@/types/api.types'
import type { ClinicDashboard } from '@/types/dashboard.types'

export const dashboardService = {
    getClinicDashboard() {
        return api.get<ApiResponse<ClinicDashboard>>('/reports/dashboard')
    },
}
