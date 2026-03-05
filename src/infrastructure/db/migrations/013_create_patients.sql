-- Patient profiles for journey tracking
CREATE TABLE patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    phone VARCHAR(20),
    email VARCHAR(255),
    full_name VARCHAR(255),
    first_visit_at TIMESTAMP DEFAULT NOW(),
    last_visit_at TIMESTAMP DEFAULT NOW(),
    total_visits INTEGER DEFAULT 1,
    churn_risk_score NUMERIC(4,3) DEFAULT 0,
    lifetime_avg_rating NUMERIC(3,2),
    tags TEXT[] DEFAULT '{}',
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Unique partial indexes for matching (phone/email per clinic)
CREATE UNIQUE INDEX idx_patients_clinic_phone ON patients(clinic_id, phone) WHERE phone IS NOT NULL;
CREATE UNIQUE INDEX idx_patients_clinic_email ON patients(clinic_id, email) WHERE email IS NOT NULL;
CREATE INDEX idx_patients_clinic_id ON patients(clinic_id);
CREATE INDEX idx_patients_churn_risk ON patients(churn_risk_score DESC);
CREATE INDEX idx_patients_last_visit ON patients(last_visit_at DESC);
