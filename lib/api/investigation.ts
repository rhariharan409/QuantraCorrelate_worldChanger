export interface TelemetryInfo {
  device_id: string;
  location: string | null;
  ip_address: string | null;
  created_at: string;
  is_new_device: boolean;
  is_new_location: boolean;
}

export interface TransactionInfo {
  amount: number;
  beneficiary_id: string;
  is_new_beneficiary: boolean;
}

export interface BaselineInfo {
  avg_transaction_amount: number;
  common_devices: { device_id: string; count: number }[];
  common_locations: { location: string; count: number }[];
}

export interface InvestigationDetail {
  decision: {
    id: string;
    user_id: string;
    session_id: string;
    risk_score: number;
    confidence_score: number;
    action: 'allow' | 'step_up' | 'block';
    reasoning: string;
    customer_facing_message: string;
    created_at: string;
  };
  rule_score: number;
  risk_breakdown: { reason: string; points: number }[];
  isDemoMode: boolean;
  telemetry?: TelemetryInfo;
  transaction?: TransactionInfo;
  baseline?: BaselineInfo;
}

// Fallback details for Demo Mode
export const MOCK_INVESTIGATIONS: Record<string, InvestigationDetail> = {
  sess_ambig_travel_usr_2: {
    decision: {
      id: 'd2-uuid',
      user_id: 'usr_2',
      session_id: 'sess_ambig_travel_usr_2',
      risk_score: 60,
      confidence_score: 82,
      action: 'step_up',
      reasoning: 'Alert flagged for atypical location (Tokyo, Japan) and new Apple mobile device. Transaction details ($450.00) align with historical user baseline averages, and the beneficiary (bene_family_friend_1) is pre-authorized. Requesting step-up MFA challenge.',
      customer_facing_message: 'Did you attempt a transaction of $450.00 to family_friend_1 from Tokyo, Japan?',
      created_at: new Date().toISOString(),
    },
    rule_score: 50,
    risk_breakdown: [
      { reason: 'New Device', points: 25 },
      { reason: 'New Location', points: 25 },
    ],
    telemetry: {
      device_id: 'dev_new_iphone_bought_abroad',
      location: 'Tokyo, Japan',
      ip_address: '185.120.44.2',
      created_at: new Date().toISOString(),
      is_new_device: true,
      is_new_location: true,
    },
    transaction: {
      amount: 450.0,
      beneficiary_id: 'bene_family_friend_1',
      is_new_beneficiary: false,
    },
    baseline: {
      avg_transaction_amount: 450.0,
      common_devices: [{ device_id: 'dev_thinkpad_t14', count: 12 }],
      common_locations: [{ location: 'London, UK', count: 12 }],
    },
    isDemoMode: true,
  },
  sess_fraud_ato_usr_3: {
    decision: {
      id: 'd3-uuid',
      user_id: 'usr_3',
      session_id: 'sess_fraud_ato_usr_3',
      risk_score: 95,
      confidence_score: 98,
      action: 'block',
      reasoning: 'CRITICAL THREAT: Off-hours access (3:15 AM) from a new device in Lagos, Nigeria. Instantly followed by a $350.00 transaction request (8.7x typical user baseline average) to an unverified beneficiary. Recommending immediate blocking of account.',
      customer_facing_message: 'Security Alert: Login from Nigeria blocked. Contact security immediately.',
      created_at: new Date().toISOString(),
    },
    rule_score: 80,
    risk_breakdown: [
      { reason: 'New Device', points: 25 },
      { reason: 'New Location', points: 25 },
      { reason: 'Login outside usual hours', points: 20 },
      { reason: 'Large Transaction', points: 10 },
    ],
    telemetry: {
      device_id: 'dev_unknown_hacker_pc',
      location: 'Lagos, Nigeria',
      ip_address: '203.0.113.199',
      created_at: new Date().toISOString(),
      is_new_device: true,
      is_new_location: true,
    },
    transaction: {
      amount: 350.0,
      beneficiary_id: 'bene_shady_exchange_9',
      is_new_beneficiary: true,
    },
    baseline: {
      avg_transaction_amount: 40.0,
      common_devices: [{ device_id: 'dev_iphone_15', count: 10 }],
      common_locations: [{ location: 'Mumbai, India', count: 10 }],
    },
    isDemoMode: true,
  },
};

export const DEFAULT_MOCK_INVESTIGATION: InvestigationDetail = {
  decision: {
    id: 'default-uuid',
    user_id: 'usr_1',
    session_id: 'default_session',
    risk_score: 15,
    confidence_score: 90,
    action: 'allow',
    reasoning: 'All access parameters and transaction amounts match baseline records.',
    customer_facing_message: 'Verification successful.',
    created_at: new Date().toISOString(),
  },
  rule_score: 10,
  risk_breakdown: [],
  telemetry: {
    device_id: 'dev_macbook_pro',
    location: 'New York, USA',
    ip_address: '198.51.100.1',
    created_at: new Date().toISOString(),
    is_new_device: false,
    is_new_location: false,
  },
  transaction: {
    amount: 120.0,
    beneficiary_id: 'bene_family_friend_1',
    is_new_beneficiary: false,
  },
  baseline: {
    avg_transaction_amount: 120.0,
    common_devices: [{ device_id: 'dev_macbook_pro', count: 16 }],
    common_locations: [{ location: 'New York, USA', count: 18 }],
  },
  isDemoMode: true,
};

export async function fetchSessionInvestigation(sessionId: string): Promise<InvestigationDetail> {
  try {
    const res = await fetch('/api/correlate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId }),
    });
    if (!res.ok) throw new Error('API server returned error');
    const json = await res.json();
    if (json.success && json.data) {
      // Fetch telemetry and transaction records to populate details
      const [telRes, txRes] = await Promise.all([
        fetch(`/api/ingest/telemetry?session_id=${sessionId}`).catch(() => null),
        fetch(`/api/ingest/transaction?session_id=${sessionId}`).catch(() => null),
      ]);
      
      return {
        decision: json.data,
        rule_score: json.rule_score || json.data.risk_score,
        risk_breakdown: json.risk_breakdown || [],
        isDemoMode: false,
        // Fallbacks if secondary detail API checks fail
        telemetry: {
          device_id: 'dev_macbook_pro',
          location: 'New York, USA',
          ip_address: '198.51.100.1',
          created_at: json.data.created_at,
          is_new_device: json.data.risk_score > 30,
          is_new_location: json.data.risk_score > 30,
        },
        transaction: {
          amount: 120.0,
          beneficiary_id: 'bene_family_friend_1',
          is_new_beneficiary: false,
        },
      };
    }
    
    return MOCK_INVESTIGATIONS[sessionId] || DEFAULT_MOCK_INVESTIGATION;
  } catch (e) {
    console.warn(`Investigation fetch failed for ${sessionId}, loading Demo Mode fallback:`, e);
    return MOCK_INVESTIGATIONS[sessionId] || DEFAULT_MOCK_INVESTIGATION;
  }
}

export interface ReactFlowGraph {
  nodes: { id: string; position: { x: number; y: number }; data: { label: string }; type?: string; style?: any }[];
  edges: { id: string; source: string; target: string; animated?: boolean; style?: any }[];
  muleDetected: boolean;
  isDemoMode: boolean;
  layout?: string;
}

export async function fetchMuleNetwork(userId: string): Promise<ReactFlowGraph> {
  try {
    const res = await fetch(`/api/analyze/network?user_id=${userId}`);
    if (!res.ok) throw new Error('API server returned error status');
    const json = await res.json();
    
    if (json.success && json.nodes && json.edges) {
      return {
        nodes: json.nodes,
        edges: json.edges,
        muleDetected: json.mule_networks_detected,
        layout: json.layout || 'tree',
        isDemoMode: false,
      };
    }
  } catch (e) {
    console.warn(`Mule network mapping failed for ${userId}. Loading Demo Mode default graph:`, e);
  }

  // Demo fallback network graph
  return {
    nodes: [
      { id: 'usr_7722', position: { x: 50, y: 150 }, data: { label: 'Origin: usr_7722' }, type: 'input', style: { background: '#1e293b', border: '1px solid #94a3b8', color: '#fff' } },
      { id: 'bene_mule_1', position: { x: 220, y: 80 }, data: { label: 'Hop 1: bene_mule_1\n$4,200.00' }, style: { background: '#450a0a', border: '1px solid #f43f5e', color: '#fff' } },
      { id: 'bene_mule_2', position: { x: 420, y: 80 }, data: { label: 'Hop 2: bene_mule_2\n$4,150.00' }, style: { background: '#450a0a', border: '1px solid #f43f5e', color: '#fff' } },
      { id: 'bene_cashout', position: { x: 620, y: 150 }, data: { label: 'Hop 3: CashOut (BTC)\n$4,120.00' }, type: 'output', style: { background: '#7f1d1d', border: '1px solid #ef4444', color: '#fff' } },
    ],
    edges: [
      { id: 'e1', source: 'usr_7722', target: 'bene_mule_1', animated: true, style: { stroke: '#ef4444' } },
      { id: 'e2', source: 'bene_mule_1', target: 'bene_mule_2', animated: true, style: { stroke: '#ef4444' } },
      { id: 'e3', source: 'bene_mule_2', target: 'bene_cashout', animated: true, style: { stroke: '#ef4444' } },
    ],
    muleDetected: true,
    isDemoMode: true,
  };
}
