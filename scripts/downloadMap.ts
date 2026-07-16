import fs from 'fs';
import path from 'path';
import https from 'https';

const MAP_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

function main() {
  const publicDir = path.resolve(process.cwd(), 'public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  const targetPath = path.join(publicDir, 'world-110m.json');
  console.log(`Downloading world TopoJSON map from ${MAP_URL}...`);

  const file = fs.createWriteStream(targetPath);
  https.get(MAP_URL, (response) => {
    response.pipe(file);
    file.on('finish', () => {
      file.close();
      console.log(`Successfully saved world map to ${targetPath}`);
    });
  }).on('error', (err) => {
    fs.unlinkSync(targetPath);
    console.error(`Error downloading world map: ${err.message}`);
  });
}

main();
