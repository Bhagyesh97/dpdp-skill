CREATE TABLE patients (
  id UUID PRIMARY KEY,
  full_name_enc BYTEA NOT NULL,        -- field encryption, key in KMS
  dob DATE NOT NULL,
  guardian_phone_enc BYTEA NOT NULL,
  aadhaar_token TEXT                   -- opaque reference from the licensed vault; the number itself is never received here
);
CREATE TABLE consent_events (
  id UUID PRIMARY KEY, patient_id UUID NOT NULL, purpose TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('given', 'withdrawn')),
  notice_version TEXT NOT NULL, lang TEXT NOT NULL, at TIMESTAMPTZ NOT NULL DEFAULT now()
);
REVOKE UPDATE, DELETE ON consent_events FROM app;
CREATE TABLE erasure_hold (patient_id UUID, payload_enc BYTEA, processed_at TIMESTAMPTZ, purge_after TIMESTAMPTZ);
REVOKE ALL ON erasure_hold FROM app;   -- only the hold_admin role, every read logged
