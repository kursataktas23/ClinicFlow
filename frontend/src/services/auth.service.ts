import api from './api'
import type { ApiResponse, PaginationMeta } from '@/types/api.types'
import type { LoginDTO, RegisterDTO, LoginResponse, RegisterResponse } from '@/types/auth.types'

export const authService = {
    login(data: LoginDTO) {
        return api.post<ApiResponse<LoginResponse>>('/auth/login', data)
    },

    register(data: RegisterDTO) {
        return api.post<ApiResponse<RegisterResponse>>('/auth/register', data)
    },

    refresh(refreshToken: string) {
        return api.post<ApiResponse<{ access_token: string }>>('/auth/refresh', {
            refresh_token: refreshToken,
        })
    },
}
