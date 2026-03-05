-- Link feedbacks to patient profiles
ALTER TABLE feedbacks ADD COLUMN patient_id UUID REFERENCES patients(id) ON DELETE SET NULL;
CREATE INDEX idx_feedbacks_patient_id ON feedbacks(patient_id);
