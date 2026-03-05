import axios from 'axios'
import { useAuthStore } from '@/stores/auth.store'
import router from '@/router'

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    headers: { 'Content-Type': 'application/json' },
    timeout: 15000,
})

// Public API instance (no auth header) — used for feedback
export const publicApi = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    headers: { 'Content-Type': 'application/json' },
    timeout: 15000,
})

// Request interceptor — attach bearer token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('accessToken')
        if (token) {
            config.headers.Authorization = `Bearer ${token}`
        }
        return config
    },
    (error) => Promise.reject(error),
)

let isRefreshing = false
let failedQueue: Array<{
    resolve: (value?: unknown) => void
    reject: (reason?: unknown) => void
}> = []

const processQueue = (error: unknown) => {
    failedQueue.forEach((prom) => {
        if (error) {
            prom.reject(error)
        } else {
            prom.resolve()
        }
    })
    failedQueue = []
}

// Response interceptor — handle 401 refresh, 402 billing redirect
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config

        // 401 — try token refresh
        if (error.response?.status === 401 && !originalRequest._retry) {
            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject })
                }).then(() => api(originalRequest))
            }

            originalRequest._retry = true
            isRefreshing = true

            try {
                const authStore = useAuthStore()
                await authStore.refresh()
                processQueue(null)
                return api(originalRequest)
            } catch (refreshError) {
                processQueue(refreshError)
                const authStore = useAuthStore()
                authStore.logout()
                router.push({ path: '/auth/login', query: { redirect: router.currentRoute.value.fullPath } })
                return Promise.reject(refreshError)
            } finally {
                isRefreshing = false
            }
        }

        // 402 — subscription required
        if (error.response?.status === 402) {
            router.push({ path: '/billing', query: { reason: 'subscription_required' } })
            return Promise.reject(error)
        }

        return Promise.reject(error)
    },
)

export default api
