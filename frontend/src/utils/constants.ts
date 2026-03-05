export const ROLES = {
    SUPER_ADMIN: 'super_admin',
    CLINIC_ADMIN: 'clinic_admin',
    DOCTOR: 'doctor',
} as const

export const SUBSCRIPTION_STATUSES = {
    INACTIVE: 'inactive',
    ACTIVE: 'active',
    PAST_DUE: 'past_due',
    CANCELED: 'canceled',
} as const

export const SUBSCRIPTION_LABELS: Record<string, string> = {
    inactive: 'Pasif',
    active: 'Aktif',
    past_due: 'Ödeme Gecikmiş',
    canceled: 'İptal Edildi',
}

export const SUBSCRIPTION_SEVERITY: Record<string, string> = {
    active: 'success',
    inactive: 'secondary',
    past_due: 'warn',
    canceled: 'danger',
}

export const ROLE_LABELS: Record<string, string> = {
    super_admin: 'Super Admin',
    clinic_admin: 'Klinik Yöneticisi',
    doctor: 'Doktor',
}
