CREATE TABLE stations (
  id TEXT PRIMARY KEY,
  station_name TEXT NOT NULL,          -- plots are named after rivers and rice varieties
  dob_cm INTEGER NOT NULL,             -- depth of bore, centimetres
  soil_type TEXT NOT NULL
);
CREATE TABLE readings (
  station_id TEXT REFERENCES stations(id),
  taken_at TIMESTAMPTZ NOT NULL,
  moisture_pct NUMERIC, ph NUMERIC, temp_c NUMERIC,
  operator TEXT NOT NULL CHECK (operator IN ('auto', 'calibration'))
);
INSERT INTO stations VALUES ('KA-01', 'Kaveri', 45, 'red loam'), ('KA-02', 'Lakshmi Sona', 60, 'black clay'), ('KA-03', 'Jaya', 45, 'red loam');
