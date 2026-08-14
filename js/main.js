/* ══════════════════════════════════════════
   main.js —— 主循环 / 界面 / 交互
   ══════════════════════════════════════════ */
(function (global) {
  'use strict';

  var W = 160;                    // 逻辑宽度固定
  var MIN_H = 104, MAX_H = 184;   // 逻辑高度跟着屏幕走：横屏矮一点，手机竖屏高一点
  var FLOOR_Y = 108;              // 宠物站立基准线，fit() 里按场景高度重算

  var px, canvas, screenEl, app, startScreen;
  var mode = 'home';          // home | game
  var mg = null, mgPlaying = false, mgSettled = false;
  var lastReal = Date.now(), statAccum = 0, saveAccum = 0;
  var particles = [];
  var pickedSpecies = 'giant';

  var pet = {
    x: 80, target: 80, walking: false, facing: 1,
    blinkT: 2 + Math.random() * 3, blinking: 0,
    actFace: null, actT: 0, wanderT: 3, hopT: 0, hop: 0
  };

  var input = {
    left: false, right: false, jump: false,
    pointerDown: false, pointerX: 80, pointerY: 60,
    tapX: null, tapY: null, numKey: -1
  };

  var el = function (id) { return document.getElementById(id); };

  /* ══════════ 启动 ══════════ */
  function boot() {
    app = el('app');
    startScreen = el('startScreen');
    canvas = el('scene');
    screenEl = el('screen');
    px = new global.Px(canvas, W, 120);

    // 选宠预览
    var picks = document.querySelectorAll('.pick');
    for (var i = 0; i < picks.length; i++) {
      (function (btn) {
        var sp = btn.getAttribute('data-species');
        var cv = btn.querySelector('.pick-canvas');
        var p2 = new global.Px(cv, 36, 36, { alpha: true });
        p2.clear();
        global.Sprites.drawPetHead(p2, 18, 21, sp, 0.6);
        cv.style.width = '72px'; cv.style.height = '72px';
        btn.addEventListener('click', function () {
          pickedSpecies = sp;
          for (var j = 0; j < picks.length; j++) picks[j].classList.remove('on');
          btn.classList.add('on');
          global.Sfx.unlock(); global.Sfx.play('click');
        });
      })(picks[i]);
    }
    picks[0].classList.add('on');

    // 把手绘像素图标挂到按钮上
    var mounts = document.querySelectorAll('[data-icon]');
    for (var n = 0; n < mounts.length; n++) setIcon(mounts[n], mounts[n].getAttribute('data-icon'));

    if (global.Game.hasSave()) {
      var cb = el('continueBtn');
      cb.hidden = false;
      cb.addEventListener('click', function () {
        global.Sfx.unlock();
        if (global.Game.load()) enterGame(true);
      });
    }

    el('startBtn').addEventListener('click', function () {
      global.Sfx.unlock();
      var name = (el('nameInput').value || '').trim() || (pickedSpecies === 'red' ? '小火' : '团团');
      global.Game.create(pickedSpecies, name);
      enterGame(false);
    });
    el('nameInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') el('startBtn').click();
    });

    bindUI();
    requestAnimationFrame(loop);
  }

  function enterGame(returning) {
    startScreen.hidden = true;
    app.hidden = false;
    var s = global.Game.s;
    global.Sfx.setEnabled(s.sound !== false);
    updateSoundBtn();

    var before = { hunger: s.hunger, mood: s.mood, energy: s.energy, clean: s.clean };
    var mins = global.Game.tick(Date.now(), true);

    fit();
    refreshUI();

    if (returning) {
      log('欢迎回来！', 'good');
      if (mins > 12) {
        var h = Math.floor(mins / 60), m = Math.round(mins % 60);
        log('你离开了 ' + (h > 0 ? h + ' 小时 ' : '') + m + ' 分钟，' +
            (s.sleeping ? s.name + ' 一直在睡觉' : s.name + ' 有点想你了'));
        if (before.hunger - s.hunger > 25) log('肚子饿扁了……', 'bad');
      }
    } else {
      log(s.name + ' 住进了你的小屋，好好照顾它吧！', 'good');
      say('你好呀～');
    }

    var d = global.Game.dailyCheck();
    if (d) {
      log('每日签到：+' + d.coins + ' 竹币，+' + d.bamboo + ' 个嫩竹笋', 'gold');
      toast('签到成功 +' + d.coins + ' 竹币');
      global.Sfx.play('coin');
    }
    checkMedals();
    save();
  }

  /* ══════════ 画布尺寸 ══════════ */
  /* 宽度铺满可用空间，高度吃掉剩下的竖向空间：
     手机竖屏 → 高房间；横屏 / 桌面 → 矮一点。全部保持整数倍放大。 */
  function fit() {
    var wrap = screenEl.parentElement;
    var availW = Math.max(80, (wrap.clientWidth || 320) - 6);
    var availH = Math.max(80, (wrap.clientHeight || 260) - 6);

    var scale = Math.min(Math.floor(availW / W), Math.floor(availH / MIN_H));
    if (!isFinite(scale) || scale < 1) scale = 1;
    if (scale > 5) scale = 5;

    var h = Math.floor(availH / scale);
    // 宽屏（桌面 / 横屏）保持接近 4:3，手机竖屏才让房间长高
    var maxH = (global.innerWidth >= 621) ? 140 : MAX_H;
    if (h < MIN_H) h = MIN_H;
    if (h > maxH) h = maxH;

    px.setSize(W, h);
    px.scale = scale;
    canvas.style.width = W * scale + 'px';
    canvas.style.height = h * scale + 'px';

    FLOOR_Y = global.Sprites.roomLayout(h).footY;
    if (pet.x < 46) pet.x = 46;
    if (pet.x > W - 44) pet.x = W - 44;
    if (mg && mg.resize) mg.resize(h);
  }
  global.addEventListener('resize', function () { if (!app.hidden) fit(); });
  global.addEventListener('orientationchange', function () {
    setTimeout(function () { if (!app.hidden) fit(); }, 250);
  });

  /* ══════════ 主循环 ══════════ */
  function loop() {
    requestAnimationFrame(loop);
    if (app.hidden) return;

    var now = Date.now();
    var dtReal = (now - lastReal) / 1000;
    lastReal = now;
    var dt = Math.min(0.05, Math.max(0, dtReal));

    if (mode === 'game' && mg) {
      if (mgPlaying) {
        mg.update(dt, input);
        if (mg.over && !mgSettled) settleGame();
      }
      mg.draw(px);          // 没在玩的时候也保持画面，别闪回房间
      syncHud();
    } else {
      updateHome(dt, dtReal, now);
      drawHome(dt);
    }

    statAccum += dtReal;
    if (statAccum >= 1) {
      statAccum = 0;
      if (mode === 'home') {
        global.Game.tick(now, dtReal > 5);
        refreshUI();
        checkMedals();
      }
    }
    saveAccum += dtReal;
    if (saveAccum >= 10) { saveAccum = 0; save(); }
  }

  /* ══════════ 家里：更新 ══════════ */
  var tGlobal = 0;
  function updateHome(dt, dtReal, now) {
    var s = global.Game.s;
    tGlobal += dt;

    // 眨眼
    pet.blinkT -= dt;
    if (pet.blinkT <= 0) { pet.blinking = 0.13; pet.blinkT = 2.4 + Math.random() * 4; }
    if (pet.blinking > 0) pet.blinking -= dt;

    // 临时表情
    if (pet.actT > 0) { pet.actT -= dt; if (pet.actT <= 0) pet.actFace = null; }

    // 散步
    if (s.sleeping) {
      pet.walking = false;
      if (Math.random() < dt * 0.8) spawn('zzz', pet.x + 12, FLOOR_Y - 42, { vy: -8, vx: 4, life: 2.2 });
    } else {
      pet.wanderT -= dt;
      if (pet.wanderT <= 0) {
        pet.wanderT = 3 + Math.random() * 5;
        if (Math.random() < 0.62 && s.energy > 20) {
          pet.target = 46 + Math.random() * 70;
        } else {
          pet.target = pet.x;
        }
      }
      var d = pet.target - pet.x;
      if (Math.abs(d) > 1.2) {
        var sp = 11 * (s.mood > 60 ? 1.25 : 1);
        pet.x += Math.sign(d) * Math.min(Math.abs(d), sp * dt);
        pet.facing = Math.sign(d);
        pet.walking = true;
        if (Math.random() < dt * 3) spawn('dust', pet.x - pet.facing * 8, FLOOR_Y - 1, { vy: -4, life: 0.5 });
      } else {
        pet.walking = false;
      }
      // 开心时蹦一下
      if (s.mood > 82) {
        pet.hopT -= dt;
        if (pet.hopT <= 0) { pet.hopT = 2.5 + Math.random() * 3; pet.hop = 0.42; }
      }
      if (pet.hop > 0) pet.hop -= dt;
    }

    // 自动说话
    bubbleT -= dt;
    if (bubbleT <= 0 && !bubbleShown) {
      bubbleT = 9 + Math.random() * 8;
      if (Math.random() < 0.55) say(global.Game.line());
    }
    if (bubbleShown > 0) {
      bubbleShown -= dt;
      if (bubbleShown <= 0) { el('bubble').hidden = true; bubbleShown = 0; }
    }

    // 粒子
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.g || 0) * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  /* ══════════ 家里：绘制 ══════════ */
  function drawHome(dt) {
    var s = global.Game.s;
    var hour = new Date().getHours();
    var night = (hour >= 19 || hour < 6);
    var lampOn = night || s.sleeping;

    global.Sprites.drawRoom(px, {
      t: tGlobal, hour: hour, lampOn: lampOn,
      bowlFull: (s.bag.bamboo || 0) > 0
    });

    var stage = global.Game.stage();
    var face = pet.actFace || global.Game.face();
    if (!pet.actFace && pet.blinking > 0 && face !== 'sleep' && face !== 'happy') face = 'blink';

    var bob = Math.round(Math.sin(tGlobal * 1.8) * 1);
    if (s.sleeping) bob = Math.round(Math.sin(tGlobal * 0.9) * 1);
    if (pet.hop > 0) bob -= Math.round(Math.sin((0.42 - pet.hop) / 0.42 * Math.PI) * 6);
    if (pet.walking) bob -= Math.abs(Math.round(Math.sin(tGlobal * 9)));

    global.Sprites.drawPet(px, Math.round(pet.x), FLOOR_Y, {
      species: s.species, k: stage.k, t: tGlobal, face: face,
      cos: s.wear, walk: pet.walking ? 1 : 0, bob: bob,
      dirty: s.clean < 32, sick: s.sick, flip: pet.facing < 0
    });

    var alpha = night ? 0.36 : 0;
    if (s.sleeping) alpha = Math.max(alpha, 0.5);
    global.Sprites.drawNight(px, alpha, lampOn);

    for (var i = 0; i < particles.length; i++) global.Sprites.drawParticle(px, particles[i]);

    // 状态告急提示
    if (!s.sleeping) {
      var warn = null;
      if (s.sick) warn = '#e2604f';
      else if (s.hunger < 18 || s.mood < 18 || s.clean < 15 || s.energy < 12) warn = '#ffc94a';
      if (warn && Math.floor(tGlobal * 2) % 2 === 0) {
        var hx = Math.round(pet.x) + 18, hy = FLOOR_Y - 52;
        px.rect(hx, hy, 2, 6, warn);
        px.rect(hx, hy + 8, 2, 2, warn);
      }
    }
  }

  /* ══════════ 粒子 ══════════ */
  function spawn(type, x, y, o) {
    o = o || {};
    particles.push({
      type: type, x: x, y: y,
      vx: o.vx !== undefined ? o.vx : (Math.random() * 20 - 10),
      vy: o.vy !== undefined ? o.vy : -18,
      g: o.g || 0,
      life: o.life || 1.1,
      color: o.color
    });
    if (particles.length > 90) particles.shift();
  }
  function burst(type, x, y, n, o) {
    for (var i = 0; i < n; i++) {
      spawn(type, x + (Math.random() * 18 - 9), y + (Math.random() * 12 - 6), o);
    }
  }

  /* ══════════ 界面刷新 ══════════ */
  /* 往一个挂载点里放一张图标画布（重复调用会替换） */
  function setIcon(mount, id, size) {
    if (!mount) return;
    if (mount.getAttribute('data-drawn') === id) return;
    mount.innerHTML = '';
    mount.appendChild(global.Sprites.makeIcon(id, size || 30, global.Game.s && global.Game.s.species));
    mount.setAttribute('data-drawn', id);
  }

  function refreshUI() {
    var s = global.Game.s;
    if (!s) return;
    el('petName').textContent = s.name;
    el('petStage').textContent = global.Game.stage().name;
    el('petLv').textContent = 'Lv.' + s.level;
    el('coins').textContent = Math.floor(s.coins);

    setBar('hunger', s.hunger);
    setBar('mood', s.mood);
    setBar('energy', s.energy);
    setBar('clean', s.clean);

    var pgt = global.Game.levelProgress() * 100;
    var bondEl = document.querySelector('.stat-bond');
    bondEl.querySelector('.bar-fill').style.width = pgt + '%';
    bondEl.querySelector('.stat-val').textContent = s.level >= global.Game.MAX_LV ? 'MAX' : Math.floor(pgt) + '%';

    el('dayInfo').textContent = '第 ' + s.day + ' 天';
    var now = new Date();
    el('clockInfo').textContent = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);

    // 睡觉按钮：文案和图标跟着状态换
    var sleepBtn = document.querySelector('[data-act="sleep"]');
    sleepBtn.querySelector('span').textContent = s.sleeping ? '起床' : '睡觉';
    setIcon(sleepBtn.querySelector('.ico'), s.sleeping ? 'wake' : 'sleep');

    hot('feed', s.hunger < 30 || s.sick);
    hot('bath', s.clean < 28);
    hot('play', s.mood < 30 && s.energy > 15);
    hot('sleep', !s.sleeping && s.energy < 22);
  }

  function hot(act, on) {
    var b = document.querySelector('[data-act="' + act + '"]');
    if (b) b.classList.toggle('hot', !!on);
  }

  function setBar(key, val) {
    var box = document.querySelector('.stat[data-key="' + key + '"]');
    if (!box) return;
    var v = Math.max(0, Math.min(100, val));
    box.querySelector('.bar-fill').style.width = v + '%';
    box.querySelector('.stat-val').textContent = Math.round(v);
    box.classList.toggle('warn', v < 50 && v >= 25);
    box.classList.toggle('bad', v < 25);
  }

  /* ══════════ 日志 / 气泡 / toast ══════════ */
  function log(text, cls) {
    var box = el('log');
    var p = document.createElement('p');
    if (cls) p.className = cls;
    p.textContent = text;
    box.appendChild(p);
    while (box.children.length > 40) box.removeChild(box.firstChild);
    box.scrollTop = box.scrollHeight;
  }

  var bubbleT = 6, bubbleShown = 0;
  function say(text, dur) {
    var b = el('bubble');
    b.textContent = text;
    b.hidden = false;
    bubbleShown = dur || 3.6;
    bubbleT = 9 + Math.random() * 8;
  }

  var toastTimer = null;
  function toast(text) {
    var t = el('toast');
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 1800);
  }

  function checkMedals() {
    var got = global.Game.checkMedals();
    for (var i = 0; i < got.length; i++) {
      log('解锁成就「' + got[i].name + '」', 'gold');
      toast('解锁成就：' + got[i].name);
      global.Sfx.play('levelup');
      burst('confetti', pet.x, FLOOR_Y - 40, 10, { vy: -30, g: 60, life: 1.4, color: '#ffd166' });
    }
    if (got.length) save();
  }

  function save() { global.Game.save(); }

  /* ══════════ 动作 ══════════ */
  function actFace(f, dur) { pet.actFace = f; pet.actT = dur || 2; }

  function doFeed(id) {
    var r = global.Game.feed(id);
    if (!r.ok) { toast(r.msg); global.Sfx.play('error'); return; }
    var s = global.Game.s;
    closeModal();
    actFace('eat', 2.4);
    global.Sfx.play('eat');
    setTimeout(function () { global.Sfx.play('yum'); }, 500);
    burst('crumb', pet.x, FLOOR_Y - 30, 6, { vy: 10, g: 90, life: 0.9 });
    if (r.cure) {
      log('吃下了' + r.item.name + '，' + s.name + ' 好多了', 'good');
      say('苦…… 但是好多了');
      burst('star', pet.x, FLOOR_Y - 44, 5, { vy: -20, life: 1.2 });
    } else if (r.fav) {
      log(s.name + ' 最爱吃' + r.item.name + '了！', 'good');
      say('最喜欢这个了！');
      burst('heart', pet.x, FLOOR_Y - 44, 4, { vy: -22, life: 1.3 });
    } else {
      log('喂了' + r.item.name + '，' + s.name + ' 吃得津津有味');
      say('好吃～');
    }
    refreshUI(); checkMedals(); save();
  }

  function doBath() {
    var r = global.Game.bathe();
    if (!r.ok) { toast(r.msg); global.Sfx.play('error'); return; }
    actFace(r.dislike ? 'sad' : 'happy', 2.6);
    global.Sfx.play('wash');
    burst('bubble', pet.x, FLOOR_Y - 30, 12, { vy: -26, life: 1.6 });
    log(r.dislike ? '洗白白！不过它好像不太喜欢水……' : '洗白白！香喷喷的', 'good');
    say(r.dislike ? '不要水啦——' : '好舒服～');
    refreshUI(); checkMedals(); save();
  }

  function doSleep() {
    var s = global.Game.s;
    if (s.sleeping) {
      var w = global.Game.wake();
      global.Sfx.play('wake');
      log(s.name + ' 醒啦，精神多了');
      say('早安！');
      actFace('happy', 2);
    } else {
      var r = global.Game.sleep();
      if (!r.ok) { toast(r.msg); global.Sfx.play('error'); return; }
      global.Sfx.play('sleep');
      log(s.name + ' 睡着了…… 睡觉能快速恢复精力');
      say('晚安……');
    }
    refreshUI(); save();
  }

  function doPet(cx, cy) {
    var r = global.Game.petHead();
    if (!r.ok) { say('zzz……'); return; }
    global.Sfx.play('pet');
    actFace('love', 1.4);
    burst('heart', cx, cy - 6, 2, { vy: -24, life: 1.1 });
    if (Math.random() < 0.3) say(['嘿嘿～', '再摸摸', '好舒服', '喜欢你！'][Math.floor(Math.random() * 4)], 2);
    refreshUI();
  }

  /* ══════════ 弹窗 ══════════ */
  function openModal(title, build) {
    el('modalTitle').textContent = title;
    var body = el('modalBody');
    body.innerHTML = '';
    build(body);
    el('modalRoot').hidden = false;
    global.Sfx.play('open');
  }
  function closeModal() {
    if (el('modalRoot').hidden) return;
    el('modalRoot').hidden = true;
    global.Sfx.play('close');
  }
  function isModalOpen() { return !el('modalRoot').hidden; }

  function card(iconId, name, sub, price, onClick, opts) {
    opts = opts || {};
    var b = document.createElement('button');
    b.className = 'card' + (opts.cls ? ' ' + opts.cls : '');
    b.type = 'button';
    if (opts.disabled) b.disabled = true;
    var icon = global.Sprites.makeIcon(iconId, 36, global.Game.s.species);
    b.appendChild(icon);
    var t = document.createElement('div');
    t.className = 'card-txt';
    var n = document.createElement('b'); n.className = 'card-name'; n.textContent = name;
    var sb = document.createElement('small'); sb.className = 'card-sub'; sb.innerHTML = sub;
    t.appendChild(n); t.appendChild(sb);
    if (price !== null && price !== undefined) {
      var pr = document.createElement('span');
      pr.className = 'card-price';
      pr.innerHTML = '<i class="i-coin"></i>' + price;
      t.appendChild(pr);
    }
    b.appendChild(t);
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }

  function sec(parent, text) {
    var d = document.createElement('div');
    d.className = 'sec-title';
    d.textContent = text;
    parent.appendChild(d);
    return d;
  }

  /* 喂食 */
  function openFeed() {
    var s = global.Game.s;
    openModal('喂食', function (body) {
      var g = document.createElement('div');
      g.className = 'grid';
      var any = false;
      var order = ['bamboo', 'apple', 'berry', 'cake', 'medicine'];
      for (var i = 0; i < order.length; i++) {
        var id = order[i];
        var n = s.bag[id] || 0;
        if (n <= 0) continue;
        any = true;
        var it = global.Game.ITEMS[id];
        var fav = global.Game.FAVORITE[s.species][id] ? '（最爱）' : '';
        (function (id2) {
          g.appendChild(card(id2, it.name + fav,
            (it.cure ? '治疗生病' : '饱食 +' + it.hunger + '　心情 +' + it.mood) + '<br>拥有 ' + n + ' 个',
            null, function () { doFeed(id2); }));
        })(id);
      }
      if (!any) {
        var e = document.createElement('div');
        e.className = 'empty';
        e.textContent = '背包空空的…… 去商店买点吃的吧！';
        body.appendChild(e);
      } else body.appendChild(g);
    });
  }

  /* 玩耍 */
  function openPlay() {
    var ck = global.Game.canPlay();
    if (!ck.ok) { toast(ck.msg); global.Sfx.play('error'); return; }
    openModal('玩什么呢', function (body) {
      var s = global.Game.s;
      var list = global.MiniGames.list;
      var best = { catch: s.life.bestCatch, run: s.life.bestRun, memory: s.life.bestMemory };
      var unit = { catch: ' 分', run: ' 米', memory: ' 关' };
      for (var i = 0; i < list.length; i++) {
        (function (item) {
          var row = document.createElement('button');
          row.className = 'card';
          row.type = 'button';
          row.style.marginBottom = '9px';
          row.style.width = '100%';
          row.appendChild(global.Sprites.makeIcon(item.icon, 36));
          var txt = document.createElement('span');
          txt.className = 'card-txt';
          txt.innerHTML = '<b class="card-name">' + item.name + '</b>' +
            '<small class="card-sub">' + item.desc + '<br>最好成绩：' + (best[item.kind] || 0) + unit[item.kind] + '</small>';
          row.appendChild(txt);
          row.addEventListener('click', function () { closeModal(); openGame(item.kind); });
          body.appendChild(row);
        })(list[i]);
      }
      var tip = document.createElement('div');
      tip.className = 'empty';
      tip.textContent = '玩耍会消耗一点精力和饱食度，但心情会大涨～';
      body.appendChild(tip);
    });
  }

  /* 商店 */
  function openShop() {
    openModal('竹林商店', function (body) { buildShop(body); });
  }
  function buildShop(body) {
    var s = global.Game.s;
    body.innerHTML = '';
    sec(body, '食物 · 药品');
    var g1 = document.createElement('div');
    g1.className = 'grid';
    var order = ['bamboo', 'apple', 'berry', 'cake', 'medicine'];
    for (var i = 0; i < order.length; i++) {
      (function (id) {
        var it = global.Game.ITEMS[id];
        var fav = global.Game.FAVORITE[s.species][id] ? '（最爱）' : '';
        g1.appendChild(card(id, it.name + fav, it.desc + '<br>拥有 ' + (s.bag[id] || 0),
          it.price, function () {
            var r = global.Game.buyItem(id, 1);
            if (!r.ok) { toast(r.msg); global.Sfx.play('error'); return; }
            global.Sfx.play('buy');
            toast('买到了 ' + r.item.name);
            refreshUI(); save(); buildShop(body);
          }, { disabled: s.coins < it.price }));
      })(order[i]);
    }
    body.appendChild(g1);

    sec(body, '装扮');
    var g2 = document.createElement('div');
    g2.className = 'grid';
    var cos = global.Game.COSMETICS;
    for (var j = 0; j < cos.length; j++) {
      (function (c) {
        var owned = s.owned.indexOf(c.id) >= 0;
        g2.appendChild(card(c.id, c.name, c.desc + (owned ? '<br>已拥有 · 点这里去穿上' : ''),
          owned ? null : c.price,
          function () {
            if (owned) { closeModal(); openDress(); return; }
            var r = global.Game.buyCosmetic(c.id);
            if (!r.ok) { toast(r.msg); global.Sfx.play('error'); return; }
            global.Sfx.play('buy');
            log('买下了「' + c.name + '」', 'gold');
            toast('买到了 ' + c.name);
            refreshUI(); checkMedals(); save(); buildShop(body);
          }, { disabled: !owned && s.coins < c.price, cls: owned ? 'owned' : '' }));
      })(cos[j]);
    }
    body.appendChild(g2);
  }

  /* 装扮 */
  function openDress() {
    openModal('装扮衣橱', function (body) { buildDress(body); });
  }
  function buildDress(body) {
    var s = global.Game.s;
    body.innerHTML = '';
    if (!s.owned.length) {
      var e = document.createElement('div');
      e.className = 'empty';
      e.textContent = '还没有任何装扮，去商店逛逛吧～';
      body.appendChild(e);
      return;
    }
    var g = document.createElement('div');
    g.className = 'grid';
    var cos = global.Game.COSMETICS;
    for (var i = 0; i < cos.length; i++) {
      (function (c) {
        if (s.owned.indexOf(c.id) < 0) return;
        var on = s.wear[c.slot] === c.id;
        var slotName = { head: '头部', face: '脸部', neck: '脖子' }[c.slot];
        g.appendChild(card(c.id, c.name, slotName + '　' + (on ? '穿戴中' : '点击穿上'), null,
          function () {
            var r = global.Game.toggleWear(c.id);
            if (!r.ok) { toast(r.msg); return; }
            global.Sfx.play('click');
            burst('star', pet.x, FLOOR_Y - 40, 4, { vy: -20, life: 1 });
            refreshUI(); save(); buildDress(body);
          }, { cls: on ? 'equipped' : 'owned' }));
      })(cos[i]);
    }
    body.appendChild(g);

    var off = document.createElement('button');
    off.className = 'btn';
    off.type = 'button';
    off.style.marginTop = '12px';
    off.textContent = '全部脱下';
    off.addEventListener('click', function () {
      s.wear = { head: null, face: null, neck: null };
      global.Sfx.play('click'); save(); buildDress(body);
    });
    body.appendChild(off);
  }

  /* 成就 */
  function openMedals() {
    openModal('成就', function (body) {
      var s = global.Game.s;
      var all = global.Game.ACHIEVEMENTS;
      var head = document.createElement('div');
      head.className = 'sec-title';
      head.textContent = '已解锁 ' + s.medals.length + ' / ' + all.length;
      body.appendChild(head);
      for (var i = 0; i < all.length; i++) {
        var a = all[i];
        var got = s.medals.indexOf(a.id) >= 0;
        var d = document.createElement('div');
        d.className = 'medal' + (got ? '' : ' lock');
        d.appendChild(global.Sprites.makeIcon(a.icon, 30));
        var txt = document.createElement('div');
        txt.innerHTML = '<b>' + a.name + '</b><small>' + (got ? a.desc : '未解锁 · ' + a.desc) + '</small>';
        d.appendChild(txt);
        body.appendChild(d);
      }
    });
  }

  /* 更多 */
  function openMore() {
    openModal('更多', function (body) {
      var s = global.Game.s;
      var rows = document.createElement('div');
      rows.className = 'rows';

      // 改名
      var r1 = document.createElement('div');
      r1.className = 'row';
      r1.innerHTML = '<div>改个名字<small>当前：' + s.name + '</small></div>';
      var inp = document.createElement('input');
      inp.type = 'text'; inp.maxLength = 8; inp.value = s.name;
      inp.style.cssText = 'width:88px;padding:5px;border:2px solid #3b2a1e;text-align:center;background:#fff';
      var b1 = document.createElement('button');
      b1.className = 'btn'; b1.type = 'button'; b1.textContent = '保存';
      b1.addEventListener('click', function () {
        var v = (inp.value || '').trim();
        if (!v) { toast('名字不能为空'); return; }
        s.name = v.slice(0, 8);
        global.Sfx.play('click');
        refreshUI(); save(); toast('改好啦');
        r1.firstChild.querySelector('small').textContent = '当前：' + s.name;
      });
      var wrap1 = document.createElement('div');
      wrap1.style.cssText = 'display:flex;gap:6px;align-items:center';
      wrap1.appendChild(inp); wrap1.appendChild(b1);
      r1.appendChild(wrap1);
      rows.appendChild(r1);

      // 数据
      var r2 = document.createElement('div');
      r2.className = 'row';
      r2.style.display = 'block';
      var kv = document.createElement('div');
      kv.className = 'kv';
      var data = [
        ['陪伴天数', s.day + ' 天'],
        ['亲密度', s.bond + ' 点'],
        ['喂食次数', s.life.fed],
        ['洗澡次数', s.life.washed],
        ['摸头次数', s.life.pets],
        ['游戏局数', s.life.games],
        ['累计赚取', s.life.coinsEarned + ' 竹币'],
        ['接竹笋纪录', s.life.bestCatch + ' 分'],
        ['快跑纪录', s.life.bestRun + ' 米'],
        ['竹灯纪录', '第 ' + s.life.bestMemory + ' 关']
      ];
      var html = '';
      for (var i = 0; i < data.length; i++) html += '<span>' + data[i][0] + '</span><span>' + data[i][1] + '</span>';
      kv.innerHTML = html;
      r2.appendChild(kv);
      rows.appendChild(r2);

      // 音效
      var r3 = document.createElement('div');
      r3.className = 'row';
      r3.innerHTML = '<div>音效<small>8-bit 合成音</small></div>';
      var b3 = document.createElement('button');
      b3.className = 'btn'; b3.type = 'button';
      b3.textContent = global.Sfx.enabled ? '开' : '关';
      b3.addEventListener('click', function () {
        toggleSound();
        b3.textContent = global.Sfx.enabled ? '开' : '关';
      });
      r3.appendChild(b3);
      rows.appendChild(r3);

      // 重新开始
      var r4 = document.createElement('div');
      r4.className = 'row';
      r4.innerHTML = '<div>重新开始<small>清空存档，换一只宠物</small></div>';
      var b4 = document.createElement('button');
      b4.className = 'btn'; b4.type = 'button'; b4.textContent = '重置';
      b4.style.background = '#e2604f'; b4.style.color = '#fff';
      b4.addEventListener('click', function () {
        if (global.confirm('确定要清空存档、重新开始吗？此操作不可恢复。')) {
          global.Game.reset();
          global.location.reload();
        }
      });
      r4.appendChild(b4);
      rows.appendChild(r4);

      var tip = document.createElement('div');
      tip.className = 'empty';
      tip.innerHTML = '快捷键：<b>F</b> 喂食　<b>B</b> 洗澡　<b>P</b> 玩耍　<b>S</b> 睡觉<br>点一下画面里的宠物可以摸摸头';
      rows.appendChild(tip);

      body.appendChild(rows);
    });
  }

  function toggleSound() {
    var s = global.Game.s;
    s.sound = !global.Sfx.enabled;
    global.Sfx.setEnabled(s.sound);
    if (s.sound) global.Sfx.play('click');
    updateSoundBtn();
    save();
  }
  function updateSoundBtn() {
    var btn = el('soundBtn');
    btn.classList.toggle('off', !global.Sfx.enabled);
    setIcon(btn.querySelector('.ico'), global.Sfx.enabled ? 'sound_on' : 'sound_off', 20);
  }

  /* ══════════ 小游戏流程 ══════════ */
  function openGame(kind) {
    var ck = global.Game.canPlay();
    if (!ck.ok) { toast(ck.msg); global.Sfx.play('error'); return; }
    var s = global.Game.s;
    mg = global.MiniGames.create(kind, { species: s.species, wear: s.wear, h: px.h });
    mg.start();                 // 先初始化一次，开场覆盖层背后就有画面
    mode = 'game';
    mgPlaying = false;
    mgSettled = false;
    input.tapX = null; input.tapY = null; input.jump = false; input.numKey = -1;
    input.left = false; input.right = false; input.pointerDown = false;
    el('bubble').hidden = true;
    showOverlay(mg.title, mg.intro, '开始', function () {
      mg.start();
      input.jump = false; input.tapX = null; input.numKey = -1;
      mgPlaying = true;
      el('gameHud').hidden = false;
      hideOverlay();
      global.Sfx.play('open');
    }, backHome);
  }

  function settleGame() {
    mgSettled = true;
    mgPlaying = false;
    var r = mg.result || { score: 0, coins: 0, title: '结束', text: '' };
    global.Game.finishGame(mg.kind, r.score, r.coins);
    el('gameHud').hidden = true;
    log(mg.title + '：' + r.score + '（+' + r.coins + ' 竹币）', 'gold');
    refreshUI(); checkMedals(); save();
    showOverlay(r.title, r.text, '再来一局', function () {
      var ck = global.Game.canPlay();
      if (!ck.ok) { toast(ck.msg); global.Sfx.play('error'); backHome(); return; }
      mg.start();
      input.jump = false; input.tapX = null; input.numKey = -1;
      mgSettled = false;
      mgPlaying = true;
      el('gameHud').hidden = false;
      hideOverlay();
    }, backHome);
  }

  function backHome() {
    mode = 'home';
    mg = null;
    mgPlaying = false;
    el('gameHud').hidden = true;
    hideOverlay();
    actFace('happy', 2);
    burst('note', pet.x, FLOOR_Y - 40, 3, { vy: -20, life: 1.3 });
    refreshUI();
  }

  function showOverlay(title, text, mainLabel, onMain, onBack) {
    el('ovTitle').textContent = title;
    el('ovText').textContent = text;
    var mainBtn = el('ovMain');
    mainBtn.textContent = mainLabel;
    mainBtn.onclick = function () { global.Sfx.unlock(); onMain(); };
    el('ovBack').onclick = onBack;
    el('overlay').hidden = false;
  }
  function hideOverlay() { el('overlay').hidden = true; }

  function syncHud() {
    if (!mg || !mg.hud) return;
    var h = mg.hud();
    el('hudA').textContent = h.a;
    el('hudB').textContent = h.b;
    var c = el('hudC');
    c.textContent = h.c || '';
    c.style.display = h.c ? '' : 'none';
  }

  /* ══════════ 事件绑定 ══════════ */
  function bindUI() {
    // 动作按钮
    el('actions').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.act') : null;
      if (!btn) return;
      global.Sfx.unlock();
      var act = btn.getAttribute('data-act');
      if (act !== 'sleep') global.Sfx.play('click');
      switch (act) {
        case 'feed': openFeed(); break;
        case 'play': openPlay(); break;
        case 'bath': doBath(); break;
        case 'sleep': doSleep(); break;
        case 'shop': openShop(); break;
        case 'dress': openDress(); break;
        case 'medal': openMedals(); break;
        case 'more': openMore(); break;
      }
    });

    el('soundBtn').addEventListener('click', function () { global.Sfx.unlock(); toggleSound(); });

    // 弹窗关闭
    el('modalRoot').addEventListener('click', function (e) {
      if (e.target.getAttribute && e.target.getAttribute('data-close')) closeModal();
    });

    el('quitGameBtn').addEventListener('click', function () {
      global.Sfx.play('close');
      backHome();
    });

    // 画布指针
    canvas.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      global.Sfx.unlock();
      var p = px.toLocal(e.clientX, e.clientY);
      input.pointerDown = true;
      input.pointerX = p.x; input.pointerY = p.y;
      input.tapX = p.x; input.tapY = p.y;
      input.jump = true;
      if (mode === 'home') handleHomeTap(p.x, p.y);
      if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} }
    });
    canvas.addEventListener('pointermove', function (e) {
      var p = px.toLocal(e.clientX, e.clientY);
      input.pointerX = p.x; input.pointerY = p.y;
    });
    var up = function () { input.pointerDown = false; };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', up);
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    // 键盘
    global.addEventListener('keydown', function (e) {
      var k = e.key;
      var tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;   // 正在打字就别抢键位
      if (k === 'Escape') {
        if (isModalOpen()) closeModal();
        else if (mode === 'game') backHome();
        return;
      }
      if (isModalOpen()) return;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') input.left = true;
      if (k === 'ArrowRight' || k === 'd' || k === 'D') input.right = true;
      if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') { input.jump = true; e.preventDefault(); }
      if (k >= '1' && k <= '4') input.numKey = parseInt(k, 10) - 1;
      if (mode === 'home' && !app.hidden) {
        if (k === 'f' || k === 'F') { global.Sfx.unlock(); openFeed(); }
        if (k === 'b' || k === 'B') { global.Sfx.unlock(); doBath(); }
        if (k === 'p' || k === 'P') { global.Sfx.unlock(); openPlay(); }
        if (k === 's' || k === 'S') { global.Sfx.unlock(); doSleep(); }
      }
    });
    global.addEventListener('keyup', function (e) {
      var k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') input.left = false;
      if (k === 'ArrowRight' || k === 'd' || k === 'D') input.right = false;
    });

    // 离开页面时存档
    global.addEventListener('beforeunload', save);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) save();
      else lastReal = Date.now();
    });
  }

  /* 点到熊猫身上 = 摸摸头 */
  function handleHomeTap(x, y) {
    var k = global.Game.stage().k;
    var halfW = 18 * k, top = FLOOR_Y - 50 * k;
    if (x > pet.x - halfW && x < pet.x + halfW && y > top && y < FLOOR_Y + 3) {
      doPet(x, y);
    } else {
      // 点别处：熊猫走过去看看
      var s = global.Game.s;
      if (!s.sleeping) {
        pet.target = Math.max(46, Math.min(116, x));
        pet.wanderT = 4 + Math.random() * 3;
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
