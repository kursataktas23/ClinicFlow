import api from './api'
import type { ApiResponse } from '@/types/api.types'
import type { CheckoutResponse } from '@/types/billing.types'

export const billingService = {
    createCheckout() {
        return api.post<ApiResponse<CheckoutResponse>>('/billing/create-checkout')
    },
}
