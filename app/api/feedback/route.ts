import { NextResponse } from 'next/server';
import { readDatabase, writeDatabase } from '@/services/db';
import { feedbackSchema } from '@/lib/schemas';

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
    const parsed = feedbackSchema.parse(body);

    const feedback = readDatabase('feedback/feedback.json') || [];
    const decisions = readDatabase('risk/risk_decisions.json') || [];
    const baselines = readDatabase('user_baselines.json') || [];
    const telemetry = readDatabase('telemetry/telemetry.json') || [];

    // Find the corresponding decision
    const decision = decisions.find((d: any) => d.id === parsed.decision_id);
    if (!decision) {
      return NextResponse.json({ success: false, message: 'Decision not found' }, { status: 404 });
    }

    // Insert feedback record
    const newFeedback = {
      id: generateUUID(),
      decision_id: parsed.decision_id,
      customer_confirmed: parsed.customer_confirmed,
      created_at: new Date().toISOString(),
    };
    feedback.push(newFeedback);
    writeDatabase('feedback/feedback.json', feedback);

    // If decision has a session_id, adjust telemetry device/location baseline weights
    if (decision.session_id) {
      const sessionTelemetry = telemetry.find((t: any) => t.session_id === decision.session_id);
      
      if (sessionTelemetry) {
        const baselineIndex = baselines.findIndex((b: any) => b.user_id === decision.user_id);
        
        if (baselineIndex !== -1) {
          const baseline = baselines[baselineIndex];
          const commonDevices = baseline.common_devices || [];
          const commonLocations = baseline.common_locations || [];
          const adjustment = parsed.customer_confirmed ? -0.1 : 0.2;

          // Update device weight modifier
          let deviceFound = false;
          const updatedDevices = commonDevices.map((d: any) => {
            if (d.device_id === sessionTelemetry.device_id) {
              deviceFound = true;
              const currentWeight = d.weight_modifier !== undefined ? d.weight_modifier : 1.0;
              const newWeight = Math.max(0.2, Math.min(2.0, currentWeight + adjustment));
              return { ...d, weight_modifier: Number(newWeight.toFixed(2)) };
            }
            return d;
          });

          if (!deviceFound && sessionTelemetry.device_id) {
            const initialWeight = Math.max(0.2, Math.min(2.0, 1.0 + adjustment));
            updatedDevices.push({
              device_id: sessionTelemetry.device_id,
              count: 1,
              weight_modifier: Number(initialWeight.toFixed(2)),
            });
          }

          // Update location weight modifier
          let locationFound = false;
          const updatedLocations = commonLocations.map((l: any) => {
            if (l.location === sessionTelemetry.location) {
              locationFound = true;
              const currentWeight = l.weight_modifier !== undefined ? l.weight_modifier : 1.0;
              const newWeight = Math.max(0.2, Math.min(2.0, currentWeight + adjustment));
              return { ...l, weight_modifier: Number(newWeight.toFixed(2)) };
            }
            return l;
          });

          if (!locationFound && sessionTelemetry.location) {
            const initialWeight = Math.max(0.2, Math.min(2.0, 1.0 + adjustment));
            updatedLocations.push({
              location: sessionTelemetry.location,
              count: 1,
              weight_modifier: Number(initialWeight.toFixed(2)),
            });
          }

          baselines[baselineIndex] = {
            ...baseline,
            common_devices: updatedDevices,
            common_locations: updatedLocations,
            updated_at: new Date().toISOString(),
          };

          writeDatabase('user_baselines.json', baselines);
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Feedback submitted successfully',
      data: newFeedback,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
