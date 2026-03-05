import api from './api'
import type { ApiResponse } from '@/types/api.types'
import type { Clinic } from '@/types/clinic.types'

export const adminService = {
    listClinics(params: { page?: number; limit?: number; status?: string } = {}) {
        return api.get<ApiResponse<Clinic[]>>('/admin/clinics', { params })
    },
}
