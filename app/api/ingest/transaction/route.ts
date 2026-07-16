import { NextResponse } from 'next/server';
import { readDatabase, writeDatabase } from '@/services/db';
import { transactionIngestSchema } from '@/lib/schemas';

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
    const parsed = transactionIngestSchema.parse(body);

    const transactions = readDatabase('transactions/transactions.json') || [];

    const currentParsed = parsed as any;
    const newRecord = {
      id: generateUUID(),
      ...currentParsed,
      created_at: currentParsed.created_at || new Date().toISOString(),
    };

    transactions.push(newRecord);
    writeDatabase('transactions/transactions.json', transactions);

    // Update baseline average amount locally
    const baselines = readDatabase('user_baselines.json') || [];
    const idx = baselines.findIndex((b: any) => b.user_id === parsed.user_id);
    if (idx !== -1) {
      const baseline = baselines[idx];
      const currentAvg = baseline.avg_transaction_amount || 0;
      const count = transactions.filter((t: any) => t.user_id === parsed.user_id).length;
      const newAvg = parseFloat(((currentAvg * (count - 1) + parsed.amount) / count).toFixed(2));
      
      baselines[idx] = {
        ...baseline,
        avg_transaction_amount: newAvg,
        updated_at: new Date().toISOString(),
      };
      writeDatabase('user_baselines.json', baselines);
    }

    return NextResponse.json({
      success: true,
      message: 'Transaction ingested successfully',
      data: newRecord,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
