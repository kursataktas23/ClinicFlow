export interface Feedback {
    id: string
    survey_id: string
    rating: number
    comment: string | null
    submitted_via: 'sms' | 'email' | 'link'
    ip_address: string | null
    created_at: string
}

export interface SubmitFeedbackDTO {
    rating: number
    comment?: string
    phone?: string
    email?: string
}
