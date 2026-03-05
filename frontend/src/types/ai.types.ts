export interface SentimentOverview {
    total_analyzed: number
    positive: number
    neutral: number
    negative: number
    critical: number
    at_risk: number
    avg_sentiment_score: number | null
}

export interface AlertStats {
    total: number
    open: number
    acknowledged: number
    resolved: number
    critical: number
    high: number
}

export interface AtRiskFeedback {
    id: string
    rating: number
    comment: string
    sentiment: 'positive' | 'neutral' | 'negative' | 'critical'
    ai_summary: string | null
    ai_suggested_response: string | null
    ai_tags: string[]
    created_at: string
    ai_analyzed_at: string
    survey_title: string
    patient_name: string | null
    patient_id: string | null
    responses?: Array<{
        question_text: string
        question_type: string
        answer_value: string | null
        answer_text: string | null
    }>
}

export interface AIDashboard {
    sentiment_overview: SentimentOverview
    alerts: AlertStats
    at_risk_feedbacks: AtRiskFeedback[]
}

export interface AIAlert {
    id: string
    clinic_id: string
    feedback_id: string
    severity: 'low' | 'medium' | 'high' | 'critical'
    title: string
    description: string
    suggested_action: string | null
    status: 'open' | 'acknowledged' | 'resolved' | 'dismissed'
    resolved_by: string | null
    resolved_at: string | null
    created_at: string
    updated_at: string
    rating: number
    comment: string
    submitted_via: string
    feedback_date: string
    patient_name: string | null
    patient_id: string | null
    responses?: Array<{
        question_text: string
        question_type: string
        answer_value: string | null
        answer_text: string | null
    }>
}

export interface AICoaching {
    strengths: string[]
    improvements: string[]
    actionItems: string[]
    overallAssessment: string
}
