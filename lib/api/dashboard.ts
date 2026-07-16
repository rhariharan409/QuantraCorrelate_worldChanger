export interface DashboardSummary {
  total_sessions: number;
  allow_count: number;
  step_up_count: number;
  blocked_count: number;
  fraud_rate: number;
  false_positive_rate: number;
  top_countries: { country: string; count: number }[];
  top_devices: { device: string; count: number }[];
  average_confidence: number;
  average_risk: number;
  isDemoMode?: boolean;
}

export interface DecisionRecord {
  id: string;
  user_id: string;
  session_id: string | null;
  risk_score: number;
  confidence_score: number;
  action: 'allow' | 'step_up' | 'block';
  reasoning: string | null;
  preferred_language: string | null;
  customer_facing_message: string | null;
  created_at: string;
  feedback?: { customer_confirmed: boolean }[];
}

// Inline fallback data for Demo Mode
export const MOCK_SUMMARY: DashboardSummary = {
  total_sessions: 42,
  allow_count: 28,
  step_up_count: 10,
  blocked_count: 4,
  fraud_rate: 9.52,
  false_positive_rate: 14.28,
  top_countries: [
    { country: 'New York, USA', count: 18 },
    { country: 'London, UK', count: 12 },
    { country: 'Mumbai, India', count: 8 },
    { country: 'Tokyo, Japan', count: 3 },
    { country: 'Lagos, Nigeria', count: 1 },
  ],
  top_devices: [
    { device: 'dev_macbook_pro', count: 16 },
    { device: 'dev_thinkpad_t14', count: 12 },
    { device: 'dev_iphone_15', count: 10 },
    { device: 'dev_work_laptop_new', count: 3 },
    { device: 'dev_unknown_hacker_pc', count: 1 },
  ],
  average_confidence: 84.6,
  average_risk: 32.4,
  isDemoMode: true,
};

export const MOCK_DECISIONS: DecisionRecord[] = [
  {
    id: 'd1-uuid',
    user_id: 'usr_1',
    session_id: 'sess_legit_user_1_1',
    risk_score: 10,
    confidence_score: 95,
    action: 'allow',
    reasoning: 'Session matching standard baseline profile. Normal login hour, usual MAC client device, and typical New York geolocation logged.',
    preferred_language: 'en',
    customer_facing_message: 'Your login is verified.',
    created_at: new Date(Date.now() - 5 * 60000).toISOString(),
  },
  {
    id: 'd2-uuid',
    user_id: 'usr_2',
    session_id: 'sess_ambig_travel_usr_2',
    risk_score: 60,
    confidence_score: 82,
    action: 'step_up',
    reasoning: 'Rule trigger: New Tokyo location and new iPhone device detected. However, amount remains standard and target is an existing family beneficiary.',
    preferred_language: 'ja',
    customer_facing_message: '東京からの新しいログインと送金のリクエストを確認してください。',
    created_at: new Date(Date.now() - 30 * 60000).toISOString(),
  },
  {
    id: 'd3-uuid',
    user_id: 'usr_3',
    session_id: 'sess_fraud_ato_usr_3',
    risk_score: 95,
    confidence_score: 98,
    action: 'block',
    reasoning: 'CRITICAL ALERT: Geolocation hop to Lagos, Nigeria with an unrecognized Hacker PC client at 3:00 AM, requesting 8x average transaction limit.',
    preferred_language: 'en',
    customer_facing_message: 'Security alert: Unrecognized login blocked. Please verify your profile.',
    created_at: new Date(Date.now() - 120 * 60000).toISOString(),
    feedback: [{ customer_confirmed: false }],
  },
];

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  try {
    const res = await fetch('/api/dashboard/summary');
    if (!res.ok) throw new Error('API server returned error status');
    const json = await res.json();
    if (json.success && json.data && json.data.total_sessions > 0) {
      return { ...json.data, isDemoMode: false };
    }
    return MOCK_SUMMARY;
  } catch (e) {
    console.warn('Dashboard summary fetch failed, loading Demo Mode baseline:', e);
    return MOCK_SUMMARY;
  }
}

export async function fetchRecentDecisions(page = 1, limit = 20): Promise<{ decisions: DecisionRecord[]; total: number; isDemoMode: boolean }> {
  try {
    const res = await fetch(`/api/dashboard/recent?page=${page}&limit=${limit}`);
    if (!res.ok) throw new Error('API server returned error status');
    const json = await res.json();
    if (json.success && json.data && json.data.length > 0) {
      return {
        decisions: json.data,
        total: json.pagination?.total_records || json.data.length,
        isDemoMode: false,
      };
    }
    return { decisions: MOCK_DECISIONS, total: MOCK_DECISIONS.length, isDemoMode: true };
  } catch (e) {
    console.warn('Recent decisions fetch failed, loading Demo Mode baseline:', e);
    return { decisions: MOCK_DECISIONS, total: MOCK_DECISIONS.length, isDemoMode: true };
  }
}
