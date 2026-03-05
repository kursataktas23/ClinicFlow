import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Clinic } from '@/types/clinic.types'
import { clinicService } from '@/services/clinic.service'

export const useClinicStore = defineStore('clinic', () => {
    const clinic = ref<Clinic | null>(null)
    const isLoading = ref(false)

    async function fetchClinic() {
        isLoading.value = true
        try {
            const res = await clinicService.getMyClinic()
            clinic.value = res.data.data
        } finally {
            isLoading.value = false
        }
    }

    function $reset() {
        clinic.value = null
        isLoading.value = false
    }

    return { clinic, isLoading, fetchClinic, $reset }
})
