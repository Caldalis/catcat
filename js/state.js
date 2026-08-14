/* ══════════════════════════════════════════
   state.js —— 游戏状态 / 数值 / 存档
   ══════════════════════════════════════════ */
(function (global) {
  'use strict';

  var SAVE_KEY = 'zhuli_panda_save_v1';
  var MAX_OFFLINE_MIN = 600;      // 离线最多结算 10 小时
  var MAX_LV = 20;

  /* ── 食物 / 道具 ───────────────────────── */
  var ITEMS = {
    bamboo:   { name: '嫩竹笋',   price: 8,  hunger: 18, mood: 3,  energy: 2,  clean: 0,  desc: '脆生生的春笋，最实在的一餐。' },
    apple:    { name: '红苹果',   price: 15, hunger: 24, mood: 9,  energy: 4,  clean: -2, desc: '酸酸甜甜，咬下去汁水四溅。' },
    berry:    { name: '野浆果',   price: 22, hunger: 20, mood: 17, energy: 6,  clean: -3, desc: '林子深处摘来的，紫得发亮。' },
    cake:     { name: '蜂蜜蛋糕', price: 42, hunger: 40, mood: 25, energy: 8,  clean: -9, desc: '香甜松软，吃完记得擦嘴。' },
    medicine: { name: '竹叶药丸', price: 32, hunger: 0,  mood: -6, energy: 5,  clean: 0,  cure: true, desc: '苦得皱眉，但能治好生病的宝宝。' }
  };

  var FAVORITE = {
    giant: { bamboo: 1, cake: 1 },
    red:   { berry: 1, apple: 1 }
  };

  /* ── 装扮 ─────────────────────────────── */
  var COSMETICS = [
    { id: 'hat_leaf', name: '竹叶斗笠', slot: 'head', price: 60,  desc: '下雨天也能出门。' },
    { id: 'scarf',    name: '红围巾',   slot: 'neck', price: 75,  desc: '冬天暖暖的。' },
    { id: 'bow',      name: '粉蝴蝶结', slot: 'head', price: 95,  desc: '别在耳边，甜度 +10。' },
    { id: 'glasses',  name: '酷墨镜',   slot: 'face', price: 110, desc: '有点凶，其实很温柔。' },
    { id: 'flower',   name: '小花环',   slot: 'head', price: 150, desc: '春天从头顶开始。' },
    { id: 'crown',    name: '小金冠',   slot: 'head', price: 320, desc: '竹林之王，当之无愧。' }
  ];

  /* ── 成就（icon 用的是像素图标 id，不是 emoji） ── */
  var ACHIEVEMENTS = [
    { id: 'meet',   icon: 'heart',       name: '初次见面', desc: '开始养育你的小家伙',       check: function (s) { return true; } },
    { id: 'eat10',  icon: 'bamboo',      name: '干饭高手', desc: '累计喂食 10 次',           check: function (s) { return s.life.fed >= 10; } },
    { id: 'eat50',  icon: 'feed',        name: '资深饲养员', desc: '累计喂食 50 次',         check: function (s) { return s.life.fed >= 50; } },
    { id: 'clean10',icon: 'bath',        name: '香喷喷',   desc: '累计洗澡 10 次',           check: function (s) { return s.life.washed >= 10; } },
    { id: 'play10', icon: 'play',        name: '玩心不改', desc: '累计游玩小游戏 10 局',     check: function (s) { return s.life.games >= 10; } },
    { id: 'catch60',icon: 'game_catch',  name: '接笋达人', desc: '接竹笋单局 60 分以上',     check: function (s) { return s.life.bestCatch >= 60; } },
    { id: 'run400', icon: 'game_run',    name: '一路狂奔', desc: '熊猫快跑跑出 400 米',      check: function (s) { return s.life.bestRun >= 400; } },
    { id: 'mem8',   icon: 'game_memory', name: '过目不忘', desc: '记忆竹灯通过第 8 关',      check: function (s) { return s.life.bestMemory >= 8; } },
    { id: 'lv5',    icon: 'star',        name: '长大一点', desc: '成长到 5 级',              check: function (s) { return s.level >= 5; } },
    { id: 'lv10',   icon: 'medal',       name: '亭亭玉立', desc: '成长到 10 级（成年）',      check: function (s) { return s.level >= 10; } },
    { id: 'rich',   icon: 'coin',        name: '小富翁',   desc: '一次性持有 500 竹币',      check: function (s) { return s.life.maxCoins >= 500; } },
    { id: 'dressed',icon: 'dress',       name: '时尚教主', desc: '收集全部 6 件装扮',        check: function (s) { return s.owned.length >= COSMETICS.length; } },
    { id: 'week',   icon: 'day',         name: '朝夕相处', desc: '陪伴满 7 天',              check: function (s) { return s.day >= 7; } },
    { id: 'pet100', icon: 'heart',       name: '摸摸怪',   desc: '累计摸头 100 次',          check: function (s) { return s.life.pets >= 100; } }
  ];

  /* ── 默认存档 ─────────────────────────── */
  function defaults(species, name) {
    var now = Date.now();
    return {
      v: 1,
      species: species || 'giant',
      name: name || '团团',
      born: now,
      lastTick: now,
      lastDaily: 0,
      hunger: 78, mood: 82, energy: 76, clean: 85,
      bond: 0, level: 1, coins: 60,
      sick: false, sleeping: false, sleepStart: 0,
      bag: { bamboo: 3, apple: 1, berry: 0, cake: 0, medicine: 0 },
      owned: [],
      wear: { head: null, face: null, neck: null },
      life: { fed: 0, washed: 0, games: 0, pets: 0, bestCatch: 0, bestRun: 0, bestMemory: 0, maxCoins: 60, coinsEarned: 0 },
      medals: [],
      day: 1,
      sound: true
    };
  }

  var G = {
    ITEMS: ITEMS, COSMETICS: COSMETICS, ACHIEVEMENTS: ACHIEVEMENTS, FAVORITE: FAVORITE,
    MAX_LV: MAX_LV,
    s: null,
    onLog: function () {},
    onFx: function () {}
  };

  /* ── 存取 ─────────────────────────────── */
  G.hasSave = function () {
    try { return !!global.localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
  };
  G.save = function () {
    if (!G.s) return;
    try { global.localStorage.setItem(SAVE_KEY, JSON.stringify(G.s)); } catch (e) {}
  };
  G.load = function () {
    try {
      var raw = global.localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return false;
      var base = defaults(d.species, d.name);
      for (var key in base) if (!(key in d)) d[key] = base[key];
      for (var bk in base.bag) if (typeof d.bag[bk] !== 'number') d.bag[bk] = 0;
      for (var lk in base.life) if (typeof d.life[lk] !== 'number') d.life[lk] = 0;
      if (!d.wear) d.wear = { head: null, face: null, neck: null };
      G.s = d;
      return true;
    } catch (e) { return false; }
  };
  G.reset = function () {
    try { global.localStorage.removeItem(SAVE_KEY); } catch (e) {}
    G.s = null;
  };
  G.create = function (species, name) {
    G.s = defaults(species, name);
    G.save();
  };

  /* ── 工具 ─────────────────────────────── */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  G.clamp = clamp;

  G.bondForLevel = function (lv) { return Math.round(28 * Math.pow(lv, 1.5)); };

  G.levelProgress = function () {
    var s = G.s;
    if (s.level >= MAX_LV) return 1;
    var cur = G.bondForLevel(s.level);
    var next = G.bondForLevel(s.level + 1);
    return clamp((s.bond - cur) / Math.max(1, next - cur), 0, 1);
  };

  G.stage = function () {
    var lv = G.s.level;
    if (lv < 4) return { name: '幼年', k: 0.62 };
    if (lv < 10) return { name: '少年', k: 0.8 };
    return { name: '成年', k: 1 };
  };

  G.addBond = function (n) {
    var s = G.s;
    s.bond += n;
    var ups = 0;
    while (s.level < MAX_LV && s.bond >= G.bondForLevel(s.level + 1)) {
      s.level++;
      ups++;
      var reward = 20 + s.level * 6;
      s.coins += reward;
      s.life.coinsEarned += reward;
      G.onLog(s.name + ' 升到 Lv.' + s.level + ' 了！奖励 ' + reward + ' 竹币', 'gold');
      G.onFx('levelup');
    }
    if (s.coins > s.life.maxCoins) s.life.maxCoins = s.coins;
    return ups;
  };

  G.addCoins = function (n) {
    G.s.coins = Math.max(0, G.s.coins + n);
    if (n > 0) G.s.life.coinsEarned += n;
    if (G.s.coins > G.s.life.maxCoins) G.s.life.maxCoins = G.s.coins;
  };

  /* ── 时间流逝 ─────────────────────────── */
  /* 数值按「真实时间」掉：满值大约能撑 7~14 小时，
     离线期间衰减再放缓，免得睡一觉起来宠物就饿晕了。 */
  var RATE_AWAKE = { hunger: -0.22, mood: -0.17, energy: -0.14, clean: -0.12 };
  var RATE_SLEEP = { hunger: -0.10, mood: 0.10, energy: 2.0, clean: -0.04 };
  var OFFLINE_SOFT = 0.45;   // 超过 30 分钟的离线时间按 45% 折算
  var OFFLINE_FREE = 30;

  /* 返回真实流逝的分钟数（用于展示），内部按折算后的分钟数结算 */
  G.tick = function (nowMs, isOffline) {
    var s = G.s;
    var realMins = (nowMs - s.lastTick) / 60000;
    if (realMins <= 0) { s.lastTick = nowMs; return 0; }
    s.lastTick = nowMs;

    var mins = realMins;
    if (isOffline) {
      if (mins > MAX_OFFLINE_MIN) mins = MAX_OFFLINE_MIN;
      if (mins > OFFLINE_FREE) mins = OFFLINE_FREE + (mins - OFFLINE_FREE) * OFFLINE_SOFT;
    }

    var r = s.sleeping ? RATE_SLEEP : RATE_AWAKE;
    s.hunger = clamp(s.hunger + r.hunger * mins, 0, 100);
    s.energy = clamp(s.energy + r.energy * mins, 0, 100);
    s.clean = clamp(s.clean + r.clean * mins, 0, 100);

    var moodRate = r.mood;
    if (s.hunger < 20) moodRate -= 0.18;
    if (s.clean < 20) moodRate -= 0.12;
    if (s.sick) moodRate -= 0.22;
    s.mood = clamp(s.mood + moodRate * mins, 0, 100);

    // 生病判定
    if (!s.sick) {
      var risk = 0;
      if (s.hunger < 12) risk += 0.02;
      if (s.clean < 10) risk += 0.02;
      if (s.mood < 10) risk += 0.01;
      if (risk > 0 && Math.random() < 1 - Math.pow(1 - risk, mins)) {
        s.sick = true;
        G.onLog(s.name + ' 好像生病了…… 去商店买点药吧', 'bad');
      }
    } else if (s.hunger > 70 && s.clean > 70 && s.energy > 45) {
      if (Math.random() < 1 - Math.pow(0.97, mins)) {
        s.sick = false;
        G.onLog(s.name + ' 自己好起来啦！', 'good');
      }
    }

    // 睡到满自动醒
    if (s.sleeping && s.energy >= 100) G.wake(true);

    // 天数
    var day = Math.floor((nowMs - s.born) / 86400000) + 1;
    if (day > s.day) s.day = day;

    return realMins;
  };

  /* ── 每日签到 ─────────────────────────── */
  G.dailyCheck = function () {
    var s = G.s;
    var today = new Date();
    var key = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
    if (s.lastDaily === key) return null;
    s.lastDaily = key;
    var coins = 30 + Math.floor(Math.random() * 21);
    G.addCoins(coins);
    s.bag.bamboo += 2;
    return { coins: coins, bamboo: 2 };
  };

  /* ── 行为 ─────────────────────────────── */
  G.feed = function (id) {
    var s = G.s, it = ITEMS[id];
    if (!it) return { ok: false, msg: '没有这种食物' };
    if (!s.bag[id]) return { ok: false, msg: '背包里没有' + it.name + '了' };
    if (s.sleeping) return { ok: false, msg: s.name + ' 正在睡觉呢' };
    if (!it.cure && s.hunger > 96) return { ok: false, msg: s.name + ' 已经很饱啦，再吃要撑坏的' };
    if (it.cure && !s.sick) return { ok: false, msg: s.name + ' 现在很健康，用不上药' };

    s.bag[id]--;
    var fav = FAVORITE[s.species][id] ? 1 : 0;
    s.hunger = clamp(s.hunger + (it.hunger || 0), 0, 100);
    s.mood = clamp(s.mood + (it.mood || 0) + fav * 8, 0, 100);
    s.energy = clamp(s.energy + (it.energy || 0), 0, 100);
    s.clean = clamp(s.clean + (it.clean || 0), 0, 100);
    if (it.cure) s.sick = false;
    s.life.fed++;
    G.addBond(4 + fav * 3);

    return { ok: true, fav: !!fav, item: it, cure: !!it.cure };
  };

  G.bathe = function () {
    var s = G.s;
    if (s.sleeping) return { ok: false, msg: s.name + ' 睡着了，别吵它' };
    if (s.clean > 92) return { ok: false, msg: s.name + ' 现在干干净净的' };
    if (s.energy < 8) return { ok: false, msg: '太累了，先让它睡一会儿' };
    s.clean = 100;
    s.energy = clamp(s.energy - 6, 0, 100);
    s.mood = clamp(s.mood + (s.species === 'red' ? -4 : 4), 0, 100);
    s.life.washed++;
    G.addBond(3);
    return { ok: true, dislike: s.species === 'red' };
  };

  G.sleep = function () {
    var s = G.s;
    if (s.sleeping) return { ok: false, msg: '已经在睡了' };
    if (s.energy > 95) return { ok: false, msg: s.name + ' 精神得很，睡不着' };
    s.sleeping = true;
    s.sleepStart = Date.now();
    return { ok: true };
  };

  G.wake = function (auto) {
    var s = G.s;
    if (!s.sleeping) return { ok: false, msg: '它醒着呢' };
    s.sleeping = false;
    var mins = (Date.now() - s.sleepStart) / 60000;
    var bond = clamp(Math.floor(mins / 2), 0, 8);
    if (bond > 0) G.addBond(bond);
    return { ok: true, auto: !!auto, mins: mins };
  };

  G.petHead = function () {
    var s = G.s;
    if (s.sleeping) return { ok: false, msg: 'zzz……' };
    s.mood = clamp(s.mood + 1.4, 0, 100);
    s.life.pets++;
    if (s.life.pets % 5 === 0) G.addBond(1);
    return { ok: true };
  };

  G.canPlay = function () {
    var s = G.s;
    if (s.sleeping) return { ok: false, msg: s.name + ' 正在睡觉' };
    if (s.sick) return { ok: false, msg: s.name + ' 生病了，先吃药吧' };
    if (s.energy < 12) return { ok: false, msg: '精力不够了，睡一觉再来' };
    if (s.hunger < 8) return { ok: false, msg: '饿得没力气玩了……' };
    return { ok: true };
  };

  /* 小游戏结算 */
  G.finishGame = function (kind, score, coins) {
    var s = G.s;
    s.energy = clamp(s.energy - 11, 0, 100);
    s.hunger = clamp(s.hunger - 5, 0, 100);
    s.mood = clamp(s.mood + 14, 0, 100);
    s.clean = clamp(s.clean - 4, 0, 100);
    s.life.games++;
    G.addCoins(coins);
    G.addBond(6);
    if (kind === 'catch' && score > s.life.bestCatch) s.life.bestCatch = score;
    if (kind === 'run' && score > s.life.bestRun) s.life.bestRun = score;
    if (kind === 'memory' && score > s.life.bestMemory) s.life.bestMemory = score;
  };

  /* 商店 */
  G.buyItem = function (id, n) {
    var s = G.s, it = ITEMS[id];
    n = n || 1;
    if (!it) return { ok: false, msg: '没有这件商品' };
    var cost = it.price * n;
    if (s.coins < cost) return { ok: false, msg: '竹币不够啦' };
    s.coins -= cost;
    s.bag[id] = (s.bag[id] || 0) + n;
    return { ok: true, cost: cost, item: it };
  };

  G.buyCosmetic = function (id) {
    var s = G.s;
    var c = null;
    for (var i = 0; i < COSMETICS.length; i++) if (COSMETICS[i].id === id) c = COSMETICS[i];
    if (!c) return { ok: false, msg: '没有这件装扮' };
    if (s.owned.indexOf(id) >= 0) return { ok: false, msg: '已经拥有啦' };
    if (s.coins < c.price) return { ok: false, msg: '竹币不够啦' };
    s.coins -= c.price;
    s.owned.push(id);
    return { ok: true, cos: c };
  };

  G.toggleWear = function (id) {
    var s = G.s;
    var c = null;
    for (var i = 0; i < COSMETICS.length; i++) if (COSMETICS[i].id === id) c = COSMETICS[i];
    if (!c || s.owned.indexOf(id) < 0) return { ok: false, msg: '还没有这件装扮' };
    if (s.wear[c.slot] === id) { s.wear[c.slot] = null; return { ok: true, off: true, cos: c }; }
    s.wear[c.slot] = id;
    return { ok: true, off: false, cos: c };
  };

  /* 成就检查，返回新解锁的列表 */
  G.checkMedals = function () {
    var s = G.s, got = [];
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      var a = ACHIEVEMENTS[i];
      if (s.medals.indexOf(a.id) >= 0) continue;
      var ok = false;
      try { ok = a.check(s); } catch (e) { ok = false; }
      if (ok) { s.medals.push(a.id); got.push(a); }
    }
    return got;
  };

  /* ── 表情 / 台词 ──────────────────────── */
  G.face = function () {
    var s = G.s;
    if (s.sleeping) return 'sleep';
    if (s.sick) return 'sick';
    if (s.energy < 12) return 'dizzy';
    if (s.hunger < 18 || s.mood < 18 || s.clean < 12) return 'sad';
    if (s.mood > 78) return 'happy';
    return 'idle';
  };

  var LINES = {
    sleep:  ['zzz……', '梦里全是竹子……', '嘘，别吵醒我'],
    sick:   ['头好晕……', '呜…… 不舒服', '需要一颗药丸'],
    dizzy:  ['好困…… 眼睛睁不开了', '让我躺一下下'],
    hungry: ['肚子在叫了！', '有吃的吗？', '想啃竹子……'],
    dirty:  ['身上黏黏的…', '想洗个澡'],
    bored:  ['好无聊哦', '陪我玩嘛～', '你都不理我'],
    happy:  ['今天也超开心！', '最喜欢你啦', '嘿嘿嘿～', '要不要一起玩？'],
    idle:   ['在发呆', '摸摸头好不好', '窗外的云好慢', '有点想吃点心了']
  };

  G.line = function () {
    var s = G.s, pool;
    if (s.sleeping) pool = LINES.sleep;
    else if (s.sick) pool = LINES.sick;
    else if (s.energy < 12) pool = LINES.dizzy;
    else if (s.hunger < 25) pool = LINES.hungry;
    else if (s.clean < 25) pool = LINES.dirty;
    else if (s.mood < 30) pool = LINES.bored;
    else if (s.mood > 75) pool = LINES.happy;
    else pool = LINES.idle;
    return pool[Math.floor(Math.random() * pool.length)];
  };

  global.Game = G;
})(window);
