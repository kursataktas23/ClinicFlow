import api from './api'
import type { ApiResponse } from '@/types/api.types'
import type { Clinic } from '@/types/clinic.types'

export const clinicService = {
    getMyClinic() {
        return api.get<ApiResponse<Clinic>>('/clinics/me')
    },
}
