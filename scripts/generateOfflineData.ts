import fs from 'fs';
import path from 'path';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const cities = [
  { city: 'Mumbai', country: 'India' },
  { city: 'Delhi', country: 'India' },
  { city: 'Bengaluru', country: 'India' },
  { city: 'Chennai', country: 'India' },
  { city: 'London', country: 'UK' },
  { city: 'New York', country: 'USA' },
  { city: 'Paris', country: 'France' },
  { city: 'Tokyo', country: 'Japan' },
  { city: 'Sydney', country: 'Australia' },
  { city: 'Berlin', country: 'Germany' },
];

const devices = [
  'dev_iphone_15',
  'dev_macbook_pro_16',
  'dev_pixel_8',
  'dev_thinkpad_t14',
  'dev_samsung_s24',
  'dev_ipad_air',
];

const IndianNames = [
  'Aarav Mehta', 'Ananya Iyer', 'Rohan Sharma', 'Diya Patel', 'Kabir Nair',
  'Aditi Sen', 'Vihaan Gupta', 'Sneha Rao', 'Arjun Verma', 'Kavya Reddy',
  'Amit Mishra', 'Priyanka Bose', 'Vikram Joshi', 'Shruti Pillai', 'Aditya Roy',
  'Neha Deshmukh', 'Yash Kulkarni', 'Tanvi Hegde', 'Rudra Pandey', 'Sanjana Malhotra'
];

const InternationalNames = [
  'John Smith', 'Emma Watson', 'David Miller', 'Sophia Dubois', 'James Wilson',
  'Olivia Jones', 'Michael Brown', 'Emily Taylor', 'Daniel Davies', 'Chloe Evans',
  'Hans Schmidt', 'Amelie Laurent', 'Yuki Tanaka', 'Kenji Sato', 'Alex Garcia',
  'Isabella Rossi', 'Mateo Fernandez', 'Lucas Silva', 'Elena Petrova', 'Zoe Wright'
];

function generateUsers(count: number) {
  const users: any[] = [];
  const roles = ['Retail', 'Wealth Management', 'Corporate Partner', 'HNW Client'];
  
  for (let i = 1; i <= count; i++) {
    const id = `usr_${String(i).padStart(3, '0')}`;
    const isIndian = Math.random() > 0.5;
    const fullName = isIndian 
      ? IndianNames[i % IndianNames.length] 
      : InternationalNames[i % InternationalNames.length];
    
    const emailName = fullName.toLowerCase().replace(' ', '.');
    const email = `${emailName}@finspark-bank.com`;
    const phone = isIndian 
      ? `+91 98${Math.floor(10000000 + Math.random() * 90000000)}`
      : `+1 555-${Math.floor(100 + Math.random() * 900)}-${Math.floor(1000 + Math.random() * 9000)}`;

    const age = Math.floor(22 + Math.random() * 55);
    const primaryLoc = cities[i % cities.length];
    const usualDevice = devices[i % devices.length];

    const typicalHours = [
      { hour: Math.floor(9 + Math.random() * 4), count: 12 },
      { hour: Math.floor(14 + Math.random() * 4), count: 8 }
    ];

    const beneficiaries = [
      `bene_internal_${100 + i}`,
      `bene_external_${200 + i}`,
      `bene_merchant_${300 + i}`,
    ];

    const riskProfile = Math.random() > 0.9 ? 'High' : Math.random() > 0.6 ? 'Medium' : 'Low';
    const balance = Math.floor(5000 + Math.random() * 150000);

    users.push({
      user_id: id,
      full_name: `${fullName} (${i})`,
      email,
      phone,
      age,
      city: primaryLoc.city,
      country: primaryLoc.country,
      preferred_language: isIndian ? (Math.random() > 0.5 ? 'hi' : 'ta') : 'en',
      account_type: roles[i % roles.length],
      device_id: usualDevice,
      usual_location: `${primaryLoc.city}, ${primaryLoc.country}`,
      usual_login_hours: typicalHours,
      average_transaction: Math.floor(100 + Math.random() * 2000),
      existing_beneficiaries: beneficiaries,
      risk_profile: riskProfile,
      customer_since: new Date(Date.now() - (365 * 24 * 60 * 60 * 1000) * (1 + Math.random() * 3)).toISOString().slice(0, 10),
      last_login: new Date(Date.now() - Math.random() * 2 * 24 * 60 * 60 * 1000).toISOString(),
      account_balance: balance,
    });
  }

  return users;
}

function generateHistory(users: any[]) {
  const telemetry: any[] = [];
  const transactions: any[] = [];
  const decisions: any[] = [];
  const feedback: any[] = [];
  const baselines: any[] = [];
  const muleNetwork: Record<string, any> = {};

  const now = Date.now();
  const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;

  for (const user of users) {
    const historyCount = Math.floor(5 + Math.random() * 16);
    
    // Setup baseline details
    baselines.push({
      id: generateUUID(),
      user_id: user.user_id,
      avg_transaction_amount: user.average_transaction,
      common_locations: [{ location: user.usual_location, count: historyCount }],
      common_devices: [{ device_id: user.device_id, count: historyCount }],
      typical_login_hours: user.usual_login_hours,
      updated_at: new Date(now).toISOString(),
    });

    // Create mule network relationships for this user
    const hasMuleRing = user.risk_profile === 'High' && Math.random() > 0.5;
    const muleCount = hasMuleRing ? 6 + Math.floor(Math.random() * 9) : 2 + Math.floor(Math.random() * 3);
    const nodes: any[] = [];
    const edges: any[] = [];

    // Add root node
    nodes.push({
      id: user.user_id,
      position: { x: 50, y: 150 },
      data: { label: `Root: ${user.user_id}` },
      type: 'input',
      style: { background: '#1e1b4b', border: '1px solid #6366f1', color: '#fff', borderRadius: '8px' },
    });

    const addedNodes = new Set<string>();
    addedNodes.add(user.user_id);

    for (let h = 1; h <= muleCount; h++) {
      const bId = `bene_mule_${user.user_id}_${h}`;
      nodes.push({
        id: bId,
        position: { x: 150 + h * 100, y: 80 + (h % 3) * 50 },
        data: { label: `Hop ${h}: ${bId}\n$${Math.floor(user.average_transaction * (0.8 + Math.random() * 0.4))}` },
        style: {
          background: hasMuleRing ? '#450a0a' : '#022c22',
          border: hasMuleRing ? '1px solid #ef4444' : '1px solid #10b981',
          color: '#fff',
          borderRadius: '8px',
        },
      });

      const prev = h === 1 ? user.user_id : `bene_mule_${user.user_id}_${h - 1}`;
      edges.push({
        id: `edge-${prev}-${bId}`,
        source: prev,
        target: bId,
        animated: hasMuleRing,
        style: { stroke: hasMuleRing ? '#f43f5e' : '#10b981' },
      });
    }

    muleNetwork[user.user_id] = {
      nodes,
      edges,
      muleDetected: hasMuleRing,
    };

    // Generate historic records
    for (let j = 0; j < historyCount; j++) {
      const session_id = `sess_${user.user_id}_${j}`;
      const timeOffset = Math.random() * ninetyDaysMs;
      const created_at = new Date(now - timeOffset).toISOString();

      // Risk level distribution selection (70% Allow, 20% Step-up, 10% Block)
      const roll = Math.random();
      let action: 'allow' | 'step_up' | 'block' = 'allow';
      let riskScore = Math.floor(5 + Math.random() * 20);
      let confidence = Math.floor(80 + Math.random() * 16);
      let reasoning = 'Access parameters align with expected baseline behavior.';
      
      let device = user.device_id;
      let location = user.usual_location;
      let amount = Math.floor(user.average_transaction * (0.5 + Math.random() * 0.8));
      let beneficiary = user.existing_beneficiaries[j % user.existing_beneficiaries.length];
      let isNewDevice = false;
      let isNewLocation = false;
      let isNewBeneficiary = false;

      if (roll > 0.9) {
        // Block Case (10%)
        action = 'block';
        riskScore = Math.floor(85 + Math.random() * 16);
        confidence = Math.floor(95 + Math.random() * 5);
        device = 'dev_unknown_hacker_pc';
        location = 'Lagos, Nigeria';
        isNewDevice = true;
        isNewLocation = true;
        isNewBeneficiary = true;
        amount = Math.floor(user.average_transaction * (5 + Math.random() * 5));
        beneficiary = 'bene_shady_laundering_account';
        reasoning = `CRITICAL FRAUD SIGNATURE: Access from Lagos, Nigeria on new client device. Followed by a transaction request of $${amount} (8.5x average) to unverified external beneficiary.`;
      } else if (roll > 0.7) {
        // Step-Up Case (20%)
        action = 'step_up';
        riskScore = Math.floor(40 + Math.random() * 31);
        confidence = Math.floor(70 + Math.random() * 21);
        device = 'dev_work_laptop_new';
        isNewDevice = true;
        reasoning = `Anomaly alert: Unrecognized client device (${device}) used. Access and location align with expected customer profile. Initiating Step-up verification request.`;
      }

      // 1. Ingest Telemetry
      telemetry.push({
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
      });

      // 2. Ingest Transaction
      transactions.push({
        id: generateUUID(),
        user_id: user.user_id,
        session_id,
        amount,
        beneficiary_id: beneficiary,
        is_new_beneficiary: isNewBeneficiary,
        created_at,
      });

      // 3. Risk Decision
      const decisionId = generateUUID();
      decisions.push({
        id: decisionId,
        user_id: user.user_id,
        session_id,
        risk_score: riskScore,
        confidence_score: confidence,
        action,
        reasoning,
        customer_facing_message: action === 'allow' ? 'Success' : action === 'block' ? 'Security Alert: Transaction blocked.' : 'Please confirm if you attempted this transfer of $' + amount,
        created_at,
      });

      // 4. Feedback (subset of step_up / blocks)
      if (action !== 'allow' && Math.random() > 0.4) {
        feedback.push({
          id: generateUUID(),
          decision_id: decisionId,
          customer_confirmed: action === 'step_up', // Confirmed if step-up, fraud flagged if blocked
          created_at,
        });
      }
    }
  }

  return {
    telemetry,
    transactions,
    decisions,
    feedback,
    baselines,
    muleNetwork,
  };
}

function main() {
  const dataDir = path.resolve(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
  }

  console.log('Generating 100 SOC user profiles...');
  const users = generateUsers(100);

  console.log('Generating timeline histories across 90 days...');
  const history = generateHistory(users);

  // Write all datasets to JSON files in data/
  fs.writeFileSync(path.join(dataDir, 'users.json'), JSON.stringify(users, null, 2));
  fs.writeFileSync(path.join(dataDir, 'telemetry_events.json'), JSON.stringify(history.telemetry, null, 2));
  fs.writeFileSync(path.join(dataDir, 'transactions.json'), JSON.stringify(history.transactions, null, 2));
  fs.writeFileSync(path.join(dataDir, 'risk_decisions.json'), JSON.stringify(history.decisions, null, 2));
  fs.writeFileSync(path.join(dataDir, 'feedback.json'), JSON.stringify(history.feedback, null, 2));
  fs.writeFileSync(path.join(dataDir, 'user_baselines.json'), JSON.stringify(history.baselines, null, 2));
  fs.writeFileSync(path.join(dataDir, 'mule_network.json'), JSON.stringify(history.muleNetwork, null, 2));

  console.log('Successfully created local JSON database inside data/ folder!');
}

main();
