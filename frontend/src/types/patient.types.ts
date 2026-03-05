export interface Patient {
    id: string
    clinic_id: string
    phone: string | null
    email: string | null
    full_name: string | null
    first_visit_at: string
    last_visit_at: string
    total_visits: number
    churn_risk_score: number
    lifetime_avg_rating: number | null
    tags: string[]
    notes: string | null
    created_at: string
    updated_at: string
}

export interface PatientJourneyFeedback {
    id: string
    rating: number
    comment: string | null
    submitted_via: string
    sentiment: 'positive' | 'neutral' | 'negative' | 'critical' | null
    sentiment_score: number | null
    ai_summary: string | null
    ai_tags: string[]
    is_at_risk: boolean
    created_at: string
    ai_analyzed_at: string | null
    survey_title: string
    responses?: Array<{
        question_text: string
        question_type: string
        answer_value: any
        answer_text: string | null
    }>
}

export interface ChurnAnalysis {
    score: number
    riskLevel: 'low' | 'medium' | 'high' | 'critical'
    factors: string[]
    recommendedAction: string | null
    method: 'ai' | 'heuristic'
    analyzedAt: string
}

export interface PatientJourney {
    patient: Patient
    feedbacks: PatientJourneyFeedback[]
    churn: ChurnAnalysis | null
    stats: {
        total_feedbacks: number
        average_rating: number | null
        first_feedback: string | null
        last_feedback: string | null
    }
}

export interface CreatePatientDTO {
    phone?: string
    email?: string
    full_name?: string
    notes?: string
}

export interface UpdatePatientDTO {
    phone?: string
    email?: string
    full_name?: string
    notes?: string
    tags?: string[]
}
