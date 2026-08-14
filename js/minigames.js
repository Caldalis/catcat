/* ══════════════════════════════════════════
   minigames.js —— 三个小游戏
     catch  接竹笋   —— 反应 / 走位
     run    熊猫快跑 —— 跳跃闯关
     memory 记忆竹灯 —— 记忆力
   ══════════════════════════════════════════ */
(function (global) {
  'use strict';

  var W = 160;              // 逻辑宽度固定，高度跟着屏幕变
  var DEFAULT_H = 120;
  var S = global.Sprites;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ── 户外背景（接竹笋 / 快跑共用） ───── */
  function drawOutdoor(px, scrollX, groundY) {
    var H = px.h;
    var horizon = Math.max(34, groundY - 46);
    px.rect(0, 0, W, groundY, '#a8dcf2');
    px.rect(0, 0, W, Math.round(horizon * 0.50), '#7cc8ea');
    px.rect(0, Math.round(horizon * 0.20), W, Math.round(horizon * 0.16), '#8ed1ee');
    px.rect(0, Math.round(horizon * 0.36), W, Math.round(horizon * 0.14), '#9bd7f0');
    // 远山
    px.tri(30, horizon, 34, 26, '#7fb489', -1);
    px.tri(96, horizon, 40, 30, '#6da878', -1);
    px.tri(140, horizon, 26, 20, '#7fb489', -1);
    px.rect(0, horizon - 2, W, 3, '#8cbd93');
    // 云
    var cyA = Math.round(horizon * 0.26), cyB = Math.round(horizon * 0.48);
    var c1 = ((scrollX * 0.12) % (W + 40));
    px.ellipse(W + 16 - c1, cyA, 9, 4, '#ffffff');
    px.ellipse(W + 22 - c1, cyA - 2, 6, 3, '#ffffff');
    var c2 = ((scrollX * 0.2 + 90) % (W + 60));
    px.ellipse(W + 24 - c2, cyB, 7, 3, '#f2fbff');
    // 竹林
    for (var i = 0; i < 14; i++) {
      var bx = ((i * 17 - Math.floor(scrollX * 0.35)) % (W + 34) + (W + 34)) % (W + 34) - 17;
      var bh = 34 + (i % 4) * 7;
      var top = groundY - bh;
      px.rect(bx, top, 3, bh, '#57a049');
      px.rect(bx, top + 8, 3, 1, '#3f7f34');
      px.rect(bx, top + 20, 3, 1, '#3f7f34');
      px.rect(bx, top + 32, 3, 1, '#3f7f34');
      px.tri(bx + 1, top + 1, 6, 5, '#77c95d', -1);
      px.tri(bx + 5, top + 6, 5, 5, '#69bb50', -1);
      px.tri(bx - 2, top + 11, 5, 5, '#77c95d', -1);
      px.tri(bx + 4, top + 17, 4, 4, '#69bb50', -1);
    }
    // 地面
    px.rect(0, groundY, W, H - groundY, '#7fbf5a');
    px.rect(0, groundY, W, 2, '#9ad672');
    px.rect(0, groundY + 5, W, H - groundY - 5, '#6aa84c');
    for (var g = 0; g < 22; g++) {
      var gx = ((g * 13 - Math.floor(scrollX)) % (W + 13) + (W + 13)) % (W + 13) - 6;
      px.px(gx, groundY + 3, '#a4dd7c');
      px.px(gx + 1, groundY + 2, '#a4dd7c');
    }
  }

  /* ══════════════ 接竹笋 ══════════════ */
  function CatchGame(env) {
    this.env = env;
    this.kind = 'catch';
    this.title = '接竹笋';
    this.intro = '竹笋从天上掉下来啦！\n拖动 / ← → 移动，接住食物，躲开石头。\n45 秒，看你能接多少。';
  }
  CatchGame.prototype.resize = function (h) { this.H = h; };
  CatchGame.prototype.start = function () {
    this.H = this.H || this.env.h || DEFAULT_H;
    this.x = W / 2;
    this.items = [];
    this.spawn = 0.6;
    this.time = 45;
    this.score = 0;
    this.lives = 3;
    this.t = 0;
    this.over = false;
    this.pop = [];
    this.hurt = 0;
  };
  CatchGame.prototype.hud = function () {
    return { a: '分数 ' + this.score, b: '时间 ' + Math.ceil(this.time), c: '生命 ' + Math.max(0, this.lives) };
  };
  CatchGame.prototype.update = function (dt, input) {
    if (this.over) return;
    this.t += dt;
    this.time -= dt;
    if (this.hurt > 0) this.hurt -= dt;

    // 移动
    var target = null;
    if (input.pointerDown) target = input.pointerX;
    if (target !== null) {
      var d = target - this.x;
      this.x += clamp(d, -150 * dt, 150 * dt);
    }
    if (input.left) this.x -= 92 * dt;
    if (input.right) this.x += 92 * dt;
    this.x = clamp(this.x, 14, W - 14);

    // 生成
    this.spawn -= dt;
    if (this.spawn <= 0) {
      var diff = clamp(1 - this.time / 45, 0, 1);
      this.spawn = 0.78 - diff * 0.36 + Math.random() * 0.3;
      var roll = Math.random();
      var type;
      if (roll < 0.20 + diff * 0.16) type = 'rock';
      else if (roll < 0.30) type = 'coin';
      else if (roll < 0.45) type = 'apple';
      else if (roll < 0.56) type = 'berry';
      else if (roll < 0.63) type = 'cake';
      else type = 'bamboo';
      this.items.push({
        x: 12 + Math.random() * (W - 24),
        y: -8,
        vy: 42 + Math.random() * 26 + diff * 34,
        type: type,
        spin: Math.random() * 6
      });
    }

    // 下落 + 判定
    var footY = this.H - 8;
    for (var i = this.items.length - 1; i >= 0; i--) {
      var it = this.items[i];
      it.y += it.vy * dt;
      if (it.y > footY - 20 && it.y < footY - 2 && Math.abs(it.x - this.x) < 13) {
        this.items.splice(i, 1);
        if (it.type === 'rock') {
          this.lives--;
          this.hurt = 0.45;
          global.Sfx.play('hit');
          this.pop.push({ x: it.x, y: it.y, txt: '-1', life: 0.9, c: '#ff8f7a' });
          if (this.lives <= 0) this.finish();
        } else {
          var pts = { bamboo: 2, apple: 3, berry: 4, cake: 6, coin: 8 }[it.type] || 2;
          this.score += pts;
          global.Sfx.play(it.type === 'coin' ? 'coin' : 'catch_');
          this.pop.push({ x: it.x, y: it.y, txt: '+' + pts, life: 0.8, c: '#fff3b0' });
        }
        continue;
      }
      if (it.y > this.H + 10) this.items.splice(i, 1);
    }

    for (var p = this.pop.length - 1; p >= 0; p--) {
      this.pop[p].life -= dt;
      this.pop[p].y -= 22 * dt;
      if (this.pop[p].life <= 0) this.pop.splice(p, 1);
    }

    if (this.time <= 0) this.finish();
  };
  CatchGame.prototype.finish = function () {
    if (this.over) return;
    this.over = true;
    var coins = Math.max(1, Math.floor(this.score / 3));
    this.result = {
      score: this.score,
      coins: coins,
      title: this.lives <= 0 ? '哎呀，砸到头了' : '时间到！',
      text: '接到 ' + this.score + ' 分\n获得 ' + coins + ' 竹币'
    };
    global.Sfx.play(this.score >= 40 ? 'win' : 'lose');
  };
  CatchGame.prototype.draw = function (px) {
    this.H = px.h;
    drawOutdoor(px, this.t * 6, this.H - 12);
    for (var i = 0; i < this.items.length; i++) {
      var it = this.items[i];
      S.drawItem(px, it.type, it.x, it.y, 0.85);
    }
    S.drawPet(px, this.x, this.H - 8, {
      species: this.env.species, k: 0.55, t: this.t,
      face: this.hurt > 0 ? 'dizzy' : 'happy',
      cos: this.env.wear, bob: Math.round(Math.sin(this.t * 8) * 1)
    });
    for (var p = 0; p < this.pop.length; p++) {
      px.textOutline(this.pop[p].x - 5, this.pop[p].y, this.pop[p].txt, this.pop[p].c, '#3a2a1a', 1);
    }
  };

  /* ══════════════ 熊猫快跑 ══════════════ */
  function RunGame(env) {
    this.env = env;
    this.kind = 'run';
    this.title = '熊猫快跑';
    this.intro = '点击屏幕 / 空格 起跳，\n躲开石头和竹桩，顺路捡竹币。\n跑得越远分数越高！';
  }
  RunGame.prototype.resize = function (h) { this.H = h; };
  RunGame.prototype.start = function () {
    this.H = this.H || this.env.h || DEFAULT_H;
    this.y = 0;           // 相对地面的高度（正数=离地）
    this.vy = 0;
    this.dist = 0;
    this.speed = 52;
    this.obs = [];
    this.coins = [];
    this.gotCoins = 0;
    this.nextObs = 80;
    this.buf = 0;         // 起跳缓冲，让手感宽容一点
    this.t = 0;
    this.over = false;
    this.onGround = true;
    this.flash = 0;
  };
  RunGame.prototype.hud = function () {
    return { a: '距离 ' + Math.floor(this.dist / 4) + ' m', b: '竹币 ' + this.gotCoins, c: '' };
  };
  RunGame.prototype.update = function (dt, input) {
    if (this.over) return;
    this.t += dt;
    this.speed = 52 + Math.min(44, this.dist / 110);
    this.dist += this.speed * dt;

    // 跳跃（提前一点按下也算数）
    if (input.jump) { this.buf = 0.16; input.jump = false; }
    if (this.buf > 0) {
      this.buf -= dt;
      if (this.onGround) {
        this.vy = 152;
        this.onGround = false;
        this.buf = 0;
        global.Sfx.play('jump');
      }
    }

    if (!this.onGround) {
      this.vy -= 420 * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) { this.y = 0; this.vy = 0; this.onGround = true; }
    }

    // 生成障碍：间隔至少够跑完一次完整跳跃
    this.nextObs -= this.speed * dt;
    if (this.nextObs <= 0) {
      var gap = 74 + Math.random() * 58 - Math.min(20, this.dist / 500);
      this.nextObs = Math.max(this.speed * 0.95, gap);
      var tall = Math.random() < 0.35;
      this.obs.push({ x: W + 10, w: tall ? 7 : 11, h: tall ? 16 : 11, tall: tall });
      if (Math.random() < 0.55) {
        this.coins.push({ x: W + 10 + 30 + Math.random() * 22, y: 12 + Math.random() * 16, got: false });
      }
    }

    var groundY = this.H - 20;
    var px_ = 34;
    var i;
    for (i = this.obs.length - 1; i >= 0; i--) {
      var o = this.obs[i];
      o.x -= this.speed * dt;
      if (o.x < -20) { this.obs.splice(i, 1); continue; }
      // 碰撞盒（比看上去稍微宽容一点）
      var pw = 8, ph = 18;
      var pl = px_ - pw / 2, pr = px_ + pw / 2;
      var pb = groundY - this.y, pt = pb - ph;
      var ol = o.x, orr = o.x + o.w, ot = groundY - o.h, ob = groundY;
      if (pr > ol && pl < orr && pb > ot && pt < ob) {
        this.finish();
        return;
      }
    }
    for (i = this.coins.length - 1; i >= 0; i--) {
      var c = this.coins[i];
      c.x -= this.speed * dt;
      if (c.x < -10) { this.coins.splice(i, 1); continue; }
      var cy = groundY - 16 - c.y;
      if (Math.abs(c.x - px_) < 10 && Math.abs(cy - (groundY - this.y - 12)) < 12) {
        this.coins.splice(i, 1);
        this.gotCoins++;
        this.flash = 0.25;
        global.Sfx.play('coin');
      }
    }
    if (this.flash > 0) this.flash -= dt;
  };
  RunGame.prototype.finish = function () {
    if (this.over) return;
    this.over = true;
    var m = Math.floor(this.dist / 4);
    var coins = Math.floor(m / 14) + this.gotCoins * 2;
    if (coins < 1) coins = 1;
    this.result = {
      score: m,
      coins: coins,
      title: '撞到啦！',
      text: '跑了 ' + m + ' 米，捡到 ' + this.gotCoins + ' 枚竹币\n共获得 ' + coins + ' 竹币'
    };
    global.Sfx.play('hit');
    global.Sfx.play('lose');
  };
  RunGame.prototype.draw = function (px) {
    this.H = px.h;
    var groundY = this.H - 20;
    drawOutdoor(px, this.dist, groundY);
    var i;
    for (i = 0; i < this.obs.length; i++) {
      var o = this.obs[i];
      if (o.tall) {
        px.rect(o.x, groundY - o.h, o.w, o.h, '#5a9c46');
        px.rect(o.x, groundY - o.h + 6, o.w, 1, '#3f7f34');
        px.rect(o.x, groundY - o.h + 13, o.w, 1, '#3f7f34');
        px.tri(o.x + o.w, groundY - o.h + 3, 4, 5, '#77c95d', -1);
      } else {
        S.drawItem(px, 'rock', o.x + o.w / 2, groundY - 5, 1);
      }
    }
    for (i = 0; i < this.coins.length; i++) {
      var c = this.coins[i];
      S.drawItem(px, 'coin', c.x, groundY - 16 - c.y + Math.sin(this.t * 5 + c.x) * 1, 0.9);
    }
    // 尘土
    if (this.onGround) {
      for (var d = 0; d < 3; d++) {
        var dx = 26 - ((this.t * 60 + d * 12) % 26);
        px.px(dx + 8, groundY - 1 - (d % 2), '#d9cbb4');
      }
    }
    S.drawPet(px, 34, groundY - this.y, {
      species: this.env.species, k: 0.5, t: this.t,
      face: this.onGround ? 'happy' : 'idle',
      cos: this.env.wear, walk: this.onGround ? 1 : 0,
      bob: this.onGround ? Math.round(Math.abs(Math.sin(this.t * 12))) : 0
    });
    if (this.flash > 0) px.veil(0, 0, px.w, px.h, '#ffe9a0', this.flash * 0.5);
  };

  /* ══════════════ 记忆竹灯 ══════════════ */
  var LAMP_STYLE = [
    { on: '#ff6b5e', off: '#a53f38', sfx: 'lamp1' },
    { on: '#6ddc6a', off: '#3d8a3c', sfx: 'lamp2' },
    { on: '#68b6f0', off: '#3a6d99', sfx: 'lamp3' },
    { on: '#ffd34e', off: '#a8842a', sfx: 'lamp4' }
  ];

  /* 灯笼按当前画面高度排布，竖屏时更大更好点 */
  function lampRects(H) {
    var lw = 40;
    var lh = Math.max(28, Math.min(46, Math.round((H - 40) / 2) - 6));
    var gapY = Math.max(8, Math.round(lh * 0.28));
    var top = Math.max(14, Math.round((H - (lh * 2 + gapY)) / 2) + 2);
    var out = [];
    for (var i = 0; i < 4; i++) {
      out.push({
        x: (i % 2 === 0) ? 36 : 84,
        y: (i < 2) ? top : top + lh + gapY,
        w: lw, h: lh,
        on: LAMP_STYLE[i].on, off: LAMP_STYLE[i].off, sfx: LAMP_STYLE[i].sfx
      });
    }
    return out;
  }

  function MemoryGame(env) {
    this.env = env;
    this.kind = 'memory';
    this.title = '记忆竹灯';
    this.intro = '灯笼会按顺序亮起，\n记住顺序再点一遍（也可以按 1~4）。\n每过一关就多亮一盏。';
  }
  MemoryGame.prototype.resize = function (h) { this.H = h; this.lamps = lampRects(h); };
  MemoryGame.prototype.start = function () {
    this.H = this.H || this.env.h || DEFAULT_H;
    this.lamps = lampRects(this.H);
    this.seq = [];
    this.round = 0;
    this.idx = 0;
    this.phase = 'show';
    this.timer = 0.7;
    this.showIdx = -1;
    this.lit = -1;
    this.litT = 0;
    this.t = 0;
    this.over = false;
    this.nextRound();
  };
  MemoryGame.prototype.nextRound = function () {
    this.round++;
    this.seq.push(Math.floor(Math.random() * 4));
    this.phase = 'show';
    this.showIdx = -1;
    this.timer = 0.6;
    this.idx = 0;
  };
  MemoryGame.prototype.hud = function () {
    return { a: '第 ' + this.round + ' 关', b: this.phase === 'show' ? '看好了…' : '轮到你了', c: '' };
  };
  MemoryGame.prototype.update = function (dt, input) {
    if (this.over) return;
    this.t += dt;
    if (this.litT > 0) { this.litT -= dt; if (this.litT <= 0) this.lit = -1; }

    if (this.phase === 'show') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.showIdx++;
        if (this.showIdx >= this.seq.length) {
          this.phase = 'input';
          this.lit = -1;
        } else {
          this.lit = this.seq[this.showIdx];
          this.litT = Math.max(0.20, 0.42 - this.round * 0.012);
          global.Sfx.play(this.lamps[this.lit].sfx);
          this.timer = this.litT + Math.max(0.10, 0.22 - this.round * 0.008);
        }
      }
      return;
    }

    if (this.phase === 'input') {
      var hit = -1;
      if (input.tapX !== null && input.tapX !== undefined) {
        for (var i = 0; i < 4; i++) {
          var L = this.lamps[i];
          if (input.tapX >= L.x && input.tapX <= L.x + L.w && input.tapY >= L.y && input.tapY <= L.y + L.h) hit = i;
        }
        input.tapX = null; input.tapY = null;
      }
      if (input.numKey >= 0) { hit = input.numKey; input.numKey = -1; }
      if (hit < 0) return;

      this.lit = hit;
      this.litT = 0.2;
      if (this.seq[this.idx] === hit) {
        global.Sfx.play(this.lamps[hit].sfx);
        this.idx++;
        if (this.idx >= this.seq.length) {
          this.phase = 'wait';
          this.timer = 0.6;
          global.Sfx.play('happy');
        }
      } else {
        global.Sfx.play('error');
        this.finish();
      }
      return;
    }

    if (this.phase === 'wait') {
      this.timer -= dt;
      if (this.timer <= 0) {
        if (this.round >= 14) { this.finish(true); return; }
        this.nextRound();
      }
    }
  };
  MemoryGame.prototype.finish = function (perfect) {
    if (this.over) return;
    this.over = true;
    var passed = perfect ? this.round : this.round - 1;
    if (passed < 0) passed = 0;
    var coins = Math.max(1, passed * 6);
    this.result = {
      score: passed,
      coins: coins,
      title: perfect ? '全部通关！' : (passed >= 5 ? '记性不错！' : '记错啦～'),
      text: '通过第 ' + passed + ' 关\n获得 ' + coins + ' 竹币'
    };
    global.Sfx.play(passed >= 5 ? 'win' : 'lose');
  };
  MemoryGame.prototype.draw = function (px) {
    if (this.H !== px.h) this.resize(px.h);
    var H = this.H;
    px.rect(0, 0, W, H, '#33465a');
    px.dither(0, 0, W, H, '#2d3e50', 0);
    // 顶部横梁
    px.rect(0, 0, W, 8, '#5b4630');
    px.rect(0, 8, W, 2, '#3f3020');

    for (var i = 0; i < 4; i++) {
      var L = this.lamps[i];
      var on = (this.lit === i);
      // 灯绳：上排吊在横梁上，下排接在上排灯笼底下
      var cordTop = i < 2 ? 10 : this.lamps[i - 2].y + this.lamps[i - 2].h + 3;
      px.rect(L.x + L.w / 2, cordTop, 1, L.y - cordTop, '#6b5236');
      // 灯笼
      px.roundRect(L.x, L.y, L.w, L.h, 5, on ? L.on : L.off);
      px.rect(L.x + 3, L.y + 3, L.w - 6, 1, on ? '#ffffff' : '#ffffff22');
      px.rect(L.x, L.y + L.h / 2 - 1, L.w, 2, on ? '#ffffff88' : '#00000030');
      px.rect(L.x + 4, L.y - 2, L.w - 8, 3, '#c9a34a');
      px.rect(L.x + 4, L.y + L.h - 1, L.w - 8, 3, '#c9a34a');
      px.rect(L.x + L.w / 2 - 1, L.y + L.h + 2, 2, 5, '#e0c05a');
      px.text(L.x + L.w / 2 - 3, L.y + L.h / 2 - 5, String(i + 1), on ? '#ffffff' : '#ffffff66', 2);
      if (on) px.veil(L.x - 5, L.y - 5, L.w + 10, L.h + 10, L.on, 0.22);
    }

    // 底部提示熊猫
    S.drawPet(px, 14, H - 2, {
      species: this.env.species, k: 0.34, t: this.t,
      face: this.phase === 'show' ? 'idle' : 'happy',
      cos: this.env.wear
    });
    // 进度点
    for (var d = 0; d < this.seq.length; d++) {
      var col = d < this.idx ? '#9ee87a' : '#5d7285';
      px.rect(30 + d * 4, H - 6, 3, 3, col);
    }
  };

  /* ── 出口 ─────────────────────────────── */
  var MG = {
    list: [
      { kind: 'catch',  name: '接竹笋',   icon: 'game_catch', desc: '接住掉落的食物，躲开石头' },
      { kind: 'run',    name: '熊猫快跑', icon: 'game_run', desc: '跳过障碍，越跑越远' },
      { kind: 'memory', name: '记忆竹灯', icon: 'game_memory', desc: '记住灯笼亮起的顺序' }
    ],
    create: function (kind, env) {
      if (kind === 'run') return new RunGame(env);
      if (kind === 'memory') return new MemoryGame(env);
      return new CatchGame(env);
    }
  };

  global.MiniGames = MG;
})(window);
