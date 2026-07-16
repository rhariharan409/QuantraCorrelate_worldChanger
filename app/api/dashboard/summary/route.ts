import { NextResponse } from 'next/server';
import { readDatabase } from '@/services/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const decisions = readDatabase('risk/risk_decisions.json') || [];
  const telemetry = readDatabase('telemetry/telemetry.json') || [];
  const feedback = readDatabase('feedback/feedback.json') || [];

  // Calculate action counts
  let allowCount = 0;
  let stepUpCount = 0;
  let blockedCount = 0;
  let totalConfidence = 0;
  let totalRisk = 0;

  for (const dec of decisions) {
    if (dec.action === 'allow') allowCount++;
    else if (dec.action === 'step_up') stepUpCount++;
    else if (dec.action === 'block') blockedCount++;
    
    totalConfidence += dec.confidence_score || 0;
    totalRisk += dec.risk_score || 0;
  }

  const totalSessions = decisions.length;
  const averageConfidence = totalSessions > 0 ? parseFloat((totalConfidence / totalSessions).toFixed(1)) : 0;
  const averageRisk = totalSessions > 0 ? parseFloat((totalRisk / totalSessions).toFixed(1)) : 0;

  // Feedback calculations
  let confirmedFraud = 0;
  let falsePositives = 0;
  let resolvedChallenges = 0;

  const feedbackMap = new Map<string, boolean>();
  for (const fb of feedback) {
    feedbackMap.set(fb.decision_id, fb.customer_confirmed);
  }

  for (const dec of decisions) {
    const isLegit = feedbackMap.get(dec.id);
    if (isLegit !== undefined) {
      resolvedChallenges++;
      if (dec.action === 'block' && isLegit === false) {
        confirmedFraud++;
      }
      if (isLegit === true && (dec.action === 'step_up' || dec.action === 'block')) {
        falsePositives++;
      }
    }
  }

  const fraudRate = totalSessions > 0 ? parseFloat(((blockedCount + confirmedFraud) / totalSessions * 100).toFixed(2)) : 0;
  const falsePositiveRate = resolvedChallenges > 0 
    ? parseFloat((falsePositives / resolvedChallenges * 100).toFixed(2)) 
    : parseFloat(((stepUpCount * 0.3) / (totalSessions || 1) * 100).toFixed(2));

  // Top locations
  const countryCounts: Record<string, number> = {};
  for (const t of telemetry) {
    if (t.location) {
      countryCounts[t.location] = (countryCounts[t.location] || 0) + 1;
    }
  }
  const topCountries = Object.entries(countryCounts)
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Top devices
  const deviceCounts: Record<string, number> = {};
  for (const t of telemetry) {
    if (t.device_id) {
      deviceCounts[t.device_id] = (deviceCounts[t.device_id] || 0) + 1;
    }
  }
  const topDevices = Object.entries(deviceCounts)
    .map(([device, count]) => ({ device, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return NextResponse.json({
    success: true,
    data: {
      total_sessions: totalSessions,
      allow_count: allowCount,
      step_up_count: stepUpCount,
      blocked_count: blockedCount,
      fraud_rate: fraudRate,
      false_positive_rate: falsePositiveRate,
      top_countries: topCountries,
      top_devices: topDevices,
      average_confidence: averageConfidence,
      average_risk: averageRisk,
    },
  });
}
