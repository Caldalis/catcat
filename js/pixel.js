/* ══════════════════════════════════════════
   pixel.js —— 低分辨率像素画布工具
   所有绘制以「逻辑像素」为单位，再整数倍放大，
   保证放大后是硬边像素，不会糊。
   ══════════════════════════════════════════ */
(function (global) {
  'use strict';

  /* 3x5 的迷你数字字体，用于画布内的飘字 */
  var GLYPHS = {
    '0': ['111', '101', '101', '101', '111'],
    '1': ['010', '110', '010', '010', '111'],
    '2': ['111', '001', '111', '100', '111'],
    '3': ['111', '001', '111', '001', '111'],
    '4': ['101', '101', '111', '001', '001'],
    '5': ['111', '100', '111', '001', '111'],
    '6': ['111', '100', '111', '101', '111'],
    '7': ['111', '001', '001', '010', '010'],
    '8': ['111', '101', '111', '101', '111'],
    '9': ['111', '101', '111', '001', '111'],
    '+': ['000', '010', '111', '010', '000'],
    '-': ['000', '000', '111', '000', '000'],
    'x': ['000', '101', '010', '101', '000'],
    ':': ['000', '010', '000', '010', '000'],
    '.': ['000', '000', '000', '000', '010'],
    '!': ['010', '010', '010', '000', '010'],
    ' ': ['000', '000', '000', '000', '000']
  };

  function Px(canvas, w, h, opts) {
    opts = opts || {};
    this.canvas = canvas;
    this.w = w;
    this.h = h;
    this.scale = 1;
    canvas.width = w;
    canvas.height = h;
    // 图标需要透明底，场景用不透明底（更快）
    this.ctx = opts.alpha ? canvas.getContext('2d') : canvas.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
  }

  /* 改变逻辑分辨率（手机竖屏时场景会变高） */
  Px.prototype.setSize = function (w, h) {
    if (this.w === w && this.h === h) return false;
    this.w = w; this.h = h;
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx.imageSmoothingEnabled = false;
    return true;
  };

  /* 按容器尺寸挑一个整数放大倍率 */
  Px.prototype.fit = function (maxW, maxH, maxScale) {
    var s = Math.floor(Math.min(maxW / this.w, maxH / this.h));
    if (!isFinite(s) || s < 1) s = 1;
    if (maxScale && s > maxScale) s = maxScale;
    this.scale = s;
    this.canvas.style.width = this.w * s + 'px';
    this.canvas.style.height = this.h * s + 'px';
    return s;
  };

  /* 屏幕坐标 → 逻辑像素坐标 */
  Px.prototype.toLocal = function (clientX, clientY) {
    var r = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - r.left) / (r.width || 1) * this.w,
      y: (clientY - r.top) / (r.height || 1) * this.h
    };
  };

  Px.prototype.clear = function (c) {
    if (!c) { this.ctx.clearRect(0, 0, this.w, this.h); return; }
    this.ctx.fillStyle = c;
    this.ctx.fillRect(0, 0, this.w, this.h);
  };

  Px.prototype.rect = function (x, y, w, h, c) {
    if (w <= 0 || h <= 0) return;
    this.ctx.fillStyle = c;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  Px.prototype.px = function (x, y, c) { this.rect(x, y, 1, 1, c); };

  Px.prototype.frame = function (x, y, w, h, c) {
    this.rect(x, y, w, 1, c);
    this.rect(x, y + h - 1, w, 1, c);
    this.rect(x, y, 1, h, c);
    this.rect(x + w - 1, y, 1, h, c);
  };

  /* 以中心点绘制的实心椭圆 */
  Px.prototype.ellipse = function (cx, cy, rx, ry, c) {
    cx = Math.round(cx); cy = Math.round(cy);
    if (rx < 0.5 || ry < 0.5) return;
    var ry2 = Math.round(ry);
    for (var yy = -ry2; yy <= ry2; yy++) {
      var t = yy / ry;
      var k = 1 - t * t;
      if (k < 0) k = 0;
      var half = Math.round(rx * Math.sqrt(k));
      this.rect(cx - half, cy + yy, half * 2 + 1, 1, c);
    }
  };

  Px.prototype.circle = function (cx, cy, r, c) { this.ellipse(cx, cy, r, r, c); };

  /* 切角矩形（像素圆角） */
  Px.prototype.roundRect = function (x, y, w, h, r, c) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    r = Math.min(r, Math.floor(w / 2), Math.floor(h / 2));
    this.rect(x + r, y, w - r * 2, h, c);
    this.rect(x, y + r, r, h - r * 2, c);
    this.rect(x + w - r, y + r, r, h - r * 2, c);
    for (var i = 0; i < r; i++) {
      var off = Math.round(r - Math.sqrt(Math.max(0, r * r - (r - i - 0.5) * (r - i - 0.5))));
      this.rect(x + off, y + i, w - off * 2, 1, c);
      this.rect(x + off, y + h - 1 - i, w - off * 2, 1, c);
    }
  };

  /* 等腰三角形，dir = -1 尖朝上，1 尖朝下 */
  Px.prototype.tri = function (cx, baseY, halfW, h, c, dir) {
    dir = dir || -1;
    for (var i = 0; i < h; i++) {
      var t = i / h;
      var half = Math.round(halfW * (1 - t));
      if (half < 0) continue;
      this.rect(cx - half, baseY + dir * i, half * 2 + 1, 1, c);
    }
  };

  Px.prototype.line = function (x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    var dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    var err = dx + dy;
    for (var guard = 0; guard < 4096; guard++) {
      this.px(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  };

  /* 小弧线：dir=1 像 ‿ （微笑），dir=-1 像 ⌒ （闭眼 / 难过） */
  Px.prototype.arc = function (cx, cy, halfW, depth, dir, c) {
    for (var i = -halfW; i <= halfW; i++) {
      var t = halfW === 0 ? 0 : i / halfW;
      var off = Math.round((1 - t * t) * depth) * dir;
      this.px(cx + i, cy + off, c);
    }
  };

  /* 棋盘格半透明遮罩，用来做阴影 / 夜色 */
  Px.prototype.dither = function (x, y, w, h, c, phase) {
    phase = phase || 0;
    for (var j = 0; j < h; j++) {
      for (var i = 0; i < w; i++) {
        if (((i + j + phase) & 1) === 0) this.px(x + i, y + j, c);
      }
    }
  };

  /* 半透明色块（用于夜色 / 高光，非严格像素但视觉上无损） */
  Px.prototype.veil = function (x, y, w, h, c, alpha) {
    this.ctx.save();
    this.ctx.globalAlpha = alpha;
    this.rect(x, y, w, h, c);
    this.ctx.restore();
  };

  /* 半透明椭圆，用来做柔和的灯光 */
  Px.prototype.veilEllipse = function (cx, cy, rx, ry, c, alpha) {
    this.ctx.save();
    this.ctx.globalAlpha = alpha;
    this.ellipse(cx, cy, rx, ry, c);
    this.ctx.restore();
  };

  /* 在透明画布上「挖掉」一块椭圆（画月牙、齿轮孔用） */
  Px.prototype.cutEllipse = function (cx, cy, rx, ry) {
    this.ctx.save();
    this.ctx.globalCompositeOperation = 'destination-out';
    this.ellipse(cx, cy, rx, ry, '#000');
    this.ctx.restore();
  };

  Px.prototype.textWidth = function (str, scale) {
    scale = scale || 1;
    return str.length * 4 * scale - scale;
  };

  Px.prototype.text = function (x, y, str, c, scale) {
    scale = scale || 1;
    str = String(str);
    var cx = Math.round(x);
    for (var n = 0; n < str.length; n++) {
      var g = GLYPHS[str[n]] || GLYPHS[' '];
      for (var j = 0; j < 5; j++) {
        for (var i = 0; i < 3; i++) {
          if (g[j][i] === '1') this.rect(cx + i * scale, Math.round(y) + j * scale, scale, scale, c);
        }
      }
      cx += 4 * scale;
    }
  };

  /* 描边文字，保证在任何背景上都看得清 */
  Px.prototype.textOutline = function (x, y, str, c, outline, scale) {
    scale = scale || 1;
    var d = [[-scale, 0], [scale, 0], [0, -scale], [0, scale]];
    for (var i = 0; i < d.length; i++) this.text(x + d[i][0], y + d[i][1], str, outline, scale);
    this.text(x, y, str, c, scale);
  };

  global.Px = Px;
})(window);
