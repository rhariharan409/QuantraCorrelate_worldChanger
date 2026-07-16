-- 1. Create telemetry_events table
CREATE TABLE IF NOT EXISTS telemetry_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    session_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    device_id TEXT NOT NULL,
    ip_address TEXT,
    location TEXT,
    is_new_device BOOLEAN DEFAULT false,
    is_new_location BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    session_id TEXT NOT NULL,
    amount NUMERIC NOT NULL,
    beneficiary_id TEXT NOT NULL,
    is_new_beneficiary BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Create user_baselines table
CREATE TABLE IF NOT EXISTS user_baselines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT UNIQUE NOT NULL,
    avg_transaction_amount NUMERIC NOT NULL DEFAULT 0,
    common_locations JSONB NOT NULL DEFAULT '[]'::jsonb,
    common_devices JSONB NOT NULL DEFAULT '[]'::jsonb,
    typical_login_hours JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Create risk_decisions table (with localized extensions)
CREATE TABLE IF NOT EXISTS risk_decisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL, -- Holds user_id or employee_id depending on correlation context
    session_id TEXT, -- Nullable for employee context
    risk_score NUMERIC NOT NULL,
    confidence_score NUMERIC NOT NULL,
    action TEXT NOT NULL,
    reasoning TEXT,
    preferred_language TEXT DEFAULT 'en',
    customer_facing_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Create feedback table
CREATE TABLE IF NOT EXISTS feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    decision_id UUID NOT NULL REFERENCES risk_decisions(id) ON DELETE CASCADE,
    customer_confirmed BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Create privileged_access_logs table
CREATE TABLE IF NOT EXISTS privileged_access_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id TEXT NOT NULL,
    role TEXT NOT NULL,
    action_type TEXT NOT NULL,
    records_accessed INTEGER NOT NULL,
    access_time TIMESTAMPTZ NOT NULL,
    is_off_hours BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_telemetry_events_user_id ON telemetry_events(user_id);
CREATE INDEX IF NOT EXISTS idx_telemetry_events_session_id ON telemetry_events(session_id);

CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_session_id ON transactions(session_id);

CREATE INDEX IF NOT EXISTS idx_user_baselines_user_id ON user_baselines(user_id);

CREATE INDEX IF NOT EXISTS idx_risk_decisions_user_id ON risk_decisions(user_id);
CREATE INDEX IF NOT EXISTS idx_risk_decisions_session_id ON risk_decisions(session_id);

CREATE INDEX IF NOT EXISTS idx_feedback_decision_id ON feedback(decision_id);

CREATE INDEX IF NOT EXISTS idx_privileged_access_logs_employee_id ON privileged_access_logs(employee_id);
CREATE INDEX IF NOT EXISTS idx_privileged_access_logs_role ON privileged_access_logs(role);

-- 8. Enable Row-Level Security (RLS) on all tables
ALTER TABLE telemetry_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_baselines ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE privileged_access_logs ENABLE ROW LEVEL SECURITY;

-- 9. Create policies allowing full access to service_role (used by our secure backend)
CREATE POLICY "service_role_all_telemetry" ON telemetry_events TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_transactions" ON transactions TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_baselines" ON user_baselines TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_risk_decisions" ON risk_decisions TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_feedback" ON feedback TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "service_role_all_privileged" ON privileged_access_logs TO service_role USING (true) WITH CHECK (true);
