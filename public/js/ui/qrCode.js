/**
 * Compact, dependency-free ISO 18004 QR Code (EC Level L, Versions 1–6)
 * so players on phones can scan the lobby invite link straight from a laptop/tablet screen.
 */

// GF(256) tables with polynomial 0x11D
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
}

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a] + LOG[b]];
}

function rsGenerator(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, ecCount) {
  const gen = rsGenerator(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

// Level L parameters for Versions 1..6 (byte capacity up to 134 bytes — plenty for room URLs)
const VERSION_SPEC = [
  null,
  { size: 21, total: 26, ecPerBlock: 7, blocks: 1, align: [] },
  { size: 25, total: 44, ecPerBlock: 10, blocks: 1, align: [6, 18] },
  { size: 29, total: 70, ecPerBlock: 15, blocks: 1, align: [6, 22] },
  { size: 33, total: 100, ecPerBlock: 20, blocks: 1, align: [6, 26] },
  { size: 37, total: 134, ecPerBlock: 26, blocks: 1, align: [6, 30] },
  { size: 41, total: 172, ecPerBlock: 18, blocks: 2, align: [6, 34] },
];

function encodeBytes(text) {
  const bytes = new TextEncoder().encode(text);
  let ver = 1;
  while (ver < VERSION_SPEC.length) {
    const spec = VERSION_SPEC[ver];
    const dataCap = spec.total - spec.ecPerBlock * spec.blocks;
    if (bytes.length + 2 <= dataCap) break;
    ver++;
  }
  if (ver >= VERSION_SPEC.length) ver = VERSION_SPEC.length - 1;
  const spec = VERSION_SPEC[ver];
  const dataCap = spec.total - spec.ecPerBlock * spec.blocks;
  const trimmed = bytes.slice(0, Math.max(0, dataCap - 2));

  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(trimmed.length, 8);
  for (const b of trimmed) pushBits(b, 8);
  for (let i = 0; i < 4 && bits.length < dataCap * 8; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let b = 0; b < 8; b++) v = (v << 1) | bits[i + b];
    codewords.push(v);
  }
  let padToggle = 0;
  while (codewords.length < dataCap) {
    codewords.push(padToggle++ % 2 === 0 ? 0xec : 0x11);
  }

  // Split blocks & compute RS ECC
  const blockLen = Math.floor(dataCap / spec.blocks);
  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = Uint8Array.from(codewords.slice(b * blockLen, (b + 1) * blockLen));
    dataBlocks.push(slice);
    ecBlocks.push(rsRemainder(slice, spec.ecPerBlock));
  }

  const finalBytes = [];
  for (let i = 0; i < blockLen; i++) {
    for (let b = 0; b < spec.blocks; b++) finalBytes.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) finalBytes.push(ecBlocks[b][i]);
  }

  return { ver, spec, finalBytes };
}

function buildMatrix(text) {
  const { spec, finalBytes } = encodeBytes(text);
  const n = spec.size;
  const grid = Array.from({ length: n }, () => new Int8Array(n)); // 0 empty, 1 black, -1 white
  const reserved = Array.from({ length: n }, () => new Uint8Array(n));

  const setMod = (r, c, dark, isFunc = false) => {
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    grid[r][c] = dark ? 1 : -1;
    if (isFunc) reserved[r][c] = 1;
  };

  const drawFinder = (tr, tc) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = tr + dr;
        const c = tc + dc;
        if (r < 0 || c < 0 || r >= n || c >= n) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setMod(r, c, inOuter && (border || inner), true);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    setMod(6, i, i % 2 === 0, true);
    setMod(i, 6, i % 2 === 0, true);
  }

  // Alignment pattern(s)
  for (const r of spec.align) {
    for (const c of spec.align) {
      if (reserved[r][c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setMod(r + dr, c + dc, dark, true);
        }
      }
    }
  }

  // Reserve format info areas & dark module
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = 1;
      reserved[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][n - 1 - i] = 1;
    reserved[n - 1 - i][8] = 1;
  }
  setMod(n - 8, 8, true, true);

  // Place data bits (mask 0: (r + c) % 2 === 0)
  const bitStream = [];
  for (const byte of finalBytes) {
    for (let i = 7; i >= 0; i--) bitStream.push((byte >> i) & 1);
  }

  let bitIdx = 0;
  let upward = true;
  for (let col = n - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < n; step++) {
      const r = upward ? n - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = col - dx;
        if (reserved[r][c]) continue;
        const bit = bitIdx < bitStream.length ? bitStream[bitIdx++] : 0;
        const masked = ((r + c) & 1) === 0 ? bit ^ 1 : bit;
        setMod(r, c, masked === 1, false);
      }
    }
    upward = !upward;
  }

  // Format bits for EC Level L (01) + Mask 0 (000) => 0x77C4 (111011111000100)
  const fmt = 0b111011111000100;
  const fBit = (i) => ((fmt >> i) & 1) === 1;
  const coords1 = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ];
  const coords2 = [
    [n - 1, 8], [n - 2, 8], [n - 3, 8], [n - 4, 8], [n - 5, 8], [n - 6, 8], [n - 7, 8],
    [8, n - 8], [8, n - 7], [8, n - 6], [8, n - 5], [8, n - 4], [8, n - 3], [8, n - 2], [8, n - 1],
  ];
  for (let i = 0; i < 15; i++) {
    const bit = fBit(14 - i);
    setMod(coords1[i][0], coords1[i][1], bit, true);
    setMod(coords2[i][0], coords2[i][1], bit, true);
  }

  return grid;
}

export function drawQRCode(canvas, text, dark = '#12151C', light = '#FFFFFF') {
  const grid = buildMatrix(text);
  const n = grid.length;
  const quiet = 3;
  const total = n + quiet * 2;
  const scale = Math.max(3, Math.floor(180 / total));
  canvas.width = total * scale;
  canvas.height = total * scale;
  const g = canvas.getContext('2d');
  g.fillStyle = light;
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = dark;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c] === 1) {
        g.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
      }
    }
  }
}
