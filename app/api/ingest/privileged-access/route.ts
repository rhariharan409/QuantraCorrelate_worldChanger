import { NextResponse } from 'next/server';
import { readDatabase, writeDatabase } from '@/services/db';
import { privilegedAccessSchema } from '@/lib/schemas';

export const dynamic = 'force-dynamic';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = privilegedAccessSchema.parse(body);

    const logs = readDatabase('privileged_access_logs.json') || [];

    const newRecord = {
      id: generateUUID(),
      ...parsed,
      created_at: new Date().toISOString(),
    };

    logs.push(newRecord);
    writeDatabase('privileged_access_logs.json', logs);

    return NextResponse.json({
      success: true,
      message: 'Privileged access log ingested successfully',
      data: newRecord,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
