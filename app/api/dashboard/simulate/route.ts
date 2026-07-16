import { NextResponse } from 'next/server';
import { readDatabase, writeDatabase } from '@/services/db';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const locations = [
  'Berlin, Germany', 'Sydney, Australia', 'Abuja, Nigeria',
  'St. Petersburg, Russia', 'São Paulo, Brazil', 'Manila, Philippines'
];

export async function POST() {
  try {
    const users = readDatabase('users/users.json') || [];
    const telemetry = readDatabase('telemetry/telemetry.json') || [];
    const transactions = readDatabase('transactions/transactions.json') || [];
    const decisions = readDatabase('risk/risk_decisions.json') || [];
    const baselines = readDatabase('user_baselines.json') || [];

    if (users.length === 0) {
      return NextResponse.json({ success: false, error: 'Database empty' }, { status: 500 });
    }

    // Select random user
    const userIndex = Math.floor(Math.random() * users.length);
    const user = users[userIndex];
    const baseline = baselines.find((b: any) => b.user_id === user.user_id) || {};

    const session_id = `sess_live_${user.user_id.replace('usr_', '')}_${Date.now().toString().slice(-4)}`;
    const created_at = new Date().toISOString();

    const isFraudulent = Math.random() > 0.9;
    
    let device = user.device_id;
    let location = user.usual_location;
    let amount = Math.floor(user.average_transaction * (0.6 + Math.random() * 0.8));
    let beneficiary = user.beneficiaries[0];
    let isNewDevice = false;
    let isNewLocation = false;
    let isNewBeneficiary = false;

    if (isFraudulent) {
      // Fraud ATO Pattern
      device = 'dev_unknown_hacker_pc';
      location = locations[Math.floor(Math.random() * locations.length)];
      amount = Math.floor(user.average_transaction * (6 + Math.random() * 4));
      beneficiary = 'bene_shady_unverified_account';
      isNewDevice = true;
      isNewLocation = true;
      isNewBeneficiary = true;
    } else if (Math.random() > 0.75) {
      // Ambiguous / Step-up Case
      device = 'dev_work_laptop_new';
      isNewDevice = true;
    }

    // Insert Telemetry
    const telemetryRecord = {
      id: generateUUID(),
      user_id: user.user_id,
      session_id,
      event_type: 'login',
      device_id: device,
      ip_address: `198.51.100.${Math.floor(1 + Math.random() * 254)}`,
      location,
      is_new_device: isNewDevice,
      is_new_location: isNewLocation,
      created_at,
    };
    telemetry.push(telemetryRecord);
    writeDatabase('telemetry/telemetry.json', telemetry);

    // Insert Transaction
    const transactionRecord = {
      id: generateUUID(),
      user_id: user.user_id,
      session_id,
      amount,
      beneficiary_id: beneficiary,
      is_new_beneficiary: isNewBeneficiary,
      created_at,
    };
    transactions.push(transactionRecord);
    writeDatabase('transactions/transactions.json', transactions);

    // Calculate score points
    let riskScore = 0;
    if (isNewDevice) riskScore += 25;
    if (isNewLocation) riskScore += 25;
    if (amount > user.average_transaction * 3) riskScore += 20;
    if (isNewBeneficiary) riskScore += 10;
    riskScore = Math.min(100, riskScore);

    let action: 'allow' | 'step_up' | 'block' = 'allow';
    let confidence = Math.floor(80 + Math.random() * 16);
    let reasoning = 'Session logs match baseline parameters.';

    if (riskScore >= 75) {
      action = 'block';
      confidence = Math.floor(95 + Math.random() * 5);
      reasoning = `High risk anomaly score (${riskScore}) triggered due to geolocation shift. Recommending account lock.`;
    } else if (riskScore >= 25) {
      action = 'step_up';
      confidence = Math.floor(70 + Math.random() * 21);
      reasoning = `Step-up authentication triggered. Customer profile matches usual locations but device client is unrecognized.`;
    }

    // Insert Decision
    const decisionRecord = {
      id: generateUUID(),
      user_id: user.user_id,
      session_id,
      risk_score: riskScore,
      confidence_score: confidence,
      action,
      reasoning,
      customer_facing_message: action === 'allow' ? 'Success' : action === 'block' ? 'Security Alert: Transaction blocked.' : 'Please confirm if you attempted this transfer of $' + amount,
      created_at,
    };
    decisions.push(decisionRecord);
    writeDatabase('risk/risk_decisions.json', decisions);

    return NextResponse.json({
      success: true,
      data: decisionRecord,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 550 });
  }
}
