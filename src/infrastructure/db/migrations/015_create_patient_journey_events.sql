-- Patient journey events for tracking all interactions
CREATE TABLE patient_journey_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL,
    event_data JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_journey_events_patient ON patient_journey_events(patient_id, created_at DESC);
CREATE INDEX idx_journey_events_clinic ON patient_journey_events(clinic_id);
CREATE INDEX idx_journey_events_type ON patient_journey_events(event_type);
