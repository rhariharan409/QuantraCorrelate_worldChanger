import fs from 'fs';
import path from 'path';

const FILES_TO_UPDATE = [
  'app/page.tsx',
  'app/fraud-intelligence/page.tsx',
  'README.md',
  'package.json'
];

function main() {
  for (const relPath of FILES_TO_UPDATE) {
    const fullPath = path.resolve(process.cwd(), relPath);
    if (!fs.existsSync(fullPath)) {
      console.log(`Skipping non-existent file: ${relPath}`);
      continue;
    }

    console.log(`Renaming occurrences in: ${relPath}...`);
    let content = fs.readFileSync(fullPath, 'utf8');

    // Replace various forms of SentinelFuse
    content = content.replace(/SentinelFuse SOC/g, 'Quantra Correlate');
    content = content.replace(/SentinelFuse Command Center/g, 'Quantra Correlate');
    content = content.replace(/SentinelFuse/g, 'Quantra Correlate');
    content = content.replace(/SENTINELFUSE/g, 'QUANTRA CORRELATE');
    content = content.replace(/sentinelfuse/g, 'quantracorrelate');

    fs.writeFileSync(fullPath, content, 'utf8');
    console.log(`Successfully updated: ${relPath}`);
  }
}

main();
