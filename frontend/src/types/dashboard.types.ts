export interface HealthScore {
    score: number
    components: {
        rating: number
        trend: number
        sentiment: number
        retention: number
    }
}

export interface DashboardStats {
    total_feedbacks: number
    overall_avg_rating: number | null
    avg_30d_rating: number | null
    total_patients: number
}

export interface SentimentDist {
    positive: number
    neutral: number
    negative: number
    critical: number
    at_risk: number
}

export interface ChurnOverview {
    total: number
    high_risk: number
    medium_risk: number
    low_risk: number
    avg_churn_score: number
}

export interface HeatmapCell {
    day_of_week: number
    hour: number
    count: number
}

export interface DashboardFeedback {
    id: string
    rating: number
    comment: string | null
    submitted_via: string
    sentiment: string | null
    ai_summary: string | null
    ai_tags: string[]
    is_at_risk: boolean
    created_at: string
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

export interface PendingAction {
    id: string
    severity: string
    title: string
    description: string
    suggested_action: string | null
    created_at: string
    patient_name?: string | null
    patient_id?: string | null
}

export interface QuestionBreakdown {
    question_text: string
    question_type: string
    avg_value: string | null
    total_answers: number
    top_choice: string | null
}

export interface ClinicDashboard {
    health_score: HealthScore
    stats: DashboardStats
    sentiment: SentimentDist
    churn_overview: ChurnOverview
    heatmap: HeatmapCell[]
    question_breakdown: QuestionBreakdown[]
    recent_feedbacks: DashboardFeedback[]
    pending_actions: PendingAction[]
}
