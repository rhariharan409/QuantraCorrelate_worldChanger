const { Jimp } = require('jimp');
const path = require('path');

async function main() {
  const logoPath = path.resolve(__dirname, '../public/logo.png');
  console.log(`Loading logo image from ${logoPath}...`);

  const image = await Jimp.read(logoPath);

  // Iterate over pixels to make the checkered background transparent
  image.scan(0, 0, image.bitmap.width, image.bitmap.height, function (x, y, idx) {
    const r = this.bitmap.data[idx + 0];
    const g = this.bitmap.data[idx + 1];
    const b = this.bitmap.data[idx + 2];
    const a = this.bitmap.data[idx + 3];

    // Check if the pixel is part of the white/grey checkered grid
    // White square: R/G/B are all near 255 (e.g. > 240) and very close.
    // Grey square: R/G/B are all near 203 (e.g. between 190 and 215) and very close.
    const isGreyWhite = Math.abs(r - g) < 8 && Math.abs(g - b) < 8 && Math.abs(r - b) < 8;
    const isWhiteSquare = r > 230 && isGreyWhite;
    const isGreySquare = r > 180 && r < 225 && isGreyWhite;

    if (isWhiteSquare || isGreySquare) {
      // Set alpha to 0 (fully transparent)
      this.bitmap.data[idx + 3] = 0;
    }
  });

  // Save the modified image
  await image.write(logoPath);
  console.log(`Checkerboard background removed. Saved back to ${logoPath}`);
}

main().catch(console.error);
