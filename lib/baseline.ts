import { supabase } from './supabase';

/**
 * Recalculates and updates a user's rolling behavioral baseline.
 * Designed to run in a non-blocking/background way so the ingestion endpoints don't wait for it.
 */
export async function updateBaseline(userId: string): Promise<void> {
  const timestamp = new Date().toISOString();
  try {
    console.log(`[${timestamp}] Starting baseline update for user: ${userId}`);

    // 1. Fetch transactions for calculating avg_transaction_amount
    const { data: transactions, error: txError } = await supabase
      .from('transactions')
      .select('amount')
      .eq('user_id', userId);

    if (txError) {
      throw txError;
    }

    let avgTransactionAmount = 0;
    if (transactions && transactions.length > 0) {
      const sum = (transactions as any[]).reduce((acc, tx) => acc + Number(tx.amount), 0);
      avgTransactionAmount = sum / transactions.length;
    }

    // 2. Fetch telemetry events to calculate common locations, devices, and typical hours
    const { data: telemetry, error: telError } = await supabase
      .from('telemetry_events')
      .select('device_id, location, created_at')
      .eq('user_id', userId);

    if (telError) {
      throw telError;
    }

    const deviceCounts: Record<string, number> = {};
    const locationCounts: Record<string, number> = {};
    const hourCounts: Record<number, number> = {};

    if (telemetry) {
      for (const event of (telemetry as any[])) {
        if (event.device_id) {
          deviceCounts[event.device_id] = (deviceCounts[event.device_id] || 0) + 1;
        }
        if (event.location) {
          locationCounts[event.location] = (locationCounts[event.location] || 0) + 1;
        }
        if (event.created_at) {
          const date = new Date(event.created_at);
          const hour = date.getUTCHours(); // Normalize to UTC
          hourCounts[hour] = (hourCounts[hour] || 0) + 1;
        }
      }
    }

    const commonDevices = Object.entries(deviceCounts)
      .map(([device_id, count]) => ({ device_id, count }))
      .sort((a, b) => b.count - a.count);

    const commonLocations = Object.entries(locationCounts)
      .map(([location, count]) => ({ location, count }))
      .sort((a, b) => b.count - a.count);

    const typicalLoginHours = Object.entries(hourCounts)
      .map(([hour, count]) => ({ hour: Number(hour), count }))
      .sort((a, b) => b.count - a.count);

    // 3. Upsert into user_baselines table
    const { error: upsertError } = await (supabase
      .from('user_baselines') as any)
      .upsert(
        {
          user_id: userId,
          avg_transaction_amount: avgTransactionAmount,
          common_locations: commonLocations,
          common_devices: commonDevices,
          typical_login_hours: typicalLoginHours,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );

    if (upsertError) {
      throw upsertError;
    }

    console.log(`[${timestamp}] Baseline successfully updated for user: ${userId}`);
  } catch (error) {
    console.error(`[${timestamp}] ERROR: Failed to update baseline for user: ${userId}.`, error);
  }
}
