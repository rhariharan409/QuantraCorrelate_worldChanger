import { NextResponse } from 'next/server';
import { readDatabase } from '@/services/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const status = {
    database: 'unhealthy',
    generator: 'active',
  };
  let healthy = true;

  try {
    const users = readDatabase('users/users.json');
    if (users && users.length > 0) {
      status.database = 'healthy';
    } else {
      status.database = 'empty';
      healthy = false;
    }
  } catch (err) {
    status.database = 'error';
    healthy = false;
  }

  return NextResponse.json(
    {
      success: healthy,
      timestamp: new Date().toISOString(),
      status,
    },
    { status: healthy ? 200 : 500 }
  );
}
