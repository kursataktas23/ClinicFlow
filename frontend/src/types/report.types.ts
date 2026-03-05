export interface DoctorReport {
    doctor: {
        id: string
        email: string
    }
    overall: {
        average_rating: number | null
        total_feedback: number
        response_rate: number | null
    }
    trend_30_days: {
        average_rating: number | null
        feedback_count: number
        change_from_previous: number
    }
    rating_distribution: Record<string, number>
    monthly_trend: Array<{
        month: string
        average_rating: number
        count: number
    }>
    recent_feedback: Array<PatientJourneyFeedback>
    ai_coaching: {
        strengths: string[]
        improvements: string[]
        actionItems: string[]
        overallAssessment: string
    } | null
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
    patient_name?: string | null
    patient_id?: string | null
    responses?: Array<{
        question_text: string
        question_type: string
        answer_value: string | null
        answer_text: string | null
    }>
}
