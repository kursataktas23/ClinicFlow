export type QuestionType = 'rating' | 'nps' | 'multiple_choice' | 'open_text' | 'yes_no'

export interface SurveyQuestion {
    id: string
    type: QuestionType
    text: string
    required: boolean
    options?: string[]
    min?: number
    max?: number
}

export interface Survey {
    id: string
    clinic_id: string
    title: string
    description?: string
    questions: SurveyQuestion[]
    thank_you_message?: string
    is_active: boolean
    created_at: string
    updated_at: string
}

export interface CreateSurveyDTO {
    title: string
    description?: string
    questions?: SurveyQuestion[]
    thank_you_message?: string
}

export interface UpdateSurveyDTO {
    title?: string
    description?: string
    questions?: SurveyQuestion[]
    thank_you_message?: string
    is_active?: boolean
}
