import api from './api'
import type { ApiResponse } from '@/types/api.types'
import type { DoctorReport } from '@/types/report.types'

export const reportService = {
    getDoctorReport(doctorId: string) {
        return api.get<ApiResponse<DoctorReport>>(`/reports/doctor/${doctorId}`)
    },
}
