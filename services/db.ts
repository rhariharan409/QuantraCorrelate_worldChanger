import fs from 'fs';
import path from 'path';

const dataDir = path.resolve(process.cwd(), 'data');

export function readDatabase(filename: string): any {
  try {
    const filePath = path.join(dataDir, filename);
    if (!fs.existsSync(filePath)) {
      return [];
    }
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    console.error(`Error reading local database file: ${filename}`, error);
    return [];
  }
}

export function writeDatabase(filename: string, data: any): void {
  try {
    const filePath = path.join(dataDir, filename);
    // Ensure data directory exists
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir);
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error(`Error writing to local database file: ${filename}`, error);
  }
}
