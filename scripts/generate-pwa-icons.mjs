import fs from 'node:fs';
import zlib from 'node:zlib';

function createPng(width, height, pixelFn) {
  // Signature
  const sig = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);

  // CRC32 Table
  const crcTable = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    crcTable[i] = c;
  }
  function crc32(buf) {
    let crc = 0 ^ (-1);
    for (let i = 0; i < buf.length; i++) {
      crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xFF];
    }
    return (crc ^ (-1)) >>> 0;
  }

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    const toCrc = Buffer.concat([typeBuf, data]);
    crcBuf.writeUInt32BE(crc32(toCrc), 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  // IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // deflate
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // no interlace

  // Raw Scanlines
  const rowSize = 1 + width * 4;
  const rawData = Buffer.alloc(height * rowSize);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    rawData[rowOffset] = 0; // filter None
    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;
      const [r, g, b, a] = pixelFn(x, y, width, height);
      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  const idat = zlib.deflateSync(rawData);
  const iend = Buffer.alloc(0);

  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', iend)
  ]);
}

// Generate an icon
function drawApexIcon(x, y, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  const rCorner = w * 0.22; // rounded square radius

  // Check rounded rectangle bounds
  const dx = Math.abs(x - cx);
  const dy = Math.abs(y - cy);
  const half = w * 0.44;

  let insideBox = false;
  if (dx <= half && dy <= half) {
    if (dx > half - rCorner && dy > half - rCorner) {
      const cornerDx = dx - (half - rCorner);
      const cornerDy = dy - (half - rCorner);
      if (cornerDx * cornerDx + cornerDy * cornerDy <= rCorner * rCorner) {
        insideBox = true;
      }
    } else {
      insideBox = true;
    }
  }

  if (!insideBox) {
    return [0, 0, 0, 0]; // transparent outside
  }

  // Gradient background: #4F46E5 (79, 70, 229) to #1E1B4B (30, 27, 75)
  const gradT = (x + y) / (w + h);
  let bgR = Math.round(79 * (1 - gradT * 0.5) + 30 * gradT * 0.5);
  let bgG = Math.round(70 * (1 - gradT * 0.5) + 27 * gradT * 0.5);
  let bgB = Math.round(229 * (1 - gradT * 0.5) + 95 * gradT * 0.5);

  // Normalized coordinates: -1 to 1
  const nx = (x - cx) / (w * 0.35);
  const ny = (y - cy) / (h * 0.35);

  // Apex "A" shape
  // Top: (0, -0.65), Bottom Left: (-0.6, 0.65), Bottom Right: (0.6, 0.65)
  // Legs thickness and crossbar
  let isA = false;

  // Triangle bounds:
  if (ny >= -0.65 && ny <= 0.65) {
    const halfWidthAtY = 0.6 * (ny + 0.65) / 1.3;
    const legThick = 0.25;

    // Outer boundary
    if (Math.abs(nx) <= halfWidthAtY) {
      // Inner cut-out triangle
      const innerHalf = 0.6 * (ny - 0.05) / 0.7;
      const isInnerHole = (ny > 0.05 && Math.abs(nx) < innerHalf);
      
      // Cut between legs at bottom
      const isBottomSplit = (ny > 0.25 && Math.abs(nx) < 0.2);

      if (!isInnerHole && !isBottomSplit) {
        isA = true;
      }
    }
  }

  // Cyan dot at center bottom: (0, 0.35), radius 0.12
  const dotDx = nx - 0;
  const dotDy = ny - 0.35;
  const isDot = (dotDx * dotDx + dotDy * dotDy <= 0.12 * 0.12);

  if (isDot) {
    return [56, 189, 248, 255]; // #38BDF8 vibrant cyan
  }

  if (isA) {
    return [255, 255, 255, 255]; // white letter A
  }

  return [bgR, bgG, bgB, 255];
}

const png192 = createPng(192, 192, drawApexIcon);
fs.writeFileSync('public/icon-192.png', png192);

const png512 = createPng(512, 512, drawApexIcon);
fs.writeFileSync('public/icon-512.png', png512);

const pngApple = createPng(180, 180, drawApexIcon);
fs.writeFileSync('public/apple-touch-icon.png', pngApple);

console.log('Generated PNG icons successfully!');
