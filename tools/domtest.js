/* 开发用：一个够跑起 main.js 的迷你 DOM，用来无头验证主流程。
   用法：node tools/domtest.js  */
const fs = require('fs');
const path = require('path');

/* ────────── 迷你 DOM ────────── */
const VOID = ['input', 'br', 'img', 'meta', 'link', 'hr'];

class El {
  constructor(tag) {
    this.tagName = (tag || 'div').toUpperCase();
    this.attrs = {};
    this.childNodes = [];
    this.parentNode = null;
    this._text = '';
    this._h = {};
    this.style = {};
    this._classes = new Set();
    this.width = 300; this.height = 150;
    this.value = '';
    this.disabled = false;
    const self = this;
    this.classList = {
      add: (...c) => c.forEach(x => self._classes.add(x)),
      remove: (...c) => c.forEach(x => self._classes.delete(x)),
      contains: (c) => self._classes.has(c),
      toggle: (c, f) => { const on = f === undefined ? !self._classes.has(c) : !!f; on ? self._classes.add(c) : self._classes.delete(c); return on; }
    };
  }
  get children() { return this.childNodes; }
  get firstChild() { return this.childNodes[0] || null; }
  get parentElement() { return this.parentNode; }
  get clientWidth() { return this.attrs.id === 'log' ? VIEW.wrapW : VIEW.wrapW; }
  get clientHeight() { return VIEW.wrapH; }
  get hidden() { return 'hidden' in this.attrs; }
  set hidden(v) { if (v) this.attrs.hidden = ''; else delete this.attrs.hidden; }
  get className() { return [...this._classes].join(' '); }
  set className(v) { this._classes = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get textContent() {
    return this._text + this.childNodes.map(c => c.textContent).join('');
  }
  set textContent(v) { this.childNodes = []; this._text = String(v); }
  set innerHTML(v) {
    this.childNodes = []; this._text = '';
    const frag = parse(String(v));
    frag.childNodes.slice().forEach(c => this.appendChild(c));
  }
  get innerHTML() { return ''; }
  appendChild(c) { c.parentNode = this; this.childNodes.push(c); return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'class') this.className = v; }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(t, fn) { (this._h[t] = this._h[t] || []).push(fn); }
  removeEventListener() {}
  setPointerCapture() {}
  getBoundingClientRect() { return { left: 0, top: 0, width: this.width, height: this.height }; }
  getContext() { return CTX; }
  focus() {}
  matches(sel) { return matchSimple(this, sel); }
  closest(sel) { let n = this; while (n) { if (n.matches && n.matches(sel)) return n; n = n.parentNode; } return null; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) {
    const out = [];
    const parts = sel.trim().split(/\s+(?![^\[]*\])/);
    const walk = (node, depth) => {
      for (const c of node.childNodes) {
        const hit = matchSimple(c, parts[depth]);
        if (hit && depth === parts.length - 1) out.push(c);
        if (hit) walk(c, depth + 1);
        walk(c, depth);
      }
    };
    walk(this, 0);
    return [...new Set(out)];
  }
}

function matchSimple(el, sel) {
  if (!el.tagName || !sel) return false;
  const re = /^([a-zA-Z0-9-]+)?((?:[.#][\w-]+)*)((?:\[[^\]]+\])*)$/;
  const m = re.exec(sel);
  if (!m) return false;
  if (m[1] && el.tagName !== m[1].toUpperCase()) return false;
  const bits = m[2] ? m[2].match(/[.#][\w-]+/g) || [] : [];
  for (const b of bits) {
    if (b[0] === '.' && !el._classes.has(b.slice(1))) return false;
    if (b[0] === '#' && el.attrs.id !== b.slice(1)) return false;
  }
  const attrs = m[3] ? m[3].match(/\[[^\]]+\]/g) || [] : [];
  for (const a of attrs) {
    const am = /\[([\w-]+)(?:="([^"]*)")?\]/.exec(a);
    if (!am) return false;
    if (!(am[1] in el.attrs)) return false;
    if (am[2] !== undefined && el.attrs[am[1]] !== am[2]) return false;
  }
  return true;
}

function parse(html) {
  const root = new El('#frag');
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<\/([a-zA-Z0-9-]+)\s*>|<([a-zA-Z0-9-]+)((?:\s[^>]*?)?)\/?>|([^<]+)/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (m[0].slice(0, 4) === '<!--') continue;
    if (m[1]) { if (stack.length > 1) stack.pop(); continue; }
    if (m[2]) {
      const el = new El(m[2].toLowerCase());
      const ar = /([a-zA-Z0-9-]+)(?:="([^"]*)")?/g;
      let a;
      while ((a = ar.exec(m[3] || '')) !== null) el.setAttribute(a[1], a[2] === undefined ? '' : a[2]);
      stack[stack.length - 1].appendChild(el);
      if (VOID.indexOf(el.tagName.toLowerCase()) < 0 && m[0].slice(-2) !== '/>') stack.push(el);
      continue;
    }
    if (m[4] && m[4].trim()) stack[stack.length - 1]._text += m[4].trim();
  }
  return root;
}

const PHONE = !!process.env.PHONE;
const VIEW = PHONE
  ? { innerW: 390, innerH: 780, wrapW: 358, wrapH: 430 }    // 竖屏手机
  : { innerW: 900, innerH: 800, wrapW: 600, wrapH: 400 };   // 桌面

const CTX = {
  fillStyle: '#000', globalAlpha: 1, imageSmoothingEnabled: false,
  fillRect() {}, clearRect() {}, save() {}, restore() {}
};

/* ────────── 装配全局环境 ────────── */
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const bodyHtml = /<body[^>]*>([\s\S]*?)<\/body>/i.exec(html)[1].replace(/<script[\s\S]*?<\/script>/gi, '');
const body = parse(bodyHtml);
body.tagName = 'BODY';

const document = {
  readyState: 'complete',
  hidden: false,
  body: body,
  documentElement: body,
  getElementById(id) { return body.querySelector('#' + id); },
  querySelector(s) { return body.querySelector(s); },
  querySelectorAll(s) { return body.querySelectorAll(s); },
  createElement(t) { return new El(t); },
  addEventListener(t, fn) { (this._h = this._h || {})[t] = (this._h[t] || []).concat(fn); }
};

const store = {};
// RESUME=1 时预置一份「6 小时前离开」的存档，验证读档 + 离线结算这条路径
if (process.env.RESUME) {
  const now = Date.now();
  store['zhuli_panda_save_v1'] = JSON.stringify({
    v: 1, species: 'giant', name: '滚滚',
    born: now - 3 * 86400000, lastTick: now - 6 * 3600000, lastDaily: 0,
    hunger: 90, mood: 90, energy: 40, clean: 90,
    bond: 200, level: 4, coins: 300,
    sick: false, sleeping: false, sleepStart: 0,
    bag: { bamboo: 5, apple: 2, berry: 0, cake: 1, medicine: 0 },
    owned: ['scarf'], wear: { head: null, face: null, neck: 'scarf' },
    life: { fed: 12, washed: 3, games: 4, pets: 30, bestCatch: 40, bestRun: 200, bestMemory: 5, maxCoins: 300, coinsEarned: 240 },
    medals: ['meet'], day: 3, sound: true
  });
}
let rafQueue = [];
global.window = global;
global.document = document;
global.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; }
};
global.requestAnimationFrame = (fn) => { rafQueue.push(fn); return rafQueue.length; };
global.innerWidth = VIEW.innerW; global.innerHeight = VIEW.innerH;
global.addEventListener = (t, fn) => { (global._h = global._h || {})[t] = (global._h[t] || []).concat(fn); };
global.confirm = () => false;
global.setTimeout = (fn) => { return 0; };          // 不真的延时，避免测试悬挂
global.clearTimeout = () => {};
global.AudioContext = undefined;
global.webkitAudioContext = undefined;

/* ────────── 跑起来 ────────── */
const load = (f) => eval(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
let fails = 0, checks = 0;
const errors = [];
function ok(cond, label, extra) {
  checks++;
  if (!cond) { fails++; console.log('  ✗ ' + label + (extra ? '  → ' + extra : '')); }
  else console.log('  ✓ ' + label + (extra ? '  (' + extra + ')' : ''));
}
function guard(label, fn) {
  try { fn(); ok(true, label); }
  catch (e) { ok(false, label, e.message); errors.push(label + ': ' + e.stack.split('\n').slice(0, 3).join(' | ')); }
}
function fire(el, type, evt) {
  evt = Object.assign({ target: el, preventDefault() {}, stopPropagation() {} }, evt || {});
  let n = el;
  while (n) {
    if (typeof n['on' + type] === 'function') n['on' + type].call(n, evt);
    const hs = n._h && n._h[type];
    if (hs) hs.slice().forEach(h => h.call(n, evt));
    n = n.parentNode;
  }
}
function fireWin(type, evt) {
  const hs = (global._h || {})[type] || [];
  hs.slice().forEach(h => h.call(global, Object.assign({ preventDefault() {} }, evt)));
}
function frames(n) {
  for (let i = 0; i < n; i++) {
    const q = rafQueue; rafQueue = [];
    q.forEach(fn => fn(Date.now()));
  }
}
const $ = (id) => document.getElementById(id);

console.log('\n── 加载脚本 ──');
guard('pixel.js', () => load('js/pixel.js'));
guard('audio.js', () => load('js/audio.js'));
guard('sprites.js', () => load('js/sprites.js'));
guard('state.js', () => load('js/state.js'));
guard('minigames.js', () => load('js/minigames.js'));
guard('main.js（含 boot）', () => load('js/main.js'));

console.log('\n── 开场 ──');
ok($('startScreen') && !$('startScreen').hidden, '开场界面可见');
ok($('app') && $('app').hidden, '主界面初始隐藏');

if (process.env.RESUME) {
  ok(!$('continueBtn').hidden, '有存档时显示「继续」按钮');
  guard('点「继续上次的存档」', () => fire($('continueBtn'), 'click'));
  ok($('startScreen').hidden && !$('app').hidden, '切到主界面');
  ok(global.Game.s.name === '滚滚' && global.Game.s.level === 4, '读到老存档', global.Game.s.name + ' Lv.' + global.Game.s.level);
  guard('跑 60 帧', () => frames(60));
  ok(global.Game.s.hunger < 90 && global.Game.s.hunger > 40, '离线 6 小时结算了饱食度', '90 → ' + global.Game.s.hunger.toFixed(0));
  ok(global.Game.s.energy < 40 && global.Game.s.energy > 5, '离线期间精力也在消耗', '40 → ' + global.Game.s.energy.toFixed(0));
  ok(global.Game.s.coins > 300, '触发了每日签到', '300 → ' + global.Game.s.coins);
  ok($('log').children.length >= 2, '日志写了离线提示', $('log').children.length + ' 条');
  ok(global.Game.s.wear.neck === 'scarf', '装扮读档后还在身上');
  guard('渲染带围巾的宠物', () => frames(30));
  console.log('\n' + (fails === 0 ? '✅ 读档路径通过' : '❌ ' + fails + ' 项失败') + '（共 ' + checks + ' 项）\n');
  process.exit(fails ? 1 : 0);
}

guard('选「小浣熊」', () => fire(document.querySelectorAll('.pick')[1], 'click'));
guard('点「开始养育」', () => { $('nameInput').value = '小火'; fire($('startBtn'), 'click'); });
ok($('startScreen').hidden && !$('app').hidden, '切到主界面');
ok(global.Game.s && global.Game.s.species === 'red' && global.Game.s.name === '小火', '存档带上了选择', global.Game.s && global.Game.s.species + '/' + global.Game.s.name);

console.log('\n── 画布自适应 ──');
const scene = $('scene');
ok(scene.width === 160, '逻辑宽度固定 160', scene.width);
if (PHONE) {
  ok(scene.height > 130, '手机竖屏：场景变高', scene.height + ' 逻辑像素');
  ok(scene.style.width === '320px', '宽度按整数倍铺满', scene.style.width + ' × ' + scene.style.height);
} else {
  ok(scene.height >= 104 && scene.height <= 140, '桌面：场景接近 4:3', scene.height + ' 逻辑像素');
}
ok(parseInt(scene.style.height, 10) === scene.height * (parseInt(scene.style.width, 10) / 160), 'CSS 尺寸是整数倍放大', scene.style.width + ' × ' + scene.style.height);

console.log('\n── 主循环 ──');
guard('跑 120 帧', () => frames(120));
ok($('petName').textContent === '小火', '顶栏显示名字');
ok($('coins').textContent !== '', '竹币有显示', $('coins').textContent);
ok(document.querySelector('.stat[data-key="hunger"] .bar-fill').style.width !== undefined, '状态条有宽度', document.querySelector('.stat[data-key="hunger"] .bar-fill').style.width);
ok($('log').children.length > 0, '日志有内容', $('log').children.length + ' 条');

console.log('\n── 动作按钮 ──');
const act = (name) => document.querySelector('[data-act="' + name + '"]');
guard('喂食 → 打开弹窗', () => fire(act('feed'), 'click'));
ok(!$('modalRoot').hidden, '弹窗打开了');
ok($('modalBody').children.length > 0, '弹窗里有内容', $('modalBody').children.length + ' 个节点');
guard('点第一样食物', () => {
  const c = $('modalBody').querySelector('.card') || $('modalBody').querySelectorAll('button')[0];
  if (c) fire(c, 'click');
});
ok($('modalRoot').hidden, '喂完自动关弹窗');
guard('洗澡', () => fire(act('bath'), 'click'));
guard('睡觉', () => fire(act('sleep'), 'click'));
ok(global.Game.s.sleeping === true, '进入睡眠状态');
guard('起床', () => fire(act('sleep'), 'click'));
ok(global.Game.s.sleeping === false, '醒来');
guard('跑 60 帧', () => frames(60));

console.log('\n── 商店 / 装扮 / 成就 / 更多 ──');
global.Game.s.coins = 2000;
guard('打开商店', () => fire(act('shop'), 'click'));
ok($('modalBody').querySelectorAll('.card').length > 5, '商店有商品', $('modalBody').querySelectorAll('.card').length + ' 件');
guard('买第一件商品', () => fire($('modalBody').querySelectorAll('.card')[0], 'click'));
guard('买一件装扮', () => {
  const cards = $('modalBody').querySelectorAll('.card');
  fire(cards[cards.length - 1], 'click');
});
ok(global.Game.s.owned.length > 0, '装扮进了衣橱', global.Game.s.owned.join(','));
guard('关闭弹窗', () => fire($('modalRoot').querySelector('.modal-x'), 'click'));
guard('打开装扮', () => fire(act('dress'), 'click'));
guard('穿上装扮', () => fire($('modalBody').querySelectorAll('.card')[0], 'click'));
ok(Object.keys(global.Game.s.wear).some(k => global.Game.s.wear[k]), '身上有装扮了', JSON.stringify(global.Game.s.wear));
guard('打开成就', () => fire(act('medal'), 'click'));
guard('打开更多', () => fire(act('more'), 'click'));
guard('关闭', () => fire($('modalRoot').querySelector('.modal-mask'), 'click'));
guard('渲染带装扮的宠物 30 帧', () => frames(30));

console.log('\n── 小游戏 ──');
guard('打开玩耍菜单', () => fire(act('play'), 'click'));
ok($('modalBody').children.length >= 3, '有三个小游戏', $('modalBody').children.length + ' 项');
guard('选第一个小游戏', () => fire($('modalBody').children[0], 'click'));
ok(!$('overlay').hidden, '弹出开始覆盖层');
guard('点开始', () => fire($('ovMain'), 'click'));
ok($('overlay').hidden && !$('gameHud').hidden, '进入游戏，HUD 出现');
guard('玩 400 帧', () => frames(400));
ok($('hudA').textContent.indexOf('分数') === 0, 'HUD 在更新', $('hudA').textContent + ' / ' + $('hudB').textContent);
guard('画布上按一下（移动）', () => fire($('scene'), 'pointerdown', { clientX: 40, clientY: 60, pointerId: 1 }));
guard('再玩 200 帧', () => frames(200));
guard('退出小游戏', () => fire($('quitGameBtn'), 'click'));
ok($('gameHud').hidden, '退出后 HUD 收起');
guard('回家后跑 60 帧', () => frames(60));

console.log('\n── 键盘 / 摸头 ──');
guard('按 F 打开喂食', () => fireWin('keydown', { key: 'f', target: body }));
guard('按 Esc 关闭', () => fireWin('keydown', { key: 'Escape', target: body }));
ok($('modalRoot').hidden, 'Esc 能关弹窗');
const pets0 = global.Game.s.life.pets;
// 第一次点：熊猫走过去；第二次点同一个位置：摸到头
// 点击坐标要跟着场景高度走（地板在画面底部往上一点）
const petY = () => $('scene').height - 22;
guard('点画布唤宠物过来', () => fire($('scene'), 'pointerdown', { clientX: 80, clientY: petY(), pointerId: 2 }));
guard('等它走过来', () => frames(600));
guard('再点一次（摸头）', () => fire($('scene'), 'pointerdown', { clientX: 80, clientY: petY(), pointerId: 3 }));
guard('跑 30 帧', () => frames(30));
ok(global.Game.s.life.pets > pets0, '摸头有反应', pets0 + ' → ' + global.Game.s.life.pets);

console.log('\n── 存档 ──');
guard('主动存档', () => global.Game.save());
ok(store['zhuli_panda_save_v1'], 'localStorage 里有存档');
const reloaded = JSON.parse(store['zhuli_panda_save_v1']);
ok(reloaded.name === '小火' && reloaded.species === 'red', '存档内容正确');

if (errors.length) { console.log('\n堆栈：'); errors.forEach(e => console.log('  ' + e)); }
console.log('\n' + (fails === 0 ? '✅ 全部通过' : '❌ ' + fails + ' 项失败') + '（共 ' + checks + ' 项）\n');
process.exit(fails ? 1 : 0);
