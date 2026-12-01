CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'patient' CHECK (role IN ('patient', 'doctor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'patient';

CREATE TABLE IF NOT EXISTS glucose_readings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reading_date DATE NOT NULL,
  slot VARCHAR(32) NOT NULL CHECK (
    slot IN (
      'Morning (fasting)',
      'After breakfast',
      'After lunch',
      'After dinner'
    )
  ),
  value INTEGER NOT NULL CHECK (value BETWEEN 40 AND 600),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_user_date_slot UNIQUE (user_id, reading_date, slot)
);

CREATE INDEX IF NOT EXISTS idx_glucose_readings_user_date
  ON glucose_readings (user_id, reading_date DESC);

CREATE OR REPLACE FUNCTION enforce_max_four_readings_per_day()
RETURNS TRIGGER AS $$
DECLARE
  existing_count INTEGER;
BEGIN
  -- Serialize concurrent direct writes for the same user at the database level
  PERFORM 1 FROM users WHERE id = NEW.user_id FOR UPDATE;

  SELECT COUNT(*)::int INTO existing_count
  FROM glucose_readings
  WHERE user_id = NEW.user_id
    AND reading_date = NEW.reading_date
    AND (TG_OP = 'INSERT' OR id <> NEW.id);

  IF existing_count >= 4 THEN
    RAISE EXCEPTION 'You can add only 4 readings per day.'
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_max_four_readings ON glucose_readings;
CREATE TRIGGER trg_enforce_max_four_readings
  BEFORE INSERT OR UPDATE OF user_id, reading_date
  ON glucose_readings
  FOR EACH ROW
  EXECUTE FUNCTION enforce_max_four_readings_per_day();

CREATE TABLE IF NOT EXISTS doctor_patient_assignments (
  id SERIAL PRIMARY KEY,
  doctor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_doctor_patient UNIQUE (doctor_id, patient_id),
  CONSTRAINT check_distinct_doctor_patient CHECK (doctor_id <> patient_id)
);

ALTER TABLE doctor_patient_assignments
  ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'pending';

CREATE INDEX IF NOT EXISTS idx_doctor_assignments_doctor
  ON doctor_patient_assignments (doctor_id);

CREATE INDEX IF NOT EXISTS idx_doctor_assignments_patient
  ON doctor_patient_assignments (patient_id);
