/* 开发用：无头跑一遍游戏逻辑和三个小游戏，检查数值和流程。
   用法：node tools/smoketest.js  */
const fs = require('fs');
const path = require('path');

global.window = global;
global.Sfx = { play() {}, unlock() {}, setEnabled(v) { this.enabled = v; }, enabled: false };

const store = {};
global.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; }
};

const load = (f) => eval(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
load('js/pixel.js');
load('js/sprites.js');
load('js/state.js');
load('js/minigames.js');

const G = global.Game;
let fails = 0, checks = 0;
function ok(cond, label, extra) {
  checks++;
  if (!cond) { fails++; console.log('  ✗ ' + label + (extra !== undefined ? '  → ' + extra : '')); }
  else console.log('  ✓ ' + label + (extra !== undefined ? '  (' + extra + ')' : ''));
}
function finite(o, label) {
  const bad = ['hunger', 'mood', 'energy', 'clean', 'bond', 'coins', 'level']
    .filter(k => !Number.isFinite(o[k]) || o[k] < 0);
  ok(bad.length === 0, label, bad.length ? 'NaN/负数: ' + bad.join(',') : '数值正常');
}

console.log('\n── 存档 / 属性 ──');
G.onLog = () => {};
G.create('giant', '团团');
ok(G.s && G.s.name === '团团' && G.s.coins === 60, '新建存档');

// 一小时衰减
G.s.lastTick = Date.now() - 60 * 60 * 1000;
const h0 = G.s.hunger;
G.tick(Date.now(), false);
ok(G.s.hunger < h0 && G.s.hunger > h0 - 45, '1 小时后饱食度下降', h0.toFixed(0) + ' → ' + G.s.hunger.toFixed(0));
finite(G.s, '衰减后数值');

// 离线上限 + 离线衰减放缓
G.s.lastTick = Date.now() - 30 * 24 * 3600 * 1000;
G.s.hunger = 100; G.s.mood = 100; G.s.energy = 100; G.s.clean = 100;
const mins = G.tick(Date.now(), true);
ok(mins > 40000, 'tick 返回真实离开时长（用于展示）', Math.round(mins) + ' 分钟');
ok(G.s.hunger > 20 && G.s.hunger < 80, '离开一个月回来也不至于饿到 0', '饱食 ' + G.s.hunger.toFixed(0));
ok(G.s.mood > 10, '心情同样有下限保护', '心情 ' + G.s.mood.toFixed(0));
ok(G.s.hunger >= 0 && G.s.mood >= 0, '属性不会变成负数');

// 在线时的衰减速度：一小时掉多少
G.s.hunger = 100; G.s.lastTick = Date.now() - 3 * 3600 * 1000;
G.tick(Date.now(), false);
ok(G.s.hunger > 50 && G.s.hunger < 75, '在线连挂 3 小时会明显变饿但没归零', '饱食 ' + G.s.hunger.toFixed(0));

console.log('\n── 喂食 ──');
G.s.hunger = 40; G.s.bag.bamboo = 1;
let r = G.feed('bamboo');
ok(r.ok && r.fav === true, '喂大熊猫竹笋 = 最爱', '心情 ' + G.s.mood.toFixed(0));
ok(G.s.bag.bamboo === 0, '背包扣除');
r = G.feed('bamboo');
ok(!r.ok, '没库存时拒绝', r.msg);
G.s.bag.medicine = 1; G.s.sick = false;
r = G.feed('medicine');
ok(!r.ok, '没生病不能吃药', r.msg);
G.s.sick = true;
r = G.feed('medicine');
ok(r.ok && G.s.sick === false, '吃药治好生病');

console.log('\n── 洗澡 / 睡觉 ──');
G.s.clean = 10; G.s.energy = 50;
ok(G.bathe().ok && G.s.clean === 100, '洗澡把清洁拉满');
ok(!G.bathe().ok, '已经很干净时拒绝');
G.s.energy = 30;
ok(G.sleep().ok && G.s.sleeping, '进入睡眠');
ok(!G.feed('bamboo').ok, '睡觉时不能喂食');
G.s.lastTick = Date.now() - 40 * 60 * 1000;
G.tick(Date.now(), false);
ok(G.s.energy > 90, '睡 40 分钟恢复精力', G.s.energy.toFixed(0));
if (G.s.sleeping) G.wake();
ok(!G.s.sleeping, '醒来');

console.log('\n── 经济 / 升级 / 装扮 ──');
G.s.coins = 5;
ok(!G.buyItem('cake', 1).ok, '钱不够买不了');
G.s.coins = 1000;
ok(G.buyItem('cake', 2).ok && G.s.bag.cake === 2, '买 2 个蛋糕');
ok(G.buyCosmetic('crown').ok && G.s.owned.indexOf('crown') >= 0, '买小金冠');
ok(!G.buyCosmetic('crown').ok, '不能重复购买');
ok(G.toggleWear('crown').ok && G.s.wear.head === 'crown', '戴上小金冠');
ok(G.toggleWear('crown').off === true && G.s.wear.head === null, '再点一次脱下');

const lv0 = G.s.level;
G.addBond(100000);
ok(G.s.level === G.MAX_LV, '亲密度爆表后停在满级', 'Lv.' + lv0 + ' → Lv.' + G.s.level);
ok(G.stage().name === '成年', '满级 = 成年形态');
finite(G.s, '升级后数值');

console.log('\n── 成就 ──');
G.s.medals = [];
const got = G.checkMedals();
ok(got.length > 0 && got.some(a => a.id === 'meet'), '解锁「初次见面」', got.length + ' 个');
ok(G.checkMedals().length === 0, '不会重复解锁');

console.log('\n── 存档往返 ──');
G.s.name = '滚滚'; G.s.coins = 777;
G.save();
G.s = null;
ok(G.load() && G.s.name === '滚滚' && G.s.coins === 777, '保存后能读回来');
ok(G.hasSave(), 'hasSave 正确');

console.log('\n── 小游戏 ──');
const env = { species: 'giant', wear: {} };
function blankInput() {
  return { left: false, right: false, jump: false, pointerDown: false, pointerX: 80, pointerY: 60, tapX: null, tapY: null, numKey: -1 };
}
const px = new global.Px({ width: 0, height: 0, style: {}, getContext: () => ({ fillRect() {}, save() {}, restore() {}, clearRect() {} }) }, 160, 120);

// 接竹笋：跑满 45 秒
let g = global.MiniGames.create('catch', env);
g.start();
let frames = 0;
const inp = blankInput();
while (!g.over && frames < 5000) {
  inp.pointerDown = true;
  inp.pointerX = g.items.length ? g.items[0].x : 80;   // 追着第一个道具跑
  g.update(1 / 60, inp);
  g.draw(px);
  frames++;
}
ok(g.over, '接竹笋会正常结束', frames + ' 帧');
ok(g.result && Number.isFinite(g.result.score) && g.result.coins >= 1, '接竹笋有结算', '分数 ' + g.result.score + '，' + g.result.coins + ' 竹币');

// 熊猫快跑：完全不跳，必然撞
g = global.MiniGames.create('run', env);
g.start();
frames = 0;
while (!g.over && frames < 6000) { g.update(1 / 60, blankInput()); g.draw(px); frames++; }
ok(g.over, '不跳一定会撞到障碍', frames + ' 帧');
ok(g.result.score >= 0 && g.result.coins >= 1, '快跑有结算', g.result.score + ' 米');

// 熊猫快跑：一直跳，看看能不能活久点
g = global.MiniGames.create('run', env);
g.start();
frames = 0;
while (!g.over && frames < 20000) {
  const i2 = blankInput();
  // 障碍跑到「起跳距离」时就跳
  const near = g.obs.find(o => o.x > 34 && o.x < 40 + g.speed * 0.22);
  if (near && g.onGround) i2.jump = true;
  g.update(1 / 60, i2);
  frames++;
}
ok(frames > 300, '会跳能活得更久', Math.floor(g.dist / 4) + ' 米 / ' + frames + ' 帧');

// 记忆竹灯：一路按对，直到通关
g = global.MiniGames.create('memory', env);
g.start();
frames = 0;
while (!g.over && frames < 60000) {
  const i3 = blankInput();
  if (g.phase === 'input') i3.numKey = g.seq[g.idx];
  g.update(1 / 60, i3);
  g.draw(px);
  frames++;
}
ok(g.over && g.result.score >= 14, '全按对能通到最后一关', '第 ' + g.result.score + ' 关');

// 记忆竹灯：按错立刻结束
g = global.MiniGames.create('memory', env);
g.start();
frames = 0;
while (!g.over && frames < 3000) {
  const i4 = blankInput();
  if (g.phase === 'input') i4.numKey = (g.seq[g.idx] + 1) % 4;
  g.update(1 / 60, i4);
  frames++;
}
ok(g.over && g.result.score === 0, '按错马上结束');

console.log('\n── 结算入口 ──');
G.s.energy = 80; G.s.mood = 20;
const c0 = G.s.coins;
G.finishGame('catch', 99, 33);
ok(G.s.coins === c0 + 33 && G.s.life.bestCatch === 99, '结算加币 + 记录纪录');
ok(G.s.mood > 20 && G.s.energy < 80, '玩耍涨心情、耗精力');
finite(G.s, '结算后数值');

console.log('\n' + (fails === 0 ? '✅ 全部通过' : '❌ ' + fails + ' 项失败') + '（共 ' + checks + ' 项）\n');
process.exit(fails ? 1 : 0);
