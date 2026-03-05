export interface User {
    id: string
    email: string
    role: UserRole
    clinic_id: string | null
    is_active: boolean
    last_login_at: string | null
    created_at: string
}

export type UserRole = 'super_admin' | 'clinic_admin' | 'doctor'

export interface LoginDTO {
    email: string
    password: string
}

export interface RegisterDTO {
    email: string
    password: string
    clinic_name: string
}

export interface AuthTokens {
    access_token: string
    refresh_token: string
}

export interface LoginResponse {
    user: User
    tokens: AuthTokens
}

export interface RegisterResponse {
    user: User
    clinic: {
        id: string
        name: string
        subscription_status: string
    }
    tokens: AuthTokens
}
