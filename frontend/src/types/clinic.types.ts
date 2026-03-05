export interface Clinic {
    id: string
    name: string
    subscription_status: SubscriptionStatus
    subscription_plan: string | null
    subscription_ends_at: string | null
    is_active: boolean
    created_at: string
    updated_at: string
}

export type SubscriptionStatus = 'inactive' | 'active' | 'past_due' | 'canceled'
