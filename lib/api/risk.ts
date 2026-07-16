import { DecisionRecord, MOCK_DECISIONS } from './dashboard';

export interface AuditFilterParams {
  user_id?: string;
  action?: 'allow' | 'step_up' | 'block' | '';
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
}

export async function fetchAuditLogs(params: AuditFilterParams): Promise<{
  data: DecisionRecord[];
  total: number;
  pages: number;
  isDemoMode: boolean;
}> {
  try {
    const page = params.page || 1;
    const limit = params.limit || 10;
    
    let url = `/api/audit/decisions?page=${page}&limit=${limit}`;
    if (params.user_id) url += `&user_id=${params.user_id}`;
    if (params.action) url += `&action=${params.action}`;
    if (params.date_from) url += `&date_from=${params.date_from}`;
    if (params.date_to) url += `&date_to=${params.date_to}`;

    const res = await fetch(url);
    if (!res.ok) throw new Error('API server returned error status');
    
    const json = await res.json();
    if (json.success && json.data) {
      return {
        data: json.data,
        total: json.pagination?.total_records || json.data.length,
        pages: json.pagination?.total_pages || 1,
        isDemoMode: false,
      };
    }
    return { data: MOCK_DECISIONS, total: MOCK_DECISIONS.length, pages: 1, isDemoMode: true };
  } catch (e) {
    console.warn('Audit logs fetch failed, loading Demo Mode baseline:', e);
    return { data: MOCK_DECISIONS, total: MOCK_DECISIONS.length, pages: 1, isDemoMode: true };
  }
}
