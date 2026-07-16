import { NextResponse } from 'next/server';
import { readDatabase } from '@/services/db';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q') || '';
  const limit = parseInt(searchParams.get('limit') || '10', 10);

  const users = readDatabase('users/users.json') || [];

  let filtered = users;
  if (query) {
    filtered = users.filter((u: any) =>
      u.user_id.toLowerCase().includes(query.toLowerCase()) ||
      u.full_name.toLowerCase().includes(query.toLowerCase())
    );
  }

  return NextResponse.json({
    success: true,
    data: filtered.slice(0, limit),
  });
}
