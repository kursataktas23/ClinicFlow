import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User } from '@/types/auth.types'
import { authService } from '@/services/auth.service'
import router from '@/router'

export const useAuthStore = defineStore('auth', () => {
    const user = ref<User | null>(null)
    const accessToken = ref<string | null>(localStorage.getItem('accessToken'))
    const refreshToken = ref<string | null>(localStorage.getItem('refreshToken'))
    const isLoading = ref(false)

    const isAuthenticated = computed(() => !!accessToken.value && !!user.value)
    const userRole = computed(() => user.value?.role ?? null)
    const isClinicAdmin = computed(() => user.value?.role === 'clinic_admin')
    const isDoctor = computed(() => user.value?.role === 'doctor')
    const isSuperAdmin = computed(() => user.value?.role === 'super_admin')

    function setTokens(access: string, refresh: string) {
        accessToken.value = access
        refreshToken.value = refresh
        localStorage.setItem('accessToken', access)
        localStorage.setItem('refreshToken', refresh)
    }

    function clearAuth() {
        user.value = null
        accessToken.value = null
        refreshToken.value = null
        localStorage.removeItem('accessToken')
        localStorage.removeItem('refreshToken')
    }

    async function login(email: string, password: string) {
        isLoading.value = true
        try {
            const res = await authService.login({ email, password })
            const { user: userData, tokens } = res.data.data
            user.value = userData
            setTokens(tokens.access_token, tokens.refresh_token)
            return res.data
        } finally {
            isLoading.value = false
        }
    }

    async function register(email: string, password: string, clinicName: string) {
        isLoading.value = true
        try {
            const res = await authService.register({ email, password, clinic_name: clinicName })
            const { user: userData, tokens } = res.data.data
            user.value = userData
            setTokens(tokens.access_token, tokens.refresh_token)
            return res.data
        } finally {
            isLoading.value = false
        }
    }

    async function refresh() {
        if (!refreshToken.value) throw new Error('No refresh token')
        const res = await authService.refresh(refreshToken.value)
        const newAccessToken = res.data.data.access_token
        accessToken.value = newAccessToken
        localStorage.setItem('accessToken', newAccessToken)
    }

    function logout() {
        clearAuth()
        router.push('/auth/login')
    }

    // Initialize user from token payload on app start
    function initFromToken() {
        const token = accessToken.value
        if (!token) return
        try {
            const parts = token.split('.')
            if (parts.length < 2) { clearAuth(); return }
            const payload = JSON.parse(atob(parts[1]!))
            user.value = {
                id: payload.sub,
                email: payload.email,
                role: payload.role,
                clinic_id: payload.clinic_id,
                is_active: true,
                last_login_at: null,
                created_at: '',
            }
        } catch {
            clearAuth()
        }
    }

    return {
        user,
        accessToken,
        refreshToken,
        isLoading,
        isAuthenticated,
        userRole,
        isClinicAdmin,
        isDoctor,
        isSuperAdmin,
        login,
        register,
        refresh,
        logout,
        initFromToken,
    }
})
