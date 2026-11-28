// The World in One Day — Friday 27 November 2026.
// A make.fun news-image entry: a program that paints a 1024x1024 newspaper
// front page summing up 27 November 2026 and writes it to /output/entry.png.
// Node 22, standard library only. No network, no clock, no randomness, so
// two runs write the exact same bytes.
//
// The day's stories, checked against wire reporting of 27 November 2026:
//  - EU leaders fail to agree the 2028-2034 budget; the 45bn Ukraine loan
//    is deferred to December after 12 hours of talks in Brussels.
//  - Tanker attacks in the Strait of Hormuz push Brent crude near $98.
//  - Houthis strike Aramco's Jazan refinery again; 1 worker killed.
//  - Russia fires 155 drones at Ukraine overnight; 110 are downed.
//  - Israeli strikes in Gaza kill 10, including a senior Hamas figure.
//  - Congo's Ebola outbreak passes 12,000 cases; 5,904 people dead.
//  - New Zealand's final count leaves parliament deadlocked at 65 of 130.
//  - A building collapse in Karachi kills 7; 14 people are still missing.
//  - Thanksgiving storms cut power across the United States.
//  - Washington clears a $622M deal to maintain Ukraine's F-16 jets.

import { deflateSync } from 'node:zlib';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// ---------------------------------------------------------------------------
// Canvas: one RGBA buffer, 1024 by 1024. Colours live in one object.
// ---------------------------------------------------------------------------

const W = 1024;
const H = 1024;
const buf = new Uint8Array(W * H * 4);

const C = {
  paper: 0xfaf7ef,
  ink: 0x161616,
  red: 0xb22222,
  navy: 0x183460,
  blue: 0x1e5a96,
  teal: 0x0e6e5f,
  gold: 0xb08416,
  grey: 0x70706a,
  pale: 0xece7dc,
  white: 0xffffff,
  orange: 0xd46418,
};

function set(x: number, y: number, c: number): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  buf[i] = (c >> 16) & 255;
  buf[i + 1] = (c >> 8) & 255;
  buf[i + 2] = c & 255;
  buf[i + 3] = 255;
}

function rect(x: number, y: number, w: number, h: number, c: number): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) set(xx, yy, c);
  }
}

function hline(x0: number, x1: number, y: number, c: number): void {
  for (let x = x0; x <= x1; x++) set(x, y, c);
}

function vline(x: number, y0: number, y1: number, c: number): void {
  for (let y = y0; y <= y1; y++) set(x, y, c);
}

// Bresenham line.
function seg(x0: number, y0: number, x1: number, y1: number, c: number): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    set(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

// A line drawn several pixels wide, for emphasis.
function thick(x0: number, y0: number, x1: number, y1: number, w: number, c: number): void {
  for (let d = 0; d < w; d++) {
    seg(x0, y0 + d, x1, y1 + d, c);
    seg(x0 + d, y0, x1 + d, y1, c);
  }
}

function disc(cx: number, cy: number, r: number, c: number): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) set(cx + x, cy + y, c);
  }
}

function ring(cx: number, cy: number, r: number, c: number): void {
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    set(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c);
  }
}

// ---------------------------------------------------------------------------
// 5x7 bitmap font. Each glyph is seven rows of five characters: '1' is a
// filled pixel, '0' is empty. Uppercase, digits, punctuation.
// ---------------------------------------------------------------------------

const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
};

function textWidth(str: string, sc: number): number {
  return str.length * 6 * sc - sc;
}

function drawText(str: string, x: number, y: number, sc: number, c: number): void {
  let cx = x;
  for (const ch of str) {
    const rows = FONT[ch] ?? FONT[' '];
    for (let r = 0; r < 7; r++) {
      const bits = rows[r];
      for (let col = 0; col < 5; col++) {
        if (bits[col] === '1') rect(cx + col * sc, y + r * sc, sc, sc, c);
      }
    }
    cx += 6 * sc;
  }
}

function drawCentred(str: string, cx: number, y: number, sc: number, c: number): void {
  drawText(str, cx - Math.floor(textWidth(str, sc) / 2), y, sc, c);
}

// Greedy word wrap to a pixel width.
function wrap(str: string, maxW: number, sc: number): string[] {
  const words = str.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur === '' ? w : cur + ' ' + w;
    if (textWidth(next, sc) <= maxW) {
      cur = next;
    } else {
      if (cur !== '') lines.push(cur);
      cur = w;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------------------
// PNG writer: RGBA, no filtering, zlib level 9, CRC32.
// ---------------------------------------------------------------------------

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let v = i;
  for (let j = 0; j < 8; j++) v = v & 1 ? 0xedb88320 ^ (v >>> 1) : v >>> 1;
  CRC_TABLE[i] = v >>> 0;
}

function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (const b of data) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function u32be(n: number): Buffer {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0, 0);
  return b;
}

function pngChunk(kind: string, data: Buffer): Buffer {
  const kb = Buffer.from(kind, 'ascii');
  const body = Buffer.concat([kb, data]);
  return Buffer.concat([u32be(data.length), body, u32be(crc32(body))]);
}

function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // filter: none
    Buffer.from(buf.buffer, y * W * 4, W * 4).copy(raw, y * (1 + W * 4) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Pictograms: one small drawing per story, each in an 88x88 box.
// ---------------------------------------------------------------------------

function euStars(x: number, y: number): void {
  // EU circle of stars on a navy disc; the top star is red: no deal.
  disc(x + 44, y + 44, 40, C.navy);
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 - 90) * (Math.PI / 180);
    const sx = Math.round(x + 44 + 28 * Math.cos(a));
    const sy = Math.round(y + 44 + 28 * Math.sin(a));
    disc(sx, sy, 3, i === 0 ? C.red : C.gold);
  }
  disc(x + 44, y + 44, 4, C.gold);
}

function tanker(x: number, y: number): void {
  // Tanker under way: hull, bridge, funnel with smoke, rolling sea.
  rect(x + 8, y + 38, 72, 16, C.navy);
  seg(x + 8, y + 38, x + 2, y + 48, C.navy);
  seg(x + 80, y + 38, x + 86, y + 48, C.navy);
  hline(x + 2, x + 86, y + 54, C.navy);
  rect(x + 56, y + 18, 14, 20, C.navy);
  rect(x + 60, y + 22, 6, 4, C.white);
  rect(x + 20, y + 24, 10, 14, C.red);
  disc(x + 25, y + 16, 4, C.grey);
  disc(x + 30, y + 10, 3, C.grey);
  rect(x + 34, y + 28, 10, 10, C.gold);
  for (let i = 0; i < 3; i++) {
    const wy = y + 62 + i * 6;
    for (let xx = x; xx < x + 88; xx += 16) {
      seg(xx, wy, xx + 8, wy + 3, C.blue);
      seg(xx + 8, wy + 3, xx + 16, wy, C.blue);
    }
  }
}

function refineryFire(x: number, y: number): void {
  // Refinery stacks with a flame on the tallest, and two interceptor arcs.
  rect(x + 14, y + 28, 12, 46, C.navy);
  rect(x + 34, y + 16, 12, 58, C.navy);
  rect(x + 54, y + 42, 24, 32, C.blue);
  rect(x + 58, y + 34, 16, 8, C.blue);
  seg(x + 40, y + 16, x + 34, y + 4, C.orange);
  seg(x + 40, y + 16, x + 46, y + 4, C.orange);
  seg(x + 40, y + 16, x + 40, y + 2, C.orange);
  disc(x + 40, y + 8, 3, C.red);
  seg(x + 62, y + 30, x + 70, y + 18, C.grey);
  seg(x + 70, y + 18, x + 80, y + 26, C.grey);
  hline(x + 6, x + 82, y + 74, C.ink);
}

function droneSwarm(x: number, y: number): void {
  // Quadcopter seen from above, ringed by the rest of the swarm.
  seg(x + 14, y + 14, x + 74, y + 74, C.ink);
  seg(x + 74, y + 14, x + 14, y + 74, C.ink);
  rect(x + 38, y + 38, 12, 12, C.ink);
  ring(x + 14, y + 14, 9, C.ink);
  ring(x + 74, y + 14, 9, C.ink);
  ring(x + 14, y + 74, 9, C.ink);
  ring(x + 74, y + 74, 9, C.ink);
  disc(x + 44, y + 6, 2, C.grey);
  disc(x + 82, y + 44, 2, C.grey);
  disc(x + 6, y + 44, 2, C.grey);
  disc(x + 44, y + 82, 2, C.grey);
}

function rubble(x: number, y: number): void {
  // A damaged building: jagged top, cracks, smoke rising.
  rect(x + 14, y + 30, 60, 44, C.grey);
  rect(x + 14, y + 30, 20, 10, C.paper);
  rect(x + 54, y + 30, 20, 6, C.paper);
  seg(x + 30, y + 40, x + 40, y + 54, C.ink);
  seg(x + 52, y + 44, x + 46, y + 60, C.ink);
  rect(x + 22, y + 46, 8, 10, C.ink);
  rect(x + 58, y + 46, 8, 10, C.ink);
  disc(x + 30, y + 18, 5, C.grey);
  disc(x + 44, y + 10, 4, C.grey);
  disc(x + 56, y + 20, 3, C.grey);
  disc(x + 40, y + 70, 3, C.red);
}

function virus(x: number, y: number): void {
  // Ebola virus: a spiked disc, red on pale.
  disc(x + 44, y + 44, 22, C.red);
  for (let i = 0; i < 10; i++) {
    const a = (i * 36) * (Math.PI / 180);
    const x1 = Math.round(x + 44 + 22 * Math.cos(a));
    const y1 = Math.round(y + 44 + 22 * Math.sin(a));
    const x2 = Math.round(x + 44 + 33 * Math.cos(a));
    const y2 = Math.round(y + 44 + 33 * Math.sin(a));
    seg(x1, y1, x2, y2, C.red);
    disc(x2, y2, 3, C.red);
  }
  disc(x + 36, y + 38, 4, C.white);
  disc(x + 52, y + 50, 3, C.white);
}

function beehive(x: number, y: number): void {
  // New Zealand's Beehive: a stepped tower with a flag.
  rect(x + 34, y + 10, 20, 14, C.navy);
  rect(x + 28, y + 24, 32, 14, C.navy);
  rect(x + 22, y + 38, 44, 14, C.navy);
  rect(x + 16, y + 52, 56, 14, C.navy);
  rect(x + 12, y + 66, 64, 6, C.navy);
  seg(x + 44, y + 10, x + 44, y + 2, C.ink);
  rect(x + 44, y + 2, 12, 7, C.red);
  disc(x + 30, y + 31, 2, C.white);
  disc(x + 58, y + 31, 2, C.white);
  disc(x + 30, y + 45, 2, C.white);
  disc(x + 58, y + 45, 2, C.white);
  disc(x + 30, y + 59, 2, C.white);
  disc(x + 58, y + 59, 2, C.white);
}

function collapse(x: number, y: number): void {
  // A leaning, collapsed slab with dust.
  seg(x + 20, y + 12, x + 68, y + 30, C.ink);
  seg(x + 68, y + 30, x + 60, y + 44, C.ink);
  seg(x + 60, y + 44, x + 12, y + 26, C.ink);
  seg(x + 12, y + 26, x + 20, y + 12, C.ink);
  seg(x + 24, y + 48, x + 74, y + 62, C.grey);
  seg(x + 74, y + 62, x + 66, y + 74, C.grey);
  seg(x + 66, y + 74, x + 16, y + 60, C.grey);
  seg(x + 16, y + 60, x + 24, y + 48, C.grey);
  disc(x + 78, y + 52, 4, C.grey);
  disc(x + 84, y + 40, 3, C.grey);
  disc(x + 10, y + 66, 3, C.grey);
}

// ---------------------------------------------------------------------------
// Front page: masthead, date band, lead story, six panels, collapse strip.
// ---------------------------------------------------------------------------

interface Story {
  tag: string;
  head: string;
  sub: string;
  art: (x: number, y: number) => void;
  accent: number;
}

const STORIES: Story[] = [
  {
    tag: 'HORMUZ',
    head: 'TANKER ATTACKS ROCK HORMUZ',
    sub: 'BRENT NEARS $98 AS OIL FEARS GROW',
    art: tanker,
    accent: C.blue,
  },
  {
    tag: 'GULF',
    head: 'HOUTHIS STRIKE JAZAN AGAIN',
    sub: '1 KILLED AT ARAMCO REFINERY',
    art: refineryFire,
    accent: C.orange,
  },
  {
    tag: 'UKRAINE',
    head: 'RUSSIA FIRES 155 DRONES',
    sub: '110 DOWNED; 1 KILLED IN ZAPORIZHZHIA',
    art: droneSwarm,
    accent: C.navy,
  },
  {
    tag: 'GAZA',
    head: 'GAZA STRIKES KILL 10',
    sub: 'SENIOR HAMAS FIGURE SLAIN IN DEIR AL-BALAH',
    art: rubble,
    accent: C.red,
  },
  {
    tag: 'HEALTH',
    head: 'EBOLA PASSES 12,000 CASES',
    sub: 'CONGO TOLL: 5,904 DEAD, MINISTRY SAYS',
    art: virus,
    accent: C.teal,
  },
  {
    tag: 'NEW ZEALAND',
    head: 'NZ PARLIAMENT DEADLOCKED',
    sub: 'COALITION 65 OF 130; KINGMAKER HOLDS 7',
    art: beehive,
    accent: C.gold,
  },
];

const MX = 40;
const CW = W - 2 * MX;

function card(st: Story, x: number, y: number, w: number, h: number): void {
  rect(x, y, w, 2, C.ink);
  const tx = x + 108;
  const tw = w - 120;
  drawText(st.tag, tx, y + 14, 2, st.accent);
  const heads = wrap(st.head, tw, 3);
  let hy = y + 36;
  for (const ln of heads.slice(0, 2)) {
    drawText(ln, tx, hy, 3, C.ink);
    hy += 24;
  }
  const subs = wrap(st.sub, tw, 2);
  let by = hy + 4;
  for (const ln of subs.slice(0, 2)) {
    drawText(ln, tx, by, 2, C.grey);
    by += 16;
  }
  st.art(x + 10, y + Math.floor(h / 2) - 44);
}

function drawPage(): void {
  rect(0, 0, W, H, C.paper);

  // Masthead.
  rect(0, 0, W, 10, C.red);
  drawCentred('THE WORLD IN ONE DAY', W / 2, 30, 7, C.ink);
  // Date band.
  rect(MX, 96, CW, 34, C.ink);
  drawCentred('FRIDAY, 27 NOVEMBER 2026', W / 2, 104, 3, C.white);
  rect(MX, 140, CW, 4, C.ink);

  // Lead story: the EU budget failure.
  const ly = 158;
  drawText('BRUSSELS', MX + 16, ly + 14, 2, C.red);
  drawText('EU BUDGET TALKS', MX + 16, ly + 40, 5, C.ink);
  drawText('END WITHOUT DEAL', MX + 16, ly + 92, 5, C.ink);
  drawText('45BN UKRAINE LOAN DEFERRED TO DECEMBER', MX + 16, ly + 144, 2, C.ink);
  drawText('24 STATES BACKED IT AFTER 12 HOURS OF TALKS', MX + 16, ly + 166, 2, C.grey);
  // EU stars pictogram on the right of the lead.
  const dx = W - MX - 300;
  const dy = ly + 20;
  rect(dx - 12, dy - 12, 288, 168, C.pale);
  euStars(dx + 88, dy + 8);
  drawCentred('NO DEAL, 27 NOV', dx + 132, dy + 138, 2, C.grey);
  rect(MX, ly + 196, CW, 2, C.ink);

  // Grid: 2 columns x 3 rows.
  const gw = Math.floor((CW - 24) / 2);
  const gh = 146;
  const gy0 = ly + 216;
  for (let i = 0; i < 6; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    card(STORIES[i], MX + col * (gw + 24), gy0 + row * (gh + 12), gw, gh);
  }

  // Bottom strip: Karachi collapse.
  const sy = gy0 + 3 * (gh + 12) + 4;
  rect(MX, sy, CW, 2, C.ink);
  drawText('KARACHI', MX + 108, sy + 14, 2, C.gold);
  drawText('BUILDING COLLAPSE TOLL RISES TO 7', MX + 108, sy + 36, 3, C.ink);
  drawText('14 STILL MISSING AFTER THE COLLAPSE', MX + 108, sy + 64, 2, C.grey);
  collapse(MX + 10, sy + 6);

  // Also line and footer.
  drawCentred(
    'ALSO: THANKSGIVING STORMS CUT POWER ACROSS THE US - US CLEARS $622M F-16 DEAL',
    W / 2,
    952,
    1,
    C.grey,
  );
  drawCentred('COMPILED FROM WIRE REPORTS  -  ALL TIMES UTC', W / 2, H - 26, 1, C.grey);
}

// ---------------------------------------------------------------------------
// Run.
// ---------------------------------------------------------------------------

drawPage();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, 'entry.png');
writeFileSync(outPath, encodePNG());
chmodSync(outPath, 0o644);
