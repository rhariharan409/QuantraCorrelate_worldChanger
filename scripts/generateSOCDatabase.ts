import fs from 'fs';
import path from 'path';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const banks = [
  'State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank',
  'Barclays', 'HSBC', 'JPMorgan Chase', 'Deutsche Bank', 'Citibank'
];

const cities = [
  { city: 'Mumbai', country: 'India' },
  { city: 'New Delhi', country: 'India' },
  { city: 'Bengaluru', country: 'India' },
  { city: 'Chennai', country: 'India' },
  { city: 'Kolkata', country: 'India' },
  { city: 'London', country: 'UK' },
  { city: 'New York', country: 'USA' },
  { city: 'Paris', country: 'France' },
  { city: 'Tokyo', country: 'Japan' },
  { city: 'Singapore', country: 'Singapore' },
];

const occupations = [
  'Software Engineer', 'Financial Analyst', 'Consultant', 'Medical Doctor',
  'Business Owner', 'Crypto Asset Trader', 'Freelance Designer', 'Student'
];

const devices = [
  'dev_iphone_15_pro', 'dev_macbook_m3', 'dev_pixel_8_pro', 'dev_thinkpad_x1',
  'dev_samsung_ultra', 'dev_ipad_pro_12'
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

function main() {
  const rootDir = path.resolve(process.cwd(), 'data');
  const folders = [
    'users',
    'graphs',
    'transactions',
    'telemetry',
    'risk',
    'feedback'
  ];

  for (const f of folders) {
    const fPath = path.join(rootDir, f);
    if (!fs.existsSync(fPath)) {
      fs.mkdirSync(fPath, { recursive: true });
    }
  }

  console.log('Generating 100 unique user profiles...');
  const users: any[] = [];
  
  for (let i = 1; i <= 100; i++) {
    const id = `usr_${String(i).padStart(3, '0')}`;
    const isIndian = Math.random() > 0.5;
    const name = isIndian
      ? IndianNames[i % IndianNames.length]
      : InternationalNames[i % InternationalNames.length];
    
    const email = `${name.toLowerCase().replace(' ', '.')}@finspark-vault.com`;
    const phone = isIndian
      ? `+91 98${Math.floor(10000000 + Math.random() * 90000000)}`
      : `+1 555-${Math.floor(100 + Math.random() * 900)}-${Math.floor(1000 + Math.random() * 9000)}`;

    const cityLoc = cities[i % cities.length];
    const dev = devices[i % devices.length];

    users.push({
      user_id: id,
      full_name: `${name} (${i})`,
      age: Math.floor(21 + Math.random() * 50),
      gender: Math.random() > 0.5 ? 'Male' : 'Female',
      phone,
      email,
      address: `Suite ${100 + i}, Financial District`,
      country: cityLoc.country,
      city: cityLoc.city,
      bank: banks[i % banks.length],
      account_number: `ACC${Math.floor(100000000000 + Math.random() * 900000000000)}`,
      account_type: i % 4 === 0 ? 'HNW Wealth' : i % 3 === 0 ? 'Corporate Ledger' : 'Standard Checking',
      balance: Math.floor(12000 + Math.random() * 850000),
      device_id: dev,
      home_location: `${cityLoc.city}, ${cityLoc.country}`,
      login_pattern: 'Biometric MFA Verified',
      preferred_login_hours: [
        { hour: Math.floor(8 + Math.random() * 4), count: 30 },
        { hour: Math.floor(14 + Math.random() * 5), count: 20 },
      ],
      average_transaction: Math.floor(200 + Math.random() * 5000),
      trusted_devices: [dev, 'dev_backup_web_portal'],
      trusted_locations: [`${cityLoc.city}, ${cityLoc.country}`],
      beneficiaries: [`bene_trust_${i}_1`, `bene_trust_${i}_2`],
      historical_risk_score: Math.floor(5 + Math.random() * 15),
      current_risk_score: Math.floor(5 + Math.random() * 15),
      fraud_history: Math.random() > 0.95 ? '1 Flagged Investigation (Resolved)' : 'Clear',
      occupation: occupations[i % occupations.length],
    });
  }

  // Write users list
  fs.writeFileSync(path.join(rootDir, 'users', 'users.json'), JSON.stringify(users, null, 2));

  console.log('Generating 10,000+ transactions & 5,000+ telemetry events...');
  const telemetryEvents: any[] = [];
  const transactions: any[] = [];
  const decisions: any[] = [];
  const feedback: any[] = [];

  const now = Date.now();
  const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;

  for (const user of users) {
    // Generate telemetry (50 - 60 events per user to reach 5,000+ total)
    const telCount = Math.floor(50 + Math.random() * 11);
    for (let j = 0; j < telCount; j++) {
      const sessionId = `sess_${user.user_id}_${j}`;
      const timestamp = new Date(now - Math.random() * ninetyDaysMs).toISOString();

      telemetryEvents.push({
        id: generateUUID(),
        user_id: user.user_id,
        session_id: sessionId,
        event_type: 'login',
        device_id: Math.random() > 0.95 ? 'dev_unknown_mac' : user.device_id,
        ip_address: `198.51.100.${Math.floor(1 + Math.random() * 254)}`,
        location: Math.random() > 0.95 ? 'Zurich, Switzerland' : user.home_location,
        is_new_device: Math.random() > 0.95,
        is_new_location: Math.random() > 0.95,
        created_at: timestamp,
      });
    }

    // Generate transactions (100 - 110 transactions per user to reach 10,000+ total)
    const txCount = Math.floor(100 + Math.random() * 11);
    for (let k = 0; k < txCount; k++) {
      const sessionId = `sess_${user.user_id}_${k % telCount}`;
      const timestamp = new Date(now - Math.random() * ninetyDaysMs).toISOString();
      const amount = Math.floor(user.average_transaction * (0.4 + Math.random() * 1.2));
      const beneficiary = k % 10 === 0 ? `bene_external_${k}` : user.beneficiaries[k % user.beneficiaries.length];
      const isNewBene = k % 10 === 0;

      transactions.push({
        id: generateUUID(),
        user_id: user.user_id,
        session_id: sessionId,
        amount,
        beneficiary_id: beneficiary,
        is_new_beneficiary: isNewBene,
        created_at: timestamp,
      });

      // Create decisions for a subset of transactions (e.g. 1 decision per session)
      if (k < telCount) {
        const roll = Math.random();
        let action: 'allow' | 'step_up' | 'block' = 'allow';
        let score = Math.floor(5 + Math.random() * 20);
        let confidence = Math.floor(80 + Math.random() * 15);
        let reasoning = 'Security parameters align with typical baseline profile.';

        if (roll > 0.9) {
          action = 'block';
          score = Math.floor(85 + Math.random() * 16);
          confidence = Math.floor(95 + Math.random() * 5);
          reasoning = 'Critical risk: Login from unrecognized Swiss client IP followed by anomalous outbound transfer request.';
        } else if (roll > 0.7) {
          action = 'step_up';
          score = Math.floor(40 + Math.random() * 31);
          confidence = Math.floor(75 + Math.random() * 15);
          reasoning = 'MFA check initiated due to device parameter discrepancy.';
        }

        const decisionId = generateUUID();
        decisions.push({
          id: decisionId,
          user_id: user.user_id,
          session_id: sessionId,
          risk_score: score,
          confidence_score: confidence,
          action,
          reasoning,
          customer_facing_message: action === 'allow' ? 'Verified' : action === 'block' ? 'Access blocked.' : 'Please confirm transfer of $' + amount,
          created_at: timestamp,
        });

        if (action !== 'allow' && Math.random() > 0.5) {
          feedback.push({
            id: generateUUID(),
            decision_id: decisionId,
            customer_confirmed: action === 'step_up',
            created_at: timestamp,
          });
        }
      }
    }
  }

  // Write datasets
  fs.writeFileSync(path.join(rootDir, 'telemetry', 'telemetry.json'), JSON.stringify(telemetryEvents, null, 2));
  fs.writeFileSync(path.join(rootDir, 'transactions', 'transactions.json'), JSON.stringify(transactions, null, 2));
  fs.writeFileSync(path.join(rootDir, 'risk', 'risk_decisions.json'), JSON.stringify(decisions, null, 2));
  fs.writeFileSync(path.join(rootDir, 'feedback', 'feedback.json'), JSON.stringify(feedback, null, 2));

  console.log('Generating 100 unique Money Mule graphs (usr_001.json ... usr_100.json)...');
  
  // Graph layouts list
  const layouts = ['tree', 'radial', 'hierarchical', 'force', 'dag'];
  const nodeTypes = ['customer', 'beneficiary', 'high_risk', 'mule', 'shell', 'offshore', 'crypto'];

  for (const user of users) {
    const layout = layouts[user.age % layouts.length];
    const isRisky = user.historical_risk_score > 12;
    const nodes: any[] = [];
    const edges: any[] = [];
    
    // Root node
    nodes.push({
      id: user.user_id,
      position: { x: 250, y: 50 },
      data: {
        label: `${user.full_name}\n(${user.user_id})`,
        account_id: user.user_id,
        account_holder: user.full_name,
        country: user.country,
        bank: user.bank,
        account_type: user.account_type,
        risk_score: user.historical_risk_score,
        incoming_amount: 0,
        outgoing_amount: user.average_transaction * 20,
        is_mule: false,
        is_shell: false,
        is_offshore: false,
        relationship: 'Primary Account Holder',
        last_activity: user.last_login,
      },
      style: { background: '#1e1b4b', border: '2px solid #6366f1', color: '#fff', padding: '10px', borderRadius: '8px' }
    });

    // Create unique tree sizes: e.g. 5 to 25 hops
    const hopCount = 5 + (user.age % 21); // 5 to 25
    
    for (let n = 1; n <= hopCount; n++) {
      const typeRoll = (n + user.age) % nodeTypes.length;
      const type = nodeTypes[typeRoll];
      const nodeId = `acc_${user.user_id}_hop_${n}`;

      let bg = '#022c22'; // Green (legitimate)
      let border = '1px solid #10b981';
      let nodeRisk = Math.floor(5 + Math.random() * 20);
      let relationship = 'Trusted Payee';
      let isMule = false;
      let isShell = false;
      let isOffshore = false;

      if (type === 'mule' || isRisky && n % 3 === 0) {
        bg = '#4c0519'; // Red (mule/fraud)
        border = '2px solid #ef4444';
        nodeRisk = Math.floor(80 + Math.random() * 20);
        relationship = 'Flagged Mule Account';
        isMule = true;
      } else if (type === 'high_risk') {
        bg = '#451a03'; // Orange
        border = '1px solid #f97316';
        nodeRisk = Math.floor(50 + Math.random() * 30);
        relationship = 'High Risk Association';
      } else if (type === 'shell' || type === 'offshore') {
        bg = '#311042'; // Purple
        border = '1px solid #c084fc';
        nodeRisk = Math.floor(60 + Math.random() * 30);
        relationship = type === 'shell' ? 'Registered Shell Company' : 'Offshore Tax Haven Entity';
        isShell = type === 'shell';
        isOffshore = type === 'offshore';
      }

      nodes.push({
        id: nodeId,
        position: {
          x: 100 + (n % 4) * 150,
          y: 120 + Math.floor(n / 4) * 100,
        },
        data: {
          label: `${nodeId}\n$${Math.floor(user.average_transaction * n)}`,
          account_id: nodeId,
          account_holder: `Beneficiary Entity ${n}`,
          country: n % 2 === 0 ? 'Cayman Islands' : user.country,
          bank: banks[(n + user.age) % banks.length],
          account_type: type === 'shell' ? 'Shell Corporate' : 'Retail Checking',
          risk_score: nodeRisk,
          incoming_amount: Math.floor(user.average_transaction * n),
          outgoing_amount: Math.floor(user.average_transaction * n * 0.9),
          is_mule: isMule,
          is_shell: isShell,
          is_offshore: isOffshore,
          relationship,
          last_activity: new Date(now - Math.random() * ninetyDaysMs).toISOString(),
        },
        style: { background: bg, border, color: '#fff', padding: '8px', borderRadius: '6px' }
      });

      // Edge link
      const source = n === 1 ? user.user_id : `acc_${user.user_id}_hop_${Math.floor(n / 2)}`;
      const amount = Math.floor(user.average_transaction * (1.2 - n * 0.03));
      const stroke = isMule ? '#ef4444' : nodeRisk > 50 ? '#f97316' : '#10b981';

      edges.push({
        id: `edge-${source}-${nodeId}`,
        source,
        target: nodeId,
        animated: isMule || nodeRisk > 50,
        label: `$${amount.toLocaleString()}`,
        style: { stroke, strokeWidth: Math.max(1, Math.min(6, Math.floor(amount / 1000))) },
        data: {
          amount,
          time: new Date(now - Math.random() * ninetyDaysMs).toLocaleString(),
          transfer_id: `TX-${generateUUID().slice(0, 8).toUpperCase()}`,
          country: n % 2 === 0 ? 'Cayman Islands' : user.country,
          bank: banks[(n + user.age) % banks.length],
          frequency: n % 3 === 0 ? 'Daily recurring' : 'Single wire',
          type: 'SWIFT wire transfer',
        }
      });
    }

    // Write individual graph file
    const graphData = {
      layout,
      nodes,
      edges,
      muleDetected: isRisky,
    };
    fs.writeFileSync(path.join(rootDir, 'graphs', `${user.user_id}.json`), JSON.stringify(graphData, null, 2));
  }

  console.log('Seeding successfully completed!');
}

main();
