export const ROLES = Object.freeze({
    SUPER_ADMIN: 'super_admin',
    CLINIC_ADMIN: 'clinic_admin',
    DOCTOR: 'doctor',
});

export const ALL_ROLES = Object.values(ROLES);

export const SUBSCRIPTION_STATUS = Object.freeze({
    INACTIVE: 'inactive',
    ACTIVE: 'active',
    PAST_DUE: 'past_due',
    CANCELED: 'canceled',
});

export const NOTIFICATION_TYPE = Object.freeze({
    EMAIL: 'email',
    SMS: 'sms',
});

export const NOTIFICATION_STATUS = Object.freeze({
    PENDING: 'pending',
    SENT: 'sent',
    FAILED: 'failed',
});

export const FEEDBACK_CHANNEL = Object.freeze({
    SMS: 'sms',
    EMAIL: 'email',
    LINK: 'link',
});

export const JOB_STATUS = Object.freeze({
    PENDING: 'pending',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    FAILED: 'failed',
});

export const PAGINATION = Object.freeze({
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
    MAX_LIMIT: 100,
});

export const RATE_LIMIT = Object.freeze({
    LOGIN_MAX: 5,
    LOGIN_WINDOW_SECONDS: 15 * 60,
    FEEDBACK_MAX: 5,
    FEEDBACK_WINDOW_SECONDS: 60 * 60,
    GENERAL_MAX: 100,
    GENERAL_WINDOW_SECONDS: 60,
});

export const BCRYPT_SALT_ROUNDS = 12;
