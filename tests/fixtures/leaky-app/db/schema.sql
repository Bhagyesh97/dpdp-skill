CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone VARCHAR(15),
  dob DATE,
  aadhaar_number VARCHAR(12),
  pan_number VARCHAR(10),
  marketing_consent BOOLEAN DEFAULT TRUE
);
