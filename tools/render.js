/* 开发用：把画布渲染成 PNG，方便直接看效果。
   用法：node tools/render.js out.png            (总览图)
        node tools/render.js out.png room       (房间)      */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

global.window = global;
global.Sfx = { play(){}, unlock(){}, setEnabled(){}, enabled:false };

/* ── 假 canvas：把 fillRect 写进像素缓冲 ── */
function FakeCtx(buf, w, h) {
  this.fillStyle = '#000';
  this.globalAlpha = 1;
  this.imageSmoothingEnabled = false;
  this._b = buf; this._w = w; this._h = h; this._stack = [];
}
function parseColor(c) {
  if (!c) return null;
  c = String(c).trim();
  let m;
  if ((m = /^#([0-9a-f]{3})$/i.exec(c))) {
    return [parseInt(m[1][0] + m[1][0], 16), parseInt(m[1][1] + m[1][1], 16), parseInt(m[1][2] + m[1][2], 16), 1];
  }
  if ((m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(c))) {
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, m[2] ? parseInt(m[2], 16) / 255 : 1];
  }
  if ((m = /^rgba?\(([^)]+)\)$/i.exec(c))) {
    const p = m[1].split(',').map(v => parseFloat(v));
    return [p[0] | 0, p[1] | 0, p[2] | 0, p.length > 3 ? p[3] : 1];
  }
  return [255, 0, 255, 1];
}
FakeCtx.prototype.fillRect = function (x, y, w, h) {
  const col = parseColor(this.fillStyle);
  if (!col) return;
  const a = col[3] * this.globalAlpha;
  if (a <= 0) return;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const px = x + i, py = y + j;
      if (px < 0 || py < 0 || px >= this._w || py >= this._h) continue;
      const o = (py * this._w + px) * 3;
      this._b[o]     = Math.round(this._b[o]     * (1 - a) + col[0] * a);
      this._b[o + 1] = Math.round(this._b[o + 1] * (1 - a) + col[1] * a);
      this._b[o + 2] = Math.round(this._b[o + 2] * (1 - a) + col[2] * a);
    }
  }
};
FakeCtx.prototype.clearRect = function () {};
FakeCtx.prototype.save = function () { this._stack.push(this.globalAlpha); };
FakeCtx.prototype.restore = function () { this.globalAlpha = this._stack.pop(); };

function FakeCanvas(w, h, bg) {
  this.width = w; this.height = h;
  this.style = {};
  this.buf = Buffer.alloc(w * h * 3, 0);
  if (bg) {
    const c = parseColor(bg);
    for (let i = 0; i < w * h; i++) { this.buf[i * 3] = c[0]; this.buf[i * 3 + 1] = c[1]; this.buf[i * 3 + 2] = c[2]; }
  }
  this._ctx = new FakeCtx(this.buf, w, h);
}
FakeCanvas.prototype.getContext = function () { return this._ctx; };
FakeCanvas.prototype.getBoundingClientRect = function () { return { left: 0, top: 0, width: this.width, height: this.height }; };

/* ── PNG 编码 ── */
const CRC_T = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC_T[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function writePNG(file, buf, w, h, scale) {
  scale = scale || 1;
  const W = w * scale, H = h * scale;
  const raw = Buffer.alloc((W * 3 + 1) * H);
  let p = 0;
  for (let y = 0; y < H; y++) {
    raw[p++] = 0;
    const sy = (y / scale) | 0;
    for (let x = 0; x < W; x++) {
      const sx = (x / scale) | 0;
      const o = (sy * w + sx) * 3;
      raw[p++] = buf[o]; raw[p++] = buf[o + 1]; raw[p++] = buf[o + 2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  fs.writeFileSync(file, Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]));
}

const load = (f) => eval(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
load('js/pixel.js');
load('js/sprites.js');
load('js/minigames.js');

const out = process.argv[2] || 'preview.png';
const what = process.argv[3] || 'sheet';

if (what === 'room') {
  const H = parseInt(process.argv[6] || '120', 10);
  const cv = new FakeCanvas(160, H, '#000');
  const px = new global.Px(cv, 160, H);
  const hour = parseInt(process.argv[4] || '12', 10);
  const L = global.Sprites.roomLayout(H);
  global.Sprites.drawRoom(px, { t: 3, hour: hour, lampOn: hour >= 19 || hour < 6, bowlFull: true });
  global.Sprites.drawPet(px, 80, L.footY, { species: process.argv[5] || 'giant', k: 1, t: 0.3, face: 'happy', cos: {} });
  if (hour >= 19 || hour < 6) global.Sprites.drawNight(px, 0.36, true);
  writePNG(out, cv.buf, 160, H, 4);

} else if (what === 'icons') {
  const ids = ['feed','play','bath','sleep','wake','shop','dress','medal','more','game_catch','game_run','game_memory','day','sound_on','sound_off'];
  const cols = 7, cell = 22;
  const cv = new FakeCanvas(cols * cell, Math.ceil(ids.length / cols) * cell, '#f3e6cf');
  const px = new global.Px(cv, cv.width, cv.height);
  ids.forEach((id, i) => {
    const ox = (i % cols) * cell + 3, oy = Math.floor(i / cols) * cell + 3;
    const sub = { rect: (x, y, w, h, c) => px.rect(x + ox, y + oy, w, h, c) };
    // 用一个偏移代理，把 16x16 的图标画到格子里
    const proxy = Object.create(global.Px.prototype);
    proxy.w = 16; proxy.h = 16; proxy.ctx = px.ctx;
    proxy.rect = (x, y, w, h, c) => px.rect(x + ox, y + oy, w, h, c);
    global.Sprites.drawIcon(proxy, id, 8, 8);
  });
  writePNG(out, cv.buf, cv.width, cv.height, 6);
} else if (what === 'game') {
  const kind = process.argv[4] || 'catch';
  const H = parseInt(process.argv[5] || '120', 10);
  const cv = new FakeCanvas(160, H, '#000');
  const px = new global.Px(cv, 160, H);
  const g = global.MiniGames.create(kind, { species: 'giant', wear: {}, h: H });
  g.start();
  for (let i = 0; i < 120; i++) g.update(1 / 60, { left: false, right: false, jump: i === 40, pointerDown: false, pointerX: 80, tapX: null, tapY: null, numKey: -1 });
  g.draw(px);
  writePNG(out, cv.buf, 160, H, 4);
} else {
  // 总览：两种宠物 × 尺寸 / 表情 / 装扮
  const CW = 340, CH = 200;
  const cv = new FakeCanvas(CW, CH, '#f6ecd8');
  const px = new global.Px(cv, CW, CH);
  const faces = ['idle', 'happy', 'sad', 'sleep', 'eat', 'dizzy'];
  let x = 34;
  faces.forEach(f => { global.Sprites.drawPet(px, x, 58, { species: 'giant', k: 1, t: 0.3, face: f, cos: {} }); x += 50; });
  x = 34;
  faces.forEach(f => { global.Sprites.drawPet(px, x, 118, { species: 'red', k: 1, t: 0.3, face: f, cos: {} }); x += 50; });
  // 尺寸
  global.Sprites.drawPet(px, 24, 168, { species: 'giant', k: 0.62, t: 0, face: 'happy', cos: {} });
  global.Sprites.drawPet(px, 60, 168, { species: 'giant', k: 0.8, t: 0, face: 'happy', cos: {} });
  global.Sprites.drawPet(px, 100, 168, { species: 'giant', k: 1, t: 0, face: 'happy', cos: {} });
  // 装扮
  global.Sprites.drawPet(px, 145, 168, { species: 'giant', k: 1, t: 0, face: 'happy', cos: { head: 'hat_leaf', neck: 'scarf' } });
  global.Sprites.drawPet(px, 190, 168, { species: 'red', k: 1, t: 0, face: 'happy', cos: { head: 'bow', face: 'glasses' } });
  global.Sprites.drawPet(px, 235, 168, { species: 'giant', k: 1, t: 0, face: 'happy', cos: { head: 'crown', neck: 'scarf' } });
  global.Sprites.drawPet(px, 275, 168, { species: 'red', k: 1, t: 0, face: 'happy', cos: { head: 'flower' } });
  // 道具
  const items = ['bamboo', 'apple', 'berry', 'cake', 'medicine', 'coin', 'rock', 'ball'];
  items.forEach((id, i) => global.Sprites.drawItem(px, id, 275, 14 + i * 16, 1));
  writePNG(out, cv.buf, CW, CH, 3);
}
console.log('wrote ' + out);
