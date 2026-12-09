BEGIN;

-- =============================================
-- GoalFlow Database Schema
-- Version: 1.0.0
-- Inspired by ISKCON's Sadhana Chart
-- =============================================

-- 1. Users

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- 2. Standard package templates

CREATE TABLE package_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    category VARCHAR(50),
    icon VARCHAR(50),
    color VARCHAR(20),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Standard goal templates

CREATE TABLE goal_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(150) NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL,
    tracking_type VARCHAR(20) NOT NULL
        CHECK (tracking_type IN (
            'completion', 'counter', 'duration', 'quantity'
        )),
    target NUMERIC(12,2) NOT NULL CHECK (target > 0),
    unit VARCHAR(30),
    frequency VARCHAR(20) NOT NULL DEFAULT 'daily'
        CHECK (frequency IN ('daily', 'weekly', 'monthly')),
    weight NUMERIC(5,2) NOT NULL DEFAULT 1 CHECK (weight > 0),
    icon VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Package and goal template relationships

CREATE TABLE package_template_goals (
    package_template_id UUID NOT NULL
        REFERENCES package_templates(id) ON DELETE CASCADE,
    goal_template_id UUID NOT NULL
        REFERENCES goal_templates(id) ON DELETE CASCADE,
    display_order INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (package_template_id, goal_template_id)
);

-- 5. Personalised user packages

CREATE TABLE user_packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    template_id UUID
        REFERENCES package_templates(id) ON DELETE SET NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (id, user_id)
);

-- 6. Personal goals

CREATE TABLE goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    package_id UUID,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL,
    tracking_type VARCHAR(20) NOT NULL
        CHECK (tracking_type IN (
            'completion', 'counter', 'duration', 'quantity'
        )),
    target NUMERIC(12,2) NOT NULL CHECK (target > 0),
    unit VARCHAR(30),
    frequency VARCHAR(20) NOT NULL DEFAULT 'daily'
        CHECK (frequency IN ('daily', 'weekly', 'monthly')),
    weight NUMERIC(5,2) NOT NULL DEFAULT 1 CHECK (weight > 0),
    icon VARCHAR(50),
    color VARCHAR(20),
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (id, user_id),
    FOREIGN KEY (package_id, user_id)
        REFERENCES user_packages(id, user_id),
    CHECK (end_date IS NULL OR end_date >= start_date)
);

-- 7. Activity records

CREATE TABLE activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    goal_id UUID NOT NULL,
    value NUMERIC(12,2) NOT NULL CHECK (value > 0),
    activity_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    FOREIGN KEY (goal_id, user_id)
        REFERENCES goals(id, user_id) ON DELETE CASCADE
);

-- 8. Goal reminders

CREATE TABLE reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    goal_id UUID,
    title VARCHAR(150) NOT NULL,
    message TEXT,
    reminder_time TIME NOT NULL,
    repeat_days INTEGER[] NOT NULL
        DEFAULT ARRAY[1,2,3,4,5,6,7],
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    FOREIGN KEY (goal_id, user_id)
        REFERENCES goals(id, user_id) ON DELETE CASCADE,
    CHECK (
        repeat_days <@ ARRAY[1,2,3,4,5,6,7]
    )
);

-- 9. User preferences

CREATE TABLE user_preferences (
    user_id UUID PRIMARY KEY
        REFERENCES users(id) ON DELETE CASCADE,
    theme VARCHAR(20) NOT NULL DEFAULT 'dark'
        CHECK (theme IN ('light', 'dark', 'system')),
    timezone VARCHAR(100) NOT NULL DEFAULT 'Europe/London',
    notifications_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    weekly_review_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Performance indexes

CREATE INDEX idx_user_packages_user
    ON user_packages(user_id);

CREATE INDEX idx_goals_user
    ON goals(user_id);

CREATE INDEX idx_goals_package
    ON goals(package_id);

CREATE INDEX idx_activity_logs_goal
    ON activity_logs(goal_id);

CREATE INDEX idx_activity_logs_user_date
    ON activity_logs(user_id, activity_date);

CREATE INDEX idx_reminders_user
    ON reminders(user_id);

-- 11. Automatic timestamp management

CREATE OR REPLACE FUNCTION update_modified_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION update_modified_timestamp();

CREATE TRIGGER package_templates_updated_at
BEFORE UPDATE ON package_templates
FOR EACH ROW EXECUTE FUNCTION update_modified_timestamp();

CREATE TRIGGER user_packages_updated_at
BEFORE UPDATE ON user_packages
FOR EACH ROW EXECUTE FUNCTION update_modified_timestamp();

CREATE TRIGGER goals_updated_at
BEFORE UPDATE ON goals
FOR EACH ROW EXECUTE FUNCTION update_modified_timestamp();

CREATE TRIGGER activity_logs_updated_at
BEFORE UPDATE ON activity_logs
FOR EACH ROW EXECUTE FUNCTION update_modified_timestamp();

CREATE TRIGGER reminders_updated_at
BEFORE UPDATE ON reminders
FOR EACH ROW EXECUTE FUNCTION update_modified_timestamp();

CREATE TRIGGER user_preferences_updated_at
BEFORE UPDATE ON user_preferences
FOR EACH ROW EXECUTE FUNCTION update_modified_timestamp();

COMMIT;