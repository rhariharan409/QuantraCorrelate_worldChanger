import { NextResponse } from 'next/server';
import { readDatabase } from '@/services/db';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '20', 10);

  const decisions = readDatabase('risk/risk_decisions.json') || [];

  // Sort by created_at descending
  const sorted = [...decisions].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  const start = (page - 1) * limit;
  const paginated = sorted.slice(start, start + limit);

  return NextResponse.json({
    success: true,
    data: paginated,
    pagination: {
      current_page: page,
      limit,
      total_records: sorted.length,
      total_pages: Math.ceil(sorted.length / limit),
    },
  });
}
