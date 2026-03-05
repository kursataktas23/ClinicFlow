-- Upgrade surveys table for multi-question support
ALTER TABLE surveys ADD COLUMN questions JSONB DEFAULT '[]';
ALTER TABLE surveys ADD COLUMN description TEXT;
ALTER TABLE surveys ADD COLUMN thank_you_message TEXT DEFAULT 'Geri bildiriminiz için teşekkürler!';

-- Create survey_responses table for granular answers
CREATE TABLE survey_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    feedback_id UUID NOT NULL REFERENCES feedbacks(id) ON DELETE CASCADE,
    question_index INTEGER NOT NULL,
    question_text TEXT NOT NULL,
    question_type VARCHAR(30) NOT NULL,
    answer_value TEXT,
    answer_text TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_survey_responses_feedback_id ON survey_responses(feedback_id);
