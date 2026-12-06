import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";
const W = 1024, H = 1024, buf = new Uint8Array(W * H * 3);
const hex = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const px = (x: number, y: number, c: [number, number, number], a = 1) => {
  const ix = x | 0, iy = y | 0; if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
  const i = (iy * W + ix) * 3;
  if (a >= 1) { buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; return; }
  const inv = 1 - a; buf[i] = (buf[i] * inv + c[0] * a) | 0; buf[i + 1] = (buf[i + 1] * inv + c[1] * a) | 0; buf[i + 2] = (buf[i + 2] * inv + c[2] * a) | 0;
};
const rect = (x: number, y: number, w: number, h: number, c: string, a = 1) => {
  const col = hex(c), x0 = Math.max(0, x | 0), y0 = Math.max(0, y | 0), x1 = Math.min(W, (x + w) | 0), y1 = Math.min(H, (y + h) | 0);
  for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) px(xx, yy, col, a);
};
const circle = (cx: number, cy: number, r: number, c: string, a = 1) => {
  const col = hex(c);
  for (let yy = (cy - r - 1) | 0; yy <= (cy + r + 1) | 0; yy++) for (let xx = (cx - r - 1) | 0; xx <= (cx + r + 1) | 0; xx++) {
    const d = Math.hypot(xx - cx, yy - cy); if (d <= r + 0.5) px(xx, yy, col, a * Math.min(1, r + 0.5 - d));
  }
};
const line = (x0: number, y0: number, x1: number, y1: number, r: number, c: string) => {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= steps; i++) circle(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps, r, c);
};
const poly = (pts: number[][], c: string, a = 1) => {
  const col = hex(c), ys = pts.map((p) => p[1]), y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(H - 1, Math.ceil(Math.max(...ys)));
  for (let y = y0; y <= y1; y++) {
    const xs: number[] = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y)) xs.push(xi + (y - yi) * (xj - xi) / (yj - yi));
    }
    xs.sort((u, v) => u - v);
    for (let k = 0; k < xs.length; k += 2) for (let x = Math.max(0, Math.ceil(xs[k])); x <= Math.min(W - 1, Math.floor(xs[k + 1] ?? xs[k])); x++) px(x, y, col, a);
  }
};

const FONT: Record<string, string> = {
  A: "ehhvhhh", B: "uhhuhuu", C: "fgggggf", D: "uhhhhhu", E: "vgguggv", F: "vgguggg", G: "fggkhhe", H: "hhhvhhh", I: "e44444e", J: "v2222i4", K: "hikokih", L: "ggggggv",
  M: "hrllhhh", N: "hpljhhh", O: "ehhhhhe", P: "uhhuggg", Q: "ehhhjje", R: "uhhukih", S: "ehge1he", T: "v444444", U: "hhhhhhe", V: "hhhhha4", W: "hhlllrh", X: "ha444ah",
  Y: "hha4444", Z: "v1248gv", "0": "ehjlphe", "1": "4c4444e", "2": "e11e8gv", "3": "u11e11u", "4": "999v111", "5": "vggu11u", "6": "e8guhhe", "7": "v124888", "8": "ehhehhe", "9": "ehhf12e",
  " ": "0000000", ".": "0000044", ",": "0000048", ":": "0400040", ";": "0400048", "-": "000e000", "/": "11248gg", "&": "cag6hgf", "·": "0004000", "(": "2488842", ")": "8422248", "+": "004e400",
};
const text = (x: number, y: number, s: string, sc: number, c: string, gap = 2) => {
  for (let i = 0, cx = x; i < s.length; i++, cx += 5 * sc + gap) {
    const g = FONT[s[i].toUpperCase()] ?? FONT[" "];
    for (let r = 0; r < 7; r++) for (let b = 0, bits = parseInt(g[r], 32); b < 5; b++) if ((bits >> (4 - b)) & 1) rect(cx + b * sc, y + r * sc, sc, sc, c);
  }
};

type Story = { tag: string; tagBg: string; title: string; sub1: string; sub2: string; sky: string; draw: (x: number, y: number, w: number, h: number) => void };
const STORIES: Story[] = [
  { tag: "MIDDLE EAST", tagBg: "#B83A2D", sky: "#202E42", title: "GAZA: HAMAS CHIEF KILLED", sub1: "NAFEZ SABIH HIT IN AIRSTRIKE;", sub2: "DOHA HOSTS IRAN-GCC SECURITY TALKS",
    draw: (x, y, w, h) => {
      rect(x, y + 96, w / 2, 52, "#172130");
      for (const [bx, bw, bh] of [[24, 34, 92], [68, 46, 108], [122, 34, 82], [164, 38, 98]]) {
        rect(x + bx, y + h - bh, bw, bh, "#111A27");
        for (let wy = y + h - bh + 10; wy < y + h - 18; wy += 14) rect(x + bx + 8, wy, bw - 16, 5, "#2C3E57");
      }
      circle(x + 124, y + 60, 21, "#E3643B", 0.95); circle(x + 130, y + 48, 14, "#F2B84B", 0.8); circle(x + 140, y + 34, 17, "#8A95A5", 0.65);
      rect(x + w / 2, y, w / 2, h, "#23425A"); rect(x + w / 2, y + 106, w / 2, 42, "#193042");
      poly([[x + 298, y + 108], [x + 412, y + 108], [x + 434, y + 134], [x + 276, y + 134]], "#E8DEC4");
      circle(x + 355, y + 58, 21, "#E5A93B"); circle(x + 362, y + 58, 16, "#23425A");
      for (const sx of [296, 326, 355, 384, 414]) circle(x + sx, y + 96, 7.5, "#F5F1E8");
    } },
  { tag: "SOUTH ASIA", tagBg: "#C46A28", sky: "#D4E0E8", title: "8 SLAIN AT REKO DIQ MINE", sub1: "BALOCHISTAN ATTACK ON MINE CAMP;", sub2: "1,000+ RESCUED, BARRICK HALTS OPS",
    draw: (x, y, w, h) => {
      poly([[x, y + 112], [x + 145, y + 48], [x + 305, y + 80], [x + w, y + 42], [x + w, y + h], [x, y + h]], "#C89B62");
      poly([[x + 30, y + 134], [x + 170, y + 82], [x + 335, y + 102], [x + w, y + 76], [x + w, y + h], [x, y + h]], "#AE7A4C");
      poly([[x + 70, y + 148], [x + 210, y + 106], [x + 380, y + 116], [x + w, y + 98], [x + w, y + h], [x, y + h]], "#8E5C38");
      line(x + 208, y + 112, x + 232, y + 28, 2.5, "#1E2D3D"); line(x + 256, y + 112, x + 232, y + 28, 2.5, "#1E2D3D");
      line(x + 216, y + 78, x + 248, y + 78, 2, "#1E2D3D"); circle(x + 232, y + 32, 11, "#35495E");
      rect(x + 318, y + 96, 44, 18, "#E5A93B"); circle(x + 328, y + 115, 6, "#1E2D3D"); circle(x + 352, y + 115, 6, "#1E2D3D");
      rect(x, y + 118, w, 30, "#464F5B"); for (let i = 0; i < 9; i++) rect(x + 48 + i * 42, y + 110, 22, 7, i % 2 ? "#FFFDF8" : "#B83A2D");
    } },
  { tag: "EUROPE", tagBg: "#2E5A88", sky: "#172742", title: "UKRAINE VOWS DEEP STRIKES", sub1: "DEC 6 FORCES DAY AMID BARRAGES;", sub2: "FRANCE TO HALVE RUSSIAN VISAS",
    draw: (x, y, w, h) => {
      rect(x, y + 124, w / 2, 24, "#2A3F5E");
      line(x + 88, y + 146, x + 116, y + 32, 3, "#7892B2"); line(x + 144, y + 146, x + 116, y + 32, 3, "#7892B2");
      line(x + 74, y + 62, x + 158, y + 62, 2.5, "#7892B2"); line(x + 82, y + 92, x + 150, y + 92, 2.5, "#7892B2");
      circle(x + 116, y + 48, 17, "#E5A93B", 0.9); circle(x + 122, y + 44, 9, "#FFDF7D", 0.85);
      rect(x + w / 2, y, w / 2, h, "#E6ECF2"); rect(x + 316, y + 28, 76, 98, "#1E3A63"); rect(x + 322, y + 34, 64, 86, "#2A4D82");
      for (let i = 0; i < 12; i++) circle(x + 354 + Math.cos((i * Math.PI) / 6) * 20, y + 76 + Math.sin((i * Math.PI) / 6) * 20, 2.2, "#F2B84B");
      line(x + 302, y + 124, x + 408, y + 30, 5, "#B83A2D");
    } },
  { tag: "OCEANIA", tagBg: "#1F6E78", sky: "#182F4E", title: "BONDI BEACH VIGIL: 15,000", sub1: "SYDNEY CHANUKAH MEMORIAL HONORS", sub2: "VICTIMS ONE YEAR AFTER ATTACK",
    draw: (x, y, w, h) => {
      poly([[x, y + 86], [x + 95, y + 68], [x + 170, y + 88], [x, y + 96]], "#243D5C");
      rect(x, y + 94, w, 54, "#1F647B"); poly([[x, y + 110], [x + 230, y + 120], [x + w, y + 148], [x, y + h]], "#E4C998");
      line(x + 240, y + 102, x + 240, y + 28, 3, "#E5A93B"); line(x + 216, y + 102, x + 264, y + 102, 3, "#E5A93B");
      for (const d of [18, 36, 54, 72]) {
        line(x + 240 - d, y + 48, x + 240 + d, y + 48, 2, "#E5A93B");
        line(x + 240 - d, y + 48, x + 240 - d, y + 34, 2, "#E5A93B"); line(x + 240 + d, y + 48, x + 240 + d, y + 34, 2, "#E5A93B");
        circle(x + 240 - d, y + 29, 5, "#F2B84B", 0.35); circle(x + 240 + d, y + 29, 5, "#F2B84B", 0.35);
        circle(x + 240 - d, y + 29, 3, "#FFE17D"); circle(x + 240 + d, y + 29, 3, "#FFE17D");
      }
      circle(x + 240, y + 23, 6, "#F2B84B", 0.4); circle(x + 240, y + 23, 3.5, "#FFE17D");
      for (let i = 0; i < 20; i++) circle(x + 24 + i * 21, y + 124 + (i % 3) * 6, 3.8, "#F5B841");
    } },
  { tag: "AFRICA", tagBg: "#9E4B27", sky: "#D89D64", title: "RSF CARGO PLANE DESTROYED", sub1: "SUDAN ARMY STRIKES NYALA AIRPORT;", sub2: "DISPUTE OVER DRONE HIT ON UN SITE",
    draw: (x, y, w, h) => {
      poly([[x, y + 92], [x + 120, y + 76], [x + 280, y + 90], [x + w, y + 78], [x + w, y + 102], [x, y + 102]], "#C2834A");
      rect(x, y + 98, w, 50, "#BC7D45"); rect(x, y + 112, w, 24, "#4C5460");
      for (let i = 0; i < 9; i++) rect(x + 18 + i * 52, y + 123, 24, 3, "#B8C0CA");
      poly([[x + 106, y + 107], [x + 238, y + 102], [x + 252, y + 116], [x + 96, y + 118]], "#2F3843");
      poly([[x + 102, y + 107], [x + 88, y + 80], [x + 114, y + 105]], "#2F3843"); poly([[x + 148, y + 112], [x + 126, y + 126], [x + 174, y + 114]], "#222A33");
      circle(x + 178, y + 94, 19, "#D94E28"); circle(x + 186, y + 72, 20, "#464B53", 0.85);
      poly([[x + 340, y + 112], [x + 368, y + 86], [x + 396, y + 112]], "#F8F8F6"); poly([[x + 402, y + 112], [x + 426, y + 90], [x + 450, y + 112]], "#F8F8F6");
      rect(x + 356, y + 102, 24, 5, "#2E78C2"); rect(x + 416, y + 103, 20, 5, "#2E78C2");
    } },
  { tag: "AMERICAS", tagBg: "#1F7A4C", sky: "#0F1D32", title: "US STOCKS OPEN 23/5 TRADE", sub1: "NASDAQ & ARCA LAUNCH SUN 9 PM ET", sub2: "FOR NEAR-ROUND-THE-CLOCK EQUITIES",
    draw: (x, y, w, h) => {
      for (let i = 1; i <= 4; i++) line(x + 24, y + i * 28, x + w - 24, y + i * 28, 0.8, "#203654");
      for (let i = 0; i < 14; i++) rect(x + 42 + i * 28, y + 136 - ((i * 19) % 34 + 10), 12, (i * 19) % 34 + 10, "#193A4C");
      const pts = [[38, 118], [104, 94], [160, 108], [224, 70], [290, 82], [356, 44], [434, 30]];
      for (let i = 0; i < pts.length - 1; i++) line(x + pts[i][0], y + pts[i][1], x + pts[i + 1][0], y + pts[i + 1][1], 3.5, "#34D399");
      circle(x + 434, y + 30, 7.5, "#F2B84B"); circle(x + 92, y + 52, 27, "#1E3554"); circle(x + 92, y + 52, 23, "#142640");
      line(x + 92, y + 52, x + 92, y + 35, 2.5, "#F2B84B"); line(x + 92, y + 52, x + 106, y + 56, 2.5, "#F2B84B");
      text(x + 130, y + 45, "23/5", 2, "#34D399", 2);
    } },
];
rect(0, 0, W, H, "#F4EFE4"); rect(0, 0, W, 134, "#132038"); rect(0, 134, W, 5, "#E5A93B");
text(30, 24, "WORLD NEWS", 6, "#FFFFFF", 4); text(32, 82, "SUNDAY, 6 DECEMBER 2026", 4, "#F2B84B", 3);
text(644, 34, "GLOBAL DIGEST", 3, "#B8C7DC", 2); text(644, 72, "6 REGIONS · ONE DAY", 2, "#8EA5C4", 2);
circle(944, 67, 34, "#1E3554"); circle(944, 67, 30, "#132038"); line(914, 67, 974, 67, 1.5, "#3E628F"); line(944, 37, 944, 97, 1.5, "#3E628F");
circle(934, 56, 7, "#E5A93B", 0.85); circle(956, 60, 9, "#E5A93B", 0.85); circle(954, 80, 6, "#E5A93B", 0.85);
STORIES.forEach((st, idx) => {
  const col = idx % 2, row = (idx / 2) | 0, cx = 28 + col * 494, cy = 154 + row * 270, cw = 474, ch = 254;
  rect(cx + 4, cy + 5, cw, ch, "#DDD5C4"); rect(cx - 1, cy - 1, cw + 2, ch + 2, "#CFC6B4");
  rect(cx, cy, cw, ch, "#FFFDF8"); rect(cx, cy, cw, 148, st.sky); st.draw(cx, cy, cw, 148);
  rect(cx + 12, cy + 12, st.tag.length * 12 + 18, 24, st.tagBg); text(cx + 21, cy + 17, st.tag, 2, "#FFFFFF", 2);
  text(cx + 16, cy + 162, st.title, 3, "#132038", 2); text(cx + 16, cy + 196, st.sub1, 2, "#394657", 2); text(cx + 16, cy + 218, st.sub2, 2, "#394657", 2);
});
rect(0, 976, W, 48, "#132038"); rect(28, 987, 162, 26, "#E5A93B"); text(37, 993, "ASIA & SPORT", 2, "#132038", 2);
text(204, 993, "JAVA MARKET COLLAPSE: 2 DEAD · M6.0 BAIKAL · F1 ABU DHABI", 2, "#F4EFE4", 2);
const crcTab = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); return c >>> 0; });
const crc32 = (b: Uint8Array) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = crcTab[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type: string, data: Uint8Array) => {
  const out = new Uint8Array(12 + data.length), dv = new DataView(out.buffer);
  dv.setUint32(0, data.length); out.set(Buffer.from(type), 4); out.set(data, 8); dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length))); return out;
};
const raw = new Uint8Array(H * (1 + W * 3));
for (let y = 0; y < H; y++) { raw[y * (1 + W * 3)] = 0; raw.set(buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1); }
const ihdr = new Uint8Array(13), idv = new DataView(ihdr.buffer); idv.setUint32(0, W); idv.setUint32(4, H); ihdr[8] = 8; ihdr[9] = 2;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", new Uint8Array(0))]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true }); writeFileSync(join(outDir, "entry.png"), png);
