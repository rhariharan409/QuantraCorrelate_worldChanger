import { NextResponse } from 'next/server';
import { readDatabase, writeDatabase } from '@/services/db';

export const dynamic = 'force-dynamic';

export async function POST() {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] Executing manual cron baseline weight decay adjustment...`);

  try {
    const baselines = readDatabase('user_baselines.json') || [];
    const feedbackList = readDatabase('feedback/feedback.json') || [];
    const decisions = readDatabase('risk/risk_decisions.json') || [];

    const feedbackMap = new Map<string, boolean>();
    for (const fb of feedbackList) {
      feedbackMap.set(fb.decision_id, fb.customer_confirmed);
    }

    const results: any[] = [];

    for (let i = 0; i < baselines.length; i++) {
      const baseline = baselines[i];
      const userId = baseline.user_id;

      // Find decisions and feedback for this user
      const userDecisions = decisions.filter((d: any) => d.user_id === userId);
      const userFeedback = userDecisions
        .map((d: any) => ({
          decision_id: d.id,
          customer_confirmed: feedbackMap.get(d.id),
        }))
        .filter((fb: any) => fb.customer_confirmed !== undefined);

      if (userFeedback.length === 0) continue;

      const commonDevices = baseline.common_devices || [];
      const commonLocations = baseline.common_locations || [];

      // Decay toward 1.0
      const decay = 0.05;

      const updatedDevices = commonDevices.map((d: any) => {
        const currentWeight = d.weight_modifier !== undefined ? d.weight_modifier : 1.0;
        let newWeight = currentWeight;
        if (currentWeight > 1.0) {
          newWeight = Math.max(1.0, currentWeight - decay);
        } else if (currentWeight < 1.0) {
          newWeight = Math.min(1.0, currentWeight + decay);
        }
        return { ...d, weight_modifier: Number(newWeight.toFixed(2)) };
      });

      const updatedLocations = commonLocations.map((l: any) => {
        const currentWeight = l.weight_modifier !== undefined ? l.weight_modifier : 1.0;
        let newWeight = currentWeight;
        if (currentWeight > 1.0) {
          newWeight = Math.max(1.0, currentWeight - decay);
        } else if (currentWeight < 1.0) {
          newWeight = Math.min(1.0, currentWeight + decay);
        }
        return { ...l, weight_modifier: Number(newWeight.toFixed(2)) };
      });

      baselines[i] = {
        ...baseline,
        common_devices: updatedDevices,
        common_locations: updatedLocations,
        updated_at: new Date().toISOString(),
      };

      results.push({
        user_id: userId,
        decayed_devices: updatedDevices.length,
        decayed_locations: updatedLocations.length,
      });
    }

    writeDatabase('user_baselines.json', baselines);

    return NextResponse.json({
      success: true,
      message: 'Manual weight decay completed successfully',
      results,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
