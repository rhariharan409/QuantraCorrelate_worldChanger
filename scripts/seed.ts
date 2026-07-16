import './loadEnv';
import fs from 'fs';
import path from 'path';
import { supabase } from '../lib/supabase';

// Helper to generate UUIDs locally
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Generate date within the last N days
function getRandomDateInPastDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - Math.random() * days);
  return date.toISOString();
}

async function seed() {
  const force = process.argv.includes('--force');

  console.log('Connecting to Supabase...');

  // 1. Idempotency Check
  const { count: telemetryCount, error: countError } = await supabase
    .from('telemetry_events')
    .select('id', { count: 'exact', head: true });

  if (countError) {
    console.error('Error checking database state:', countError.message);
    process.exit(1);
  }

  if (telemetryCount && telemetryCount > 5 && !force) {
    console.log('\n================================================================');
    console.log('WARNING: The database already has telemetry records seeded.');
    console.log('To prevent duplicate data generation, seeding has been blocked.');
    console.log('Please run the script with the --force flag to override:');
    console.log('  npx tsx scripts/seed.ts --force');
    console.log('================================================================\n');
    process.exit(0);
  }

  // 2. Define 3 User Profiles
  const users = {
    user_1: {
      userId: 'usr_1',
      device: 'dev_macbook_pro',
      location: 'New York, USA',
      avgAmount: 120.0,
      hour: 14, // 2 PM
    },
    user_2: {
      userId: 'usr_2',
      device: 'dev_thinkpad_t14',
      location: 'London, UK',
      avgAmount: 450.0,
      hour: 10, // 10 AM
    },
    user_3: {
      userId: 'usr_3',
      device: 'dev_iphone_15',
      location: 'Mumbai, India',
      avgAmount: 40.0,
      hour: 20, // 8 PM
    },
  };

  const sessionsLog: Record<string, string[]> = {
    clearly_legitimate: [],
    clearly_fraudulent: [],
    ambiguous_case_1_travel: [],
    ambiguous_case_2_large_amount: [],
    ambiguous_case_3_new_device: [],
  };

  let totalTelemetryInserts = 0;
  let totalTransactionInserts = 0;

  console.log('Starting data generation...');

  // --- SCENARIO A: CLEARLY LEGITIMATE ---
  for (const [key, user] of Object.entries(users)) {
    for (let i = 1; i <= 3; i++) {
      const sessionId = `sess_legit_${key}_${i}`;
      const amount = user.avgAmount + (Math.random() * 20 - 10);
      const date = getRandomDateInPastDays(7);

      try {
        const { error: telErr } = await (supabase.from('telemetry_events') as any).insert({
          user_id: user.userId,
          session_id: sessionId,
          event_type: 'login',
          device_id: user.device,
          ip_address: '198.51.100.1',
          location: user.location,
          is_new_device: false,
          is_new_location: false,
          created_at: date,
        });
        if (telErr) throw telErr;
        totalTelemetryInserts++;

        const { error: txErr } = await (supabase.from('transactions') as any).insert({
          user_id: user.userId,
          session_id: sessionId,
          amount: parseFloat(amount.toFixed(2)),
          beneficiary_id: 'bene_family_friend_1',
          is_new_beneficiary: false,
          created_at: date,
        });
        if (txErr) throw txErr;
        totalTransactionInserts++;

        sessionsLog.clearly_legitimate.push(sessionId);
        console.log(`Seeded: ${user.userId} - Clearly Legitimate - session ${sessionId}`);
      } catch (err: any) {
        console.error(`Failed seeding legitimate transaction for ${user.userId}:`, err.message);
      }
    }
  }

  // --- SCENARIO B: CLEARLY FRAUDULENT (Account Takeover) ---
  const atUsers = [users.user_1, users.user_3];
  for (let i = 0; i < atUsers.length; i++) {
    const user = atUsers[i];
    const sessionId = `sess_fraud_ato_${user.userId}`;
    const amount = user.avgAmount * (5 + Math.random() * 4);
    const date = getRandomDateInPastDays(4);

    try {
      const { error: telErr } = await (supabase.from('telemetry_events') as any).insert({
        user_id: user.userId,
        session_id: sessionId,
        event_type: 'login',
        device_id: 'dev_unknown_hacker_pc',
        ip_address: '203.0.113.199',
        location: 'Lagos, Nigeria',
        is_new_device: true,
        is_new_location: true,
        created_at: date,
      });
      if (telErr) throw telErr;
      totalTelemetryInserts++;

      const { error: txErr } = await (supabase.from('transactions') as any).insert({
        user_id: user.userId,
        session_id: sessionId,
        amount: parseFloat(amount.toFixed(2)),
        beneficiary_id: 'bene_shady_exchange_9',
        is_new_beneficiary: true,
        created_at: date,
      });
      if (txErr) throw txErr;
      totalTransactionInserts++;

      sessionsLog.clearly_fraudulent.push(sessionId);
      console.log(`Seeded: ${user.userId} - Clearly Fraudulent (ATO) - session ${sessionId}`);
    } catch (err: any) {
      console.error(`Failed seeding fraudulent transaction for ${user.userId}:`, err.message);
    }
  }

  // --- SCENARIO C: AMBIGUOUS / FALSE-POSITIVE-PRONE ---
  // Case 1: Travelling (new device & location, normal amount, existing beneficiary) -> user_2
  {
    const user = users.user_2;
    const sessionId = `sess_ambig_travel_${user.userId}`;
    const amount = user.avgAmount;
    const date = getRandomDateInPastDays(3);

    try {
      const { error: telErr } = await (supabase.from('telemetry_events') as any).insert({
        user_id: user.userId,
        session_id: sessionId,
        event_type: 'login',
        device_id: 'dev_new_iphone_bought_abroad',
        ip_address: '185.120.44.2',
        location: 'Tokyo, Japan',
        is_new_device: true,
        is_new_location: true,
        created_at: date,
      });
      if (telErr) throw telErr;
      totalTelemetryInserts++;

      const { error: txErr } = await (supabase.from('transactions') as any).insert({
        user_id: user.userId,
        session_id: sessionId,
        amount: amount,
        beneficiary_id: 'bene_family_friend_1',
        is_new_beneficiary: false,
        created_at: date,
      });
      if (txErr) throw txErr;
      totalTransactionInserts++;

      sessionsLog.ambiguous_case_1_travel.push(sessionId);
      console.log(`Seeded: ${user.userId} - Ambiguous (Travel Case) - session ${sessionId}`);
    } catch (err: any) {
      console.error(`Failed seeding Ambiguous Case 1:`, err.message);
    }
  }

  // Case 2: Large Transaction (usual device/location, new beneficiary, large amount) -> user_1
  {
    const user = users.user_1;
    const sessionId = `sess_ambig_large_tx_${user.userId}`;
    const amount = user.avgAmount * 4;
    const date = getRandomDateInPastDays(2);

    try {
      const { error: telErr } = await (supabase.from('telemetry_events') as any).insert({
        user_id: user.userId,
        session_id: sessionId,
        event_type: 'login',
        device_id: user.device,
        ip_address: '198.51.100.1',
        location: user.location,
        is_new_device: false,
        is_new_location: false,
        created_at: date,
      });
      if (telErr) throw telErr;
      totalTelemetryInserts++;

      const { error: txErr } = await (supabase.from('transactions') as any).insert({
        user_id: user.userId,
        session_id: sessionId,
        amount: amount,
        beneficiary_id: 'bene_new_landlord_rent',
        is_new_beneficiary: true,
        created_at: date,
      });
      if (txErr) throw txErr;
      totalTransactionInserts++;

      sessionsLog.ambiguous_case_2_large_amount.push(sessionId);
      console.log(`Seeded: ${user.userId} - Ambiguous (Large Tx Case) - session ${sessionId}`);
    } catch (err: any) {
      console.error(`Failed seeding Ambiguous Case 2:`, err.message);
    }
  }

  // Case 3: New Device Only (no location or amount anomaly) -> user_3
  {
    const user = users.user_3;
    const sessionId = `sess_ambig_new_device_${user.userId}`;
    const amount = user.avgAmount;
    const date = getRandomDateInPastDays(1);

    try {
      const { error: telErr } = await (supabase.from('telemetry_events') as any).insert({
        user_id: user.userId,
        session_id: sessionId,
        event_type: 'login',
        device_id: 'dev_work_laptop_new',
        ip_address: '198.51.100.1',
        location: user.location,
        is_new_device: true,
        is_new_location: false,
        created_at: date,
      });
      if (telErr) throw telErr;
      totalTelemetryInserts++;

      const { error: txErr } = await (supabase.from('transactions') as any).insert({
        user_id: user.userId,
        session_id: sessionId,
        amount: amount,
        beneficiary_id: 'bene_family_friend_1',
        is_new_beneficiary: false,
        created_at: date,
      });
      if (txErr) throw txErr;
      totalTransactionInserts++;

      sessionsLog.ambiguous_case_3_new_device.push(sessionId);
      console.log(`Seeded: ${user.userId} - Ambiguous (New Device Case) - session ${sessionId}`);
    } catch (err: any) {
      console.error(`Failed seeding Ambiguous Case 3:`, err.message);
    }
  }

  // 4. Save demo sessions to local json file
  const outputPath = path.join(__dirname, 'demo-sessions.json');
  fs.writeFileSync(outputPath, JSON.stringify(sessionsLog, null, 2));
  console.log(`\nDemo session IDs exported to: ${outputPath}`);

  console.log('\n=======================================');
  console.log('SEEDING SUMMARY');
  console.log(`- Telemetry records inserted: ${totalTelemetryInserts}`);
  console.log(`- Transaction records inserted: ${totalTransactionInserts}`);
  console.log('=======================================\n');
}

seed().catch((err) => {
  console.error('Seeding critical failure:', err);
});
