-- AI Sentiment Analysis fields on feedbacks
ALTER TABLE feedbacks
  ADD COLUMN sentiment VARCHAR(20) CHECK (sentiment IN ('positive', 'neutral', 'negative', 'critical')),
  ADD COLUMN sentiment_score NUMERIC(4,3) CHECK (sentiment_score BETWEEN -1 AND 1),
  ADD COLUMN ai_tags TEXT[] DEFAULT '{}',
  ADD COLUMN ai_summary TEXT,
  ADD COLUMN ai_suggested_response TEXT,
  ADD COLUMN ai_analyzed_at TIMESTAMP,
  ADD COLUMN is_at_risk BOOLEAN DEFAULT FALSE;

CREATE INDEX idx_feedbacks_sentiment ON feedbacks(sentiment);
CREATE INDEX idx_feedbacks_is_at_risk ON feedbacks(is_at_risk);

-- AI Alerts table
CREATE TABLE ai_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    feedback_id UUID NOT NULL REFERENCES feedbacks(id) ON DELETE CASCADE,
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    suggested_action TEXT,
    status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved', 'dismissed')),
    resolved_by UUID REFERENCES users(id),
    resolved_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_ai_alerts_clinic_id ON ai_alerts(clinic_id);
CREATE INDEX idx_ai_alerts_status ON ai_alerts(status);
CREATE INDEX idx_ai_alerts_severity ON ai_alerts(severity);
CREATE INDEX idx_ai_alerts_created_at ON ai_alerts(created_at);
