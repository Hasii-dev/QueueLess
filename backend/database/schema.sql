
-- 1. Users: Students, Staff and Admins
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL
        CHECK (role IN ('student', 'staff', 'admin')),
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. University Departments
CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Appointments
CREATE TABLE IF NOT EXISTS appointments (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL
        REFERENCES users(id),
    department_id INTEGER NOT NULL
        REFERENCES departments(id),
    staff_id INTEGER
        REFERENCES users(id),
    appointment_time TIMESTAMP NOT NULL,
    purpose TEXT,
    status VARCHAR(20) DEFAULT 'booked'
        CHECK (status IN (
            'booked',
            'cancelled',
            'completed',
            'no_show'
        )),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Queue Tokens
CREATE TABLE IF NOT EXISTS queue_tokens (
    id SERIAL PRIMARY KEY,
    appointment_id INTEGER UNIQUE NOT NULL
        REFERENCES appointments(id),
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
    UNIQUE (token_number, queue_date)
);

-- 5. Helpful indexes
CREATE INDEX IF NOT EXISTS idx_users_email
ON users(email);

CREATE INDEX IF NOT EXISTS idx_appointments_student
ON appointments(student_id);

CREATE INDEX IF NOT EXISTS idx_appointments_department
ON appointments(department_id);

CREATE INDEX IF NOT EXISTS idx_queue_status
ON queue_tokens(status);

-- Confirmation
SELECT 'QueueLess database tables created successfully!' AS message;
