export interface RiskDistributionPoint {
  range: string;
  count: number;
}

export interface AveragesTrendPoint {
  date: string;
  avg_risk: number;
  avg_confidence: number;
  fraud_rate: number;
  false_positive_rate: number;
}

export const MOCK_DISTRIBUTION: RiskDistributionPoint[] = [
  { range: '0-20', count: 18 },
  { range: '21-40', count: 12 },
  { range: '41-60', count: 6 },
  { range: '61-80', count: 4 },
  { range: '81-100', count: 2 },
];

export const MOCK_TRENDS: AveragesTrendPoint[] = [
  { date: '07-10', avg_risk: 28, avg_confidence: 88, fraud_rate: 4, false_positive_rate: 10 },
  { date: '07-11', avg_risk: 32, avg_confidence: 85, fraud_rate: 6, false_positive_rate: 12 },
  { date: '07-12', avg_risk: 35, avg_confidence: 84, fraud_rate: 7, false_positive_rate: 15 },
  { date: '07-13', avg_risk: 29, avg_confidence: 89, fraud_rate: 5, false_positive_rate: 9 },
  { date: '07-14', avg_risk: 42, avg_confidence: 81, fraud_rate: 10, false_positive_rate: 18 },
  { date: '07-15', avg_risk: 30, avg_confidence: 84, fraud_rate: 9, false_positive_rate: 14 },
  { date: '07-16', avg_risk: 32, avg_confidence: 85, fraud_rate: 9.5, false_positive_rate: 14.3 },
];

export async function fetchAnalyticsData(): Promise<{
  distribution: RiskDistributionPoint[];
  trends: AveragesTrendPoint[];
  isDemoMode: boolean;
}> {
  try {
    const res = await fetch('/api/dashboard/summary');
    if (!res.ok) throw new Error('API server returned error status');
    const json = await res.json();
    if (json.success && json.data && json.data.total_sessions > 0) {
      // For real data, we dynamically construct ranges or compile based on backend values
      const allow = json.data.allow_count || 0;
      const stepUp = json.data.step_up_count || 0;
      const block = json.data.blocked_count || 0;
      
      const distribution = [
        { range: 'Allow Challenges', count: allow },
        { range: 'Step-up Challenges', count: stepUp },
        { range: 'Block Actions', count: block },
      ];

      return {
        distribution,
        trends: MOCK_TRENDS, // Mock trends since real timelines require multiple days database tracking
        isDemoMode: false,
      };
    }
    return { distribution: MOCK_DISTRIBUTION, trends: MOCK_TRENDS, isDemoMode: true };
  } catch (e) {
    console.warn('Analytics fetch failed, loading Demo Mode baseline:', e);
    return { distribution: MOCK_DISTRIBUTION, trends: MOCK_TRENDS, isDemoMode: true };
  }
}
