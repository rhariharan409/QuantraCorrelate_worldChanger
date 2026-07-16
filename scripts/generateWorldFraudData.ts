import fs from 'fs';
import path from 'path';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// 20 countries with precise coordinate mapping
const countries = [
  { country: 'India', city: 'Mumbai', lat: 19.0760, lng: 72.8777, bank: 'State Bank of India', currency: 'INR' },
  { country: 'Singapore', city: 'Singapore', lat: 1.3521, lng: 103.8198, bank: 'DBS Bank', currency: 'SGD' },
  { country: 'United States', city: 'New York', lat: 40.7128, lng: -74.0060, bank: 'JPMorgan Chase', currency: 'USD' },
  { country: 'Canada', city: 'Toronto', lat: 43.6532, lng: -79.3832, bank: 'RBC Royal Bank', currency: 'CAD' },
  { country: 'Brazil', city: 'Sao Paulo', lat: -23.5505, lng: -46.6333, bank: 'Itau Unibanco', currency: 'BRL' },
  { country: 'Germany', city: 'Frankfurt', lat: 50.1109, lng: 8.6821, bank: 'Deutsche Bank', currency: 'EUR' },
  { country: 'France', city: 'Paris', lat: 48.8566, lng: 2.3522, bank: 'BNP Paribas', currency: 'EUR' },
  { country: 'Japan', city: 'Tokyo', lat: 35.6762, lng: 139.6503, bank: 'MUFG Bank', currency: 'JPY' },
  { country: 'Australia', city: 'Sydney', lat: -33.8688, lng: 151.2093, bank: 'Commonwealth Bank', currency: 'AUD' },
  { country: 'South Korea', city: 'Seoul', lat: 37.5665, lng: 126.9780, bank: 'Shinhan Bank', currency: 'KRW' },
  { country: 'UAE', city: 'Dubai', lat: 25.2048, lng: 55.2708, bank: 'Emirates NBD', currency: 'AED' },
  { country: 'Saudi Arabia', city: 'Riyadh', lat: 24.7136, lng: 46.6753, bank: 'Al Rajhi Bank', currency: 'SAR' },
  { country: 'South Africa', city: 'Johannesburg', lat: -26.2041, lng: 28.0473, bank: 'Standard Bank', currency: 'ZAR' },
  { country: 'Nigeria', city: 'Lagos', lat: 6.5244, lng: 3.3792, bank: 'Zenith Bank', currency: 'NGN' },
  { country: 'United Kingdom', city: 'London', lat: 51.5074, lng: -0.1278, bank: 'Barclays', currency: 'GBP' },
  { country: 'Italy', city: 'Milan', lat: 45.4642, lng: 9.1900, bank: 'UniCredit', currency: 'EUR' },
  { country: 'Spain', city: 'Madrid', lat: 40.4168, lng: -3.7038, bank: 'Banco Santander', currency: 'EUR' },
  { country: 'Mexico', city: 'Mexico City', lat: 19.4326, lng: -99.1332, bank: 'BBVA Bancomer', currency: 'MXN' },
  { country: 'Malaysia', city: 'Kuala Lumpur', lat: 3.1390, lng: 101.6869, bank: 'Maybank', currency: 'MYR' },
  { country: 'Thailand', city: 'Bangkok', lat: 13.7563, lng: 100.5018, bank: 'Bangkok Bank', currency: 'THB' }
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

function main() {
  const rootDir = path.resolve(process.cwd(), 'data');
  const fraudDir = path.join(rootDir, 'fraud');
  if (!fs.existsSync(fraudDir)) {
    fs.mkdirSync(fraudDir, { recursive: true });
  }

  const events: any[] = [];
  const now = Date.now();
  const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;

  for (let i = 1; i <= 200; i++) {
    const loc = countries[i % countries.length];
    const name = customerNames[i % customerNames.length];
    const type = fraudTypes[i % fraudTypes.length];
    const dev = devices[i % devices.length];

    const roll = Math.random();
    let action: 'allow' | 'step_up' | 'block' = 'allow';
    let riskScore = Math.floor(5 + Math.random() * 20);
    let confidence = Math.floor(80 + Math.random() * 15);

    if (roll > 0.8) {
      action = 'block';
      riskScore = Math.floor(80 + Math.random() * 21);
      confidence = Math.floor(95 + Math.random() * 5);
    } else if (roll > 0.5) {
      action = 'step_up';
      riskScore = Math.floor(40 + Math.random() * 30);
      confidence = Math.floor(70 + Math.random() * 20);
    }

    const timestamp = new Date(now - Math.random() * ninetyDaysMs).toISOString();

    events.push({
      transaction_id: `TX-${generateUUID().slice(0, 8).toUpperCase()}`,
      session_id: `sess_global_${1000 + i}`,
      user_id: `usr_${String(100 + i).padStart(3, '0')}`,
      customer_name: name,
      country: loc.country,
      city: loc.city,
      latitude: loc.lat,
      longitude: loc.lng,
      bank: loc.bank,
      transaction_amount: Math.floor(500 + Math.random() * 25000),
      currency: loc.currency,
      risk_score: riskScore,
      confidence,
      decision: action,
      fraud_type: type,
      timestamp,
      device: dev,
      ip_address: `198.51.100.${i}`,
      beneficiary: `bene_global_${i}`,
    });
  }

  fs.writeFileSync(path.join(fraudDir, 'world_events.json'), JSON.stringify(events, null, 2));
  console.log('Successfully generated global threat intelligence dataset!');
}

main();
