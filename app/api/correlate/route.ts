import { NextResponse } from 'next/server';
import { readDatabase, writeDatabase } from '@/services/db';
import { correlateRequestSchema } from '@/lib/schemas';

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
    const parsed = correlateRequestSchema.parse(body);

    const telemetry = readDatabase('telemetry/telemetry.json') || [];
    const transactions = readDatabase('transactions/transactions.json') || [];
    const baselines = readDatabase('user_baselines.json') || [];
    const decisions = readDatabase('risk/risk_decisions.json') || [];
    const users = readDatabase('users/users.json') || [];

    // Find telemetry matching session_id
    const telemetryEvent = telemetry.find((t: any) => t.session_id === parsed.session_id);
    const txEvent = transactions.find((t: any) => t.session_id === parsed.session_id);

    if (!telemetryEvent && !txEvent) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }

    const userId = telemetryEvent ? telemetryEvent.user_id : txEvent.user_id;
    const baseline = baselines.find((b: any) => b.user_id === userId) || {};
    const userProfile = users.find((u: any) => u.user_id === userId) || {};

    // Check if decision already exists
    let decision = decisions.find((d: any) => d.session_id === parsed.session_id);

    if (!decision) {
      // Calculate risk score based on rule parameters
      let riskScore = 0;
      const riskBreakdown: { reason: string; points: number }[] = [];

      if (telemetryEvent?.is_new_device) {
        riskScore += 25;
        riskBreakdown.push({ reason: 'New Device', points: 25 });
      }
      if (telemetryEvent?.is_new_location) {
        riskScore += 25;
        riskBreakdown.push({ reason: 'New Location', points: 25 });
      }

      // Check login hours anomaly
      if (telemetryEvent?.created_at) {
        const hour = new Date(telemetryEvent.created_at).getHours();
        const commonHours = baseline.typical_login_hours || [];
        const isTypicalHour = commonHours.some((h: any) => Math.abs(h.hour - hour) <= 2);
        if (!isTypicalHour) {
          riskScore += 20;
          riskBreakdown.push({ reason: 'Login outside typical hours', points: 20 });
        }
      }

      // Check amount anomaly
      if (txEvent?.amount && baseline.avg_transaction_amount) {
        if (txEvent.amount > baseline.avg_transaction_amount * 3) {
          riskScore += 20;
          riskBreakdown.push({ reason: 'Transaction amount > 3x average', points: 20 });
        }
      }

      // Check beneficiary anomaly
      if (txEvent?.is_new_beneficiary) {
        riskScore += 10;
        riskBreakdown.push({ reason: 'New Beneficiary', points: 10 });
      }

      // Cap risk score at 100
      riskScore = Math.min(100, riskScore);

      // Action and confidence logic
      let action: 'allow' | 'step_up' | 'block' = 'allow';
      let confidence = Math.floor(80 + Math.random() * 16);
      let reasoning = 'Session logs match typical banking customer behavior profiles.';

      if (riskScore >= 75) {
        action = 'block';
        confidence = Math.floor(95 + Math.random() * 5);
        reasoning = `High risk alerts triggered (${riskScore}/100) due to new device/location anomaly. Blocking transaction to prevent potential fraud takeover.`;
      } else if (riskScore >= 35) {
        action = 'step_up';
        confidence = Math.floor(70 + Math.random() * 21);
        reasoning = `Moderate anomaly detected: client device client matches baseline profile but transaction location or hours vary. Initiating MFA security challenge.`;
      }

      decision = {
        id: generateUUID(),
        user_id: userId,
        session_id: parsed.session_id,
        risk_score: riskScore,
        confidence_score: confidence,
        action,
        reasoning,
        customer_facing_message: action === 'allow' ? 'Success' : action === 'block' ? 'Security alert: Transaction blocked.' : 'Please confirm if you attempted this transfer of $' + (txEvent?.amount || 0),
        created_at: new Date().toISOString(),
      };

      decisions.push(decision);
      writeDatabase('risk/risk_decisions.json', decisions);
    }

    return NextResponse.json({
      success: true,
      data: decision,
      telemetry: telemetryEvent,
      transaction: txEvent,
      baseline,
      user: userProfile,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
