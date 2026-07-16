import { NextResponse } from 'next/server';
import { readDatabase, writeDatabase } from '@/services/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const timeline = searchParams.get('timeline') || 'today';
    const country = searchParams.get('country') || '';
    const city = searchParams.get('city') || '';
    const decision = searchParams.get('decision') || '';
    const fraudType = searchParams.get('fraud_type') || '';
    const bank = searchParams.get('bank') || '';
    const customer = searchParams.get('customer') || '';
    const device = searchParams.get('device') || '';
    const minRisk = parseInt(searchParams.get('min_risk') || '0');
    const minAmount = parseInt(searchParams.get('min_amount') || '0');

    let events = readDatabase('fraud/world_events.json') || [];

    // Apply Timeline filter (e.g. today, 7days, 30days, 90days)
    const now = Date.now();
    let cutoff = now - 24 * 60 * 60 * 1000; // today (default)
    if (timeline === 'last_hour') {
      cutoff = now - 60 * 60 * 1000;
    } else if (timeline === '7days') {
      cutoff = now - 7 * 24 * 60 * 60 * 1000;
    } else if (timeline === '30days') {
      cutoff = now - 30 * 24 * 60 * 60 * 1000;
    } else if (timeline === '90days') {
      cutoff = now - 90 * 24 * 60 * 60 * 1000;
    }

    events = events.filter((e: any) => new Date(e.timestamp).getTime() >= cutoff);

    // Apply other filters
    if (country) {
      events = events.filter((e: any) => e.country.toLowerCase() === country.toLowerCase());
    }
    if (city) {
      events = events.filter((e: any) => e.city.toLowerCase() === city.toLowerCase());
    }
    if (decision) {
      events = events.filter((e: any) => e.decision.toLowerCase() === decision.toLowerCase());
    }
    if (fraudType) {
      events = events.filter((e: any) => e.fraud_type.toLowerCase() === fraudType.toLowerCase());
    }
    if (bank) {
      events = events.filter((e: any) => e.bank.toLowerCase().includes(bank.toLowerCase()));
    }
    if (customer) {
      events = events.filter((e: any) => e.customer_name.toLowerCase().includes(customer.toLowerCase()));
    }
    if (device) {
      events = events.filter((e: any) => e.device.toLowerCase().includes(device.toLowerCase()));
    }
    if (minRisk > 0) {
      events = events.filter((e: any) => e.risk_score >= minRisk);
    }
    if (minAmount > 0) {
      events = events.filter((e: any) => e.transaction_amount >= minAmount);
    }

    // Sort by timestamp desc
    events.sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return NextResponse.json({
      success: true,
      data: events,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const countries = [
  { country: 'India', city: 'Mumbai', lat: 19.0760, lng: 72.8777, bank: 'State Bank of India', currency: 'INR' },
  { country: 'Singapore', city: 'Singapore', lat: 1.3521, lng: 103.8198, bank: 'DBS Bank', currency: 'SGD' },
  { country: 'United States', city: 'New York', lat: 40.7128, lng: -74.0060, bank: 'JPMorgan Chase', currency: 'USD' },
  { country: 'Canada', city: 'Toronto', lat: 43.6532, lng: -79.3832, bank: 'RBC Royal Bank', currency: 'CAD' },
  { country: 'Germany', city: 'Frankfurt', lat: 50.1109, lng: 8.6821, bank: 'Deutsche Bank', currency: 'EUR' },
  { country: 'France', city: 'Paris', lat: 48.8566, lng: 2.3522, bank: 'BNP Paribas', currency: 'EUR' },
  { country: 'Japan', city: 'Tokyo', lat: 35.6762, lng: 139.6503, bank: 'MUFG Bank', currency: 'JPY' },
  { country: 'Australia', city: 'Sydney', lat: -33.8688, lng: 151.2093, bank: 'Commonwealth Bank', currency: 'AUD' },
  { country: 'UAE', city: 'Dubai', lat: 25.2048, lng: 55.2708, bank: 'Emirates NBD', currency: 'AED' },
  { country: 'United Kingdom', city: 'London', lat: 51.5074, lng: -0.1278, bank: 'Barclays', currency: 'GBP' }
];

const customerNames = [
  'Aarav Mehta', 'Ananya Iyer', 'John Smith', 'Emily Taylor', 'Carlos Silva',
  'Kenji Tanaka', 'Amelie Dubois', 'Hans Schmidt', 'Vikram Joshi', 'Chloe Davies'
];

const fraudTypes = [
  'Account Takeover (ATO)',
  'Synthetic Identity Fraud',
  'Phishing Injection',
  'Credential Stuffing',
  'Card Not Present (CNP)'
];

const devices = [
  'iPhone 15 Pro', 'MacBook Pro M3', 'ThinkPad T14', 'Galaxy S24 Ultra', 'iPad Air'
];

// POST /api/fraud triggers a new simulated live attack
export async function POST() {
  try {
    const events = readDatabase('fraud/world_events.json') || [];

    const locIndex = Math.floor(Math.random() * countries.length);
    const loc = countries[locIndex];
    const name = customerNames[Math.floor(Math.random() * customerNames.length)];
    const type = fraudTypes[Math.floor(Math.random() * fraudTypes.length)];
    const dev = devices[Math.floor(Math.random() * devices.length)];

    const roll = Math.random();
    let action: 'allow' | 'step_up' | 'block' = 'allow';
    let riskScore = Math.floor(5 + Math.random() * 20);
    let confidence = Math.floor(80 + Math.random() * 15);

    if (roll > 0.7) {
      action = 'block';
      riskScore = Math.floor(80 + Math.random() * 21);
      confidence = Math.floor(95 + Math.random() * 5);
    } else if (roll > 0.4) {
      action = 'step_up';
      riskScore = Math.floor(40 + Math.random() * 30);
      confidence = Math.floor(70 + Math.random() * 20);
    }

    const newAttack = {
      transaction_id: `TX-${generateUUID().slice(0, 8).toUpperCase()}`,
      session_id: `sess_global_${2000 + events.length}`,
      user_id: `usr_${String(200 + events.length).padStart(3, '0')}`,
      customer_name: name,
      country: loc.country,
      city: loc.city,
      latitude: loc.lat,
      longitude: loc.lng,
      bank: loc.bank,
      transaction_amount: Math.floor(1000 + Math.random() * 50000),
      currency: loc.currency,
      risk_score: riskScore,
      confidence,
      decision: action,
      fraud_type: type,
      timestamp: new Date().toISOString(),
      device: dev,
      ip_address: `198.51.100.${100 + events.length}`,
      beneficiary: `bene_global_${100 + events.length}`,
    };

    events.push(newAttack);
    writeDatabase('fraud/world_events.json', events);

    return NextResponse.json({
      success: true,
      data: newAttack,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
