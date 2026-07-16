import fs from 'fs';
import path from 'path';

const FILES_TO_RECOLOR = [
  'app/page.tsx',
  'app/fraud-intelligence/page.tsx'
];

function main() {
  for (const relPath of FILES_TO_RECOLOR) {
    const fullPath = path.resolve(process.cwd(), relPath);
    if (!fs.existsSync(fullPath)) continue;

    console.log(`Recoloring: ${relPath}...`);
    let content = fs.readFileSync(fullPath, 'utf8');

    // Replace background and layouts
    content = content.replace(/bg-\[\#071426\]/g, "bg-[#181A1F]");
    content = content.replace(/bg-\[\#111827\]/g, "bg-[#22262E]");
    content = content.replace(/bg-gradient-to-tr from-\[\#2563EB\] to-\[\#7C3AED\]/g, "bg-gradient-to-tr from-[#00C896] to-[#00B8A0]");
    content = content.replace(/from-\[\#2563EB\] to-\[\#7C3AED\]/g, "from-[#00C896] to-[#00B8A0]");
    content = content.replace(/bg-\[\#2563EB\]\/15/g, "bg-[#00C896]/15");
    content = content.replace(/border-\[\#2563EB\]\/30/g, "border-[#00C896]/30");
    content = content.replace(/text-\[\#22D3EE\]/g, "text-[#3DD6D0]");

    // Update active tab bg
    content = content.replace(/activeTab === '(\w+)' \? 'bg-\[\#2563EB\] text-white shadow-md'/g, "activeTab === '$1' ? 'bg-gradient-to-r from-[#00C896] to-[#00B8A0] text-white shadow-[0_0_15px_rgba(0,200,150,0.3)]'");

    // Update metrics top glow and background
    content = content.replace(/bg-\[\#2563EB\]/g, "bg-[#00C896]");
    content = content.replace(/text-\[\#2563EB\]/g, "text-[#00C896]");
    content = content.replace(/border-\[\#2563EB\]/g, "border-[#00C896]");
    content = content.replace(/stroke-\[\#2563EB\]/g, "stroke-[#00C896]");
    content = content.replace(/fill-\[\#2563EB\]/g, "fill-[#00C896]");

    // Recharts tooltip
    content = content.replace(/contentStyle=\{\{ background: '\#071426', border: '1px solid rgba\(255,255,255,0.15\)'/g, "contentStyle={{ background: '#2B313B', border: '1px solid rgba(255,255,255,0.08)'");

    // Recolor Statuses
    content = content.replace(/text-\[\#10B981\] bg-\[\#10B981\]\/15/g, "text-[#00C896] bg-[#00C896]/15");
    content = content.replace(/text-\[\#EF4444\] bg-\[\#EF4444\]\/15/g, "text-[#FF5C6C] bg-[#FF5C6C]/15");
    content = content.replace(/text-\[\#F59E0B\] bg-\[\#F59E0B\]\/15/g, "text-[#F5A623] bg-[#F5A623]/15");

    content = content.replace(/bg-\[\#10B981\]\/15 text-\[\#10B981\] border-\[\#10B981\]\/30/g, "bg-[#00C896]/15 text-[#00C896] border-[#00C896]/30");
    content = content.replace(/bg-\[\#EF4444\]\/15 text-\[\#EF4444\] border-\[\#EF4444\]\/30/g, "bg-[#FF5C6C]/15 text-[#FF5C6C] border-[#FF5C6C]/30");
    content = content.replace(/bg-\[\#F59E0B\]\/15 text-\[\#F59E0B\] border-\[\#F59E0B\]\/30/g, "bg-[#F5A623]/15 text-[#F5A623] border-[#F5A623]/30");

    // Standard CSS classes replacements
    content = content.replace(/text-\[\#10B981\]/g, "text-[#00C896]");
    content = content.replace(/text-\[\#EF4444\]/g, "text-[#FF5C6C]");
    content = content.replace(/text-\[\#F59E0B\]/g, "text-[#F5A623]");

    content = content.replace(/bg-\[\#EF4444\]/g, "bg-[#FF5C6C]");
    content = content.replace(/bg-\[\#10B981\]/g, "bg-[#00C896]");

    content = content.replace(/border-white\/10/g, "border-white/5");

    fs.writeFileSync(fullPath, content, 'utf8');
    console.log(`Finished recoloring: ${relPath}`);
  }
}

main();
