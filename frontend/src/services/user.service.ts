import api from './api'
import type { ApiResponse } from '@/types/api.types'
import type { User } from '@/types/auth.types'

export const userService = {
    list(params: { page?: number; limit?: number; role?: string; search?: string } = {}) {
        return api.get<ApiResponse<User[]>>('/users', { params })
    },

    create(data: { email: string; password: string; role: string; fullName?: string }) {
        return api.post<ApiResponse<User>>('/users', data)
    },
}
