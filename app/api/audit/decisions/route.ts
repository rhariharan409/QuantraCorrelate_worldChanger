import { NextResponse } from 'next/server';
import { readDatabase } from '@/services/db';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('user_id');
  const action = searchParams.get('action');
  const dateFrom = searchParams.get('date_from');
  const dateTo = searchParams.get('date_to');
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '10', 10);

  let decisions = readDatabase('risk/risk_decisions.json') || [];

  // Filter logs
  if (userId) {
    decisions = decisions.filter((d: any) =>
      d.user_id.toLowerCase().includes(userId.toLowerCase())
    );
  }
  if (action) {
    decisions = decisions.filter((d: any) => d.action === action);
  }
  if (dateFrom) {
    decisions = decisions.filter((d: any) => new Date(d.created_at) >= new Date(dateFrom));
  }
  if (dateTo) {
    decisions = decisions.filter((d: any) => new Date(d.created_at) <= new Date(dateTo));
  }

  // Sort by created_at descending
  decisions.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const start = (page - 1) * limit;
  const paginated = decisions.slice(start, start + limit);

  return NextResponse.json({
    success: true,
    data: paginated,
    pagination: {
      current_page: page,
      limit,
      total_records: decisions.length,
      total_pages: Math.ceil(decisions.length / limit),
    },
  });
}
