
-- QueueLess Database Schema
-- Reference schema for creating a fresh database.
-- This file is documentation; it has not been executed against your live database.

-- 1. University Departments
CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Users: Students, Staff and Admins
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL
        CHECK (role IN ('student', 'staff', 'admin')),
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    department_id INTEGER
        REFERENCES departments(id) ON DELETE SET NULL,
    is_email_verified BOOLEAN DEFAULT FALSE
);

-- 3. Appointments
CREATE TABLE IF NOT EXISTS appointments (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES users(id),
    department_id INTEGER NOT NULL REFERENCES departments(id),
    staff_id INTEGER REFERENCES users(id),
    appointment_time TIMESTAMP NOT NULL,
    purpose TEXT,
    status VARCHAR(20) DEFAULT 'booked'
        CHECK (status IN (
            'pending',
            'booked',
            'rejected',
            'cancelled',
            'completed',
            'no_show'
        )),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Queue Tokens
-- Token numbers run per department per day (each office starts at 1),
-- so uniqueness is (department_id, queue_date, token_number).
-- Existing databases: run this migration once before deploying the
-- per-department token code:
--   ALTER TABLE queue_tokens ADD COLUMN IF NOT EXISTS department_id
--       INTEGER REFERENCES departments(id);
--   UPDATE queue_tokens q SET department_id = a.department_id
--       FROM appointments a WHERE a.id = q.appointment_id;
--   ALTER TABLE queue_tokens
--       DROP CONSTRAINT IF EXISTS queue_tokens_token_number_queue_date_key;
--   ALTER TABLE queue_tokens ADD CONSTRAINT
--       queue_tokens_department_date_token_key
--       UNIQUE (department_id, queue_date, token_number);
CREATE TABLE IF NOT EXISTS queue_tokens (
    id SERIAL PRIMARY KEY,
    appointment_id INTEGER UNIQUE NOT NULL
        REFERENCES appointments(id),
    department_id INTEGER
        REFERENCES departments(id),
    token_number INTEGER NOT NULL,
    queue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status VARCHAR(20) DEFAULT 'waiting'
        CHECK (status IN (
            'waiting',
            'called',
            'served',
            'skipped'
        )),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (department_id, queue_date, token_number)
);

-- 5. Email OTP Verification
-- Existing databases: allow the password-reset purpose once with:
--   ALTER TABLE email_otps DROP CONSTRAINT IF EXISTS
--       email_otps_purpose_check;
--   ALTER TABLE email_otps ADD CONSTRAINT email_otps_purpose_check
--       CHECK (purpose IN ('register', 'login', 'password_reset'));
CREATE TABLE IF NOT EXISTS email_otps (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    otp_hash VARCHAR(255) NOT NULL,
    purpose VARCHAR(20) NOT NULL
        CHECK (purpose IN ('register', 'login', 'password_reset')),
    expires_at TIMESTAMP NOT NULL,
    attempts INTEGER DEFAULT 0,
    consumed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Indexes
CREATE INDEX IF NOT EXISTS idx_users_email
ON users(email);

CREATE INDEX IF NOT EXISTS idx_appointments_student
ON appointments(student_id);

CREATE INDEX IF NOT EXISTS idx_appointments_department
ON appointments(department_id);

CREATE INDEX IF NOT EXISTS idx_queue_status
ON queue_tokens(status);

CREATE INDEX IF NOT EXISTS idx_email_otps_user_id
ON email_otps(user_id);

-- Confirmation
SELECT 'QueueLess database schema documented successfully!' AS message;