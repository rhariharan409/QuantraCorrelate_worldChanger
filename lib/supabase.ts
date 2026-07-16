import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) {
  throw new Error(
    'CRITICAL: NEXT_PUBLIC_SUPABASE_URL environment variable is missing. Supabase initialization failed.'
  );
}

if (!supabaseServiceKey) {
  throw new Error(
    'CRITICAL: SUPABASE_SERVICE_ROLE_KEY environment variable is missing. Supabase initialization failed.'
  );
}

export interface TelemetryEvent {
  id: string;
  user_id: string;
  session_id: string;
  event_type: string;
  device_id: string;
  ip_address: string | null;
  location: string | null;
  is_new_device: boolean;
  is_new_location: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  session_id: string;
  amount: number;
  beneficiary_id: string;
  is_new_beneficiary: boolean;
  created_at: string;
}

export interface UserBaseline {
  id: string;
  user_id: string;
  avg_transaction_amount: number;
  common_locations: { location: string; count: number }[];
  common_devices: { device_id: string; count: number }[];
  typical_login_hours: { hour: number; count: number }[];
  updated_at: string;
}

export interface RiskDecision {
  id: string;
  user_id: string; // user_id or employee_id
  session_id: string | null;
  risk_score: number;
  confidence_score: number;
  action: 'allow' | 'step_up' | 'block';
  reasoning: string | null;
  preferred_language: string | null;
  customer_facing_message: string | null;
  created_at: string;
}

export interface Feedback {
  id: string;
  decision_id: string;
  customer_confirmed: boolean;
  created_at: string;
}

export interface PrivilegedAccessLog {
  id: string;
  employee_id: string;
  role: string;
  action_type: string;
  records_accessed: number;
  access_time: string;
  is_off_hours: boolean;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      telemetry_events: {
        Row: TelemetryEvent;
        Insert: Omit<TelemetryEvent, 'id' | 'created_at'>;
        Update: Partial<Omit<TelemetryEvent, 'id'>>;
      };
      transactions: {
        Row: Transaction;
        Insert: Omit<Transaction, 'id' | 'created_at'>;
        Update: Partial<Omit<Transaction, 'id'>>;
      };
      user_baselines: {
        Row: UserBaseline;
        Insert: Omit<UserBaseline, 'id' | 'updated_at'>;
        Update: Partial<Omit<UserBaseline, 'id'>>;
      };
      risk_decisions: {
        Row: RiskDecision;
        Insert: Omit<RiskDecision, 'id' | 'created_at'>;
        Update: Partial<Omit<RiskDecision, 'id'>>;
      };
      feedback: {
        Row: Feedback;
        Insert: Omit<Feedback, 'id' | 'created_at'>;
        Update: Partial<Omit<Feedback, 'id'>>;
      };
      privileged_access_logs: {
        Row: PrivilegedAccessLog;
        Insert: Omit<PrivilegedAccessLog, 'id' | 'created_at'>;
        Update: Partial<Omit<PrivilegedAccessLog, 'id'>>;
      };
    };
  };
}

export const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});
