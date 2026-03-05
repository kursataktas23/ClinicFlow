import api from './api'
import type { ApiResponse } from '@/types/api.types'
import type { Patient, PatientJourney, CreatePatientDTO, UpdatePatientDTO } from '@/types/patient.types'

export const patientService = {
    list(params?: { page?: number; limit?: number; search?: string }) {
        return api.get<ApiResponse<Patient[]>>('/patients', { params })
    },

    getById(id: string) {
        return api.get<ApiResponse<Patient>>(`/patients/${id}`)
    },

    getJourney(id: string) {
        return api.get<ApiResponse<PatientJourney>>(`/patients/${id}/journey`)
    },

    create(data: CreatePatientDTO) {
        return api.post<ApiResponse<Patient>>('/patients', data)
    },

    update(id: string, data: UpdatePatientDTO) {
        return api.put<ApiResponse<Patient>>(`/patients/${id}`, data)
    },
}
