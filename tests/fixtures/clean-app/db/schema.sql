CREATE TABLE users (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL,
  aadhaar_token TEXT, -- vault token
  created_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE consent_events (id UUID PRIMARY KEY, user_id UUID, purpose TEXT, action TEXT, notice_version TEXT);
