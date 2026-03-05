import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { User } from '@/types/auth.types'
import { userService } from '@/services/user.service'

export const useUserStore = defineStore('user', () => {
    const users = ref<User[]>([])
    const total = ref(0)
    const totalPages = ref(0)
    const currentPage = ref(1)
    const isLoading = ref(false)

    async function fetchUsers(
        page = 1,
        limit = 20,
        filters: { role?: string; search?: string } = {},
    ) {
        isLoading.value = true
        try {
            const res = await userService.list({ page, limit, ...filters })
            users.value = res.data.data
            if (res.data.meta) {
                total.value = res.data.meta.total
                totalPages.value = res.data.meta.totalPages
                currentPage.value = res.data.meta.page
            }
        } finally {
            isLoading.value = false
        }
    }

    async function createUser(data: { email: string; password: string; role: string; fullName?: string }) {
        const res = await userService.create(data)
        await fetchUsers(currentPage.value)
        return res.data
    }

    return { users, total, totalPages, currentPage, isLoading, fetchUsers, createUser }
})
