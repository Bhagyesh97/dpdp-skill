-- DPDP starting schema, PostgreSQL 13+. Adapt names and types to the project; add foreign keys to your users table.
-- Assumes users.id is UUID; change user_id and subject_id if yours is an integer.
-- Held copies of erased users belong in a separate schema that "app" cannot read (REVOKE ALL ON SCHEMA held FROM app);
-- the purge job runs under its own role. See references/build.md, section 3.
-- Create the "app" role (your application's role) before running the grants at the end.

CREATE TABLE notices (                          -- s.5, r.3: what the person was shown
  version      TEXT NOT NULL,
  language     TEXT NOT NULL,                   -- BCP 47: en, hi, ta ...
  body         TEXT NOT NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (version, language)
);

CREATE TABLE consent_events (                   -- s.6(10): append-only proof
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id        UUID NOT NULL,
  purpose        TEXT NOT NULL,                 -- key from the purpose list
  action         TEXT NOT NULL CHECK (action IN ('given', 'denied', 'withdrawn')),
  notice_version TEXT NOT NULL,
  language       TEXT NOT NULL,
  source         TEXT NOT NULL,                 -- signup, settings, support, consent_manager
  given_by       TEXT NOT NULL DEFAULT 'self' CHECK (given_by IN ('self', 'parent', 'guardian')),
  occurred_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (notice_version, language) REFERENCES notices (version, language)
);
CREATE INDEX consent_events_latest ON consent_events (user_id, purpose, id DESC);

CREATE VIEW current_consents AS
  SELECT DISTINCT ON (user_id, purpose) user_id, purpose, action, notice_version, occurred_at
  FROM consent_events ORDER BY user_id, purpose, id DESC;

CREATE TABLE guardian_verifications (           -- s.9(1), r.10, r.11: the result, never the ID document
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      UUID NOT NULL,                   -- the child, or person with a lawful guardian
  relationship TEXT NOT NULL CHECK (relationship IN ('parent', 'lawful_guardian')),
  method       TEXT NOT NULL CHECK (method IN ('existing_verified_user', 'details_provided', 'virtual_token', 'guardianship_order')),
  reference    TEXT,                            -- token or transaction reference
  verified_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE privacy_requests (                 -- s.11 to s.14, r.14
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     UUID NOT NULL,
  type        TEXT NOT NULL CHECK (type IN ('access', 'correction', 'erasure', 'nomination', 'grievance')),
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'done', 'refused')),
  reason      TEXT,                             -- needed when refused
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  due_at      TIMESTAMPTZ NOT NULL DEFAULT now() + INTERVAL '30 days',  -- internal target
  closed_at   TIMESTAMPTZ,
  CHECK (due_at <= received_at + INTERVAL '90 days'),                   -- r.14(3) ceiling for grievances
  CHECK (status <> 'refused' OR reason IS NOT NULL)
);

CREATE TABLE erasure_holds (                    -- s.8(7) with r.8(3)
  id                 BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id            UUID NOT NULL,
  category           TEXT NOT NULL,             -- orders, kyc, access_logs ...
  last_processed_at  TIMESTAMPTZ NOT NULL,
  other_law          TEXT,                      -- name the law when it needs longer than one year
  other_law_until    TIMESTAMPTZ,
  purge_after        TIMESTAMPTZ NOT NULL,
  purged_at          TIMESTAMPTZ,
  CHECK (purge_after >= last_processed_at + INTERVAL '1 year'),
  CHECK ((other_law IS NULL) = (other_law_until IS NULL)),
  CHECK (other_law_until IS NULL OR purge_after >= other_law_until)
);
CREATE INDEX erasure_holds_due ON erasure_holds (purge_after) WHERE purged_at IS NULL;

CREATE TABLE processor_instructions (           -- s.6(6), s.8(7)(b): prove processors were told
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id         UUID NOT NULL,
  processor       TEXT NOT NULL,
  instruction     TEXT NOT NULL CHECK (instruction IN ('stop', 'erase', 'correct')),
  purpose         TEXT,
  vendor_ref      TEXT,                         -- the person's ID at the vendor; clear it once acknowledged
  send_after      TIMESTAMPTZ NOT NULL DEFAULT now(),  -- set to the purge date when the vendor must hold first
  sent_at         TIMESTAMPTZ,
  acknowledged_at TIMESTAMPTZ,
  attempts        INT NOT NULL DEFAULT 0
);

CREATE TABLE personal_data_access_log (         -- r.6(1)(c), r.6(1)(e): keep at least one year; IDs only
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id    TEXT NOT NULL,
  subject_id  UUID NOT NULL,
  resource    TEXT NOT NULL,
  action      TEXT NOT NULL,
  reason      TEXT,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE breaches (                         -- s.8(6), r.7
  id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  aware_at             TIMESTAMPTZ NOT NULL,
  summary              TEXT NOT NULL,
  cert_in_reported_at  TIMESTAMPTZ,
  board_intimated_at   TIMESTAMPTZ,
  board_report_due_at  TIMESTAMPTZ NOT NULL,    -- aware_at + 72 hours
  board_reported_at    TIMESTAMPTZ,
  people_informed_at   TIMESTAMPTZ,
  closed_at            TIMESTAMPTZ
);

-- The application can add history but not rewrite it.
GRANT SELECT, INSERT ON consent_events, personal_data_access_log TO app;
GRANT SELECT ON notices, current_consents TO app;
REVOKE UPDATE, DELETE, TRUNCATE ON consent_events, personal_data_access_log FROM app;
