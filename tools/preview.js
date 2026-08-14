/* 开发用：把画布渲染成字符画，方便在终端里检查像素图。
   用法：node tools/preview.js [giant|red|room|item]  */
const fs = require('fs');
const path = require('path');

global.window = global;

function FakeCtx(grid, w, h) {
  this.fillStyle = '#000';
  this.globalAlpha = 1;
  this.imageSmoothingEnabled = false;
  this._g = grid; this._w = w; this._h = h;
  this._stack = [];
}
FakeCtx.prototype.fillRect = function (x, y, w, h) {
  if (this.globalAlpha < 1) return;              // 半透明遮罩不参与字符画
  const c = this.fillStyle;
  if (!c || /rgba\([^)]*,\s*0(\.0+)?\)/.test(c) || c === 'transparent') return;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const px = x + i, py = y + j;
      if (px < 0 || py < 0 || px >= this._w || py >= this._h) continue;
      this._g[py][px] = c;
    }
  }
};
FakeCtx.prototype.clearRect = function () {};
FakeCtx.prototype.save = function () { this._stack.push(this.globalAlpha); };
FakeCtx.prototype.restore = function () { this.globalAlpha = this._stack.pop(); };

function FakeCanvas(w, h) {
  this.width = w; this.height = h;
  this.style = {};
  this.grid = Array.from({ length: h }, () => Array(w).fill(null));
  this._ctx = new FakeCtx(this.grid, w, h);
}
FakeCanvas.prototype.getContext = function () { return this._ctx; };
FakeCanvas.prototype.getBoundingClientRect = function () {
  return { left: 0, top: 0, width: this.width, height: this.height };
};

const load = (f) => eval(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
load('js/pixel.js');
load('js/sprites.js');

const CHARS = '@#%&8B$WMoahkbdpqwZOQLCJUYXzcvunxrjft/|()1{}[]?-_+~<>i!lI;:,"^`.';

function show(cv) {
  const map = new Map();
  let n = 0;
  const rows = [];
  for (let y = 0; y < cv.height; y++) {
    let line = '';
    for (let x = 0; x < cv.width; x++) {
      const c = cv.grid[y][x];
      if (!c) { line += '  '; continue; }
      if (!map.has(c)) map.set(c, CHARS[n++ % CHARS.length]);
      line += map.get(c) + map.get(c);
    }
    rows.push(String(y).padStart(3) + '|' + line.replace(/\s+$/, ''));
  }
  console.log(rows.join('\n'));
  console.log('\n图例:');
  for (const [c, ch] of map) console.log('  ' + ch + ch + '  ' + c);
}

const what = process.argv[2] || 'giant';
const k = parseFloat(process.argv[3] || '1');

if (what === 'room') {
  const cv = new FakeCanvas(160, 120);
  const px = new global.Px(cv, 160, 120);
  global.Sprites.drawRoom(px, { t: 3, hour: 12, lampOn: false, bowlFull: true });
  global.Sprites.drawPet(px, 80, 108, { species: 'giant', k: 1, t: 0, face: 'happy', cos: {} });
  show(cv);
} else if (what === 'item') {
  const id = process.argv[3] || 'bamboo';
  const cv = new FakeCanvas(28, 28);
  const px = new global.Px(cv, 28, 28);
  global.Sprites.drawItem(px, id, 14, 14, 1);
  show(cv);
} else {
  const cv = new FakeCanvas(64, 60);
  const px = new global.Px(cv, 64, 60);
  const face = process.argv[4] || 'idle';
  const cos = process.argv[5] ? JSON.parse(process.argv[5]) : {};
  global.Sprites.drawPet(px, 32, 56, { species: what, k: k, t: 0, face: face, cos: cos });
  show(cv);
}
