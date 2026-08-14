/* ══════════════════════════════════════════
   sprites.js —— 所有像素画（纯代码绘制，无图片资源）
   ══════════════════════════════════════════ */
(function (global) {
  'use strict';

  var S = {};

  /* ── 调色板 ───────────────────────────── */
  var PAL = {
    giant: {
      fur: '#fdf9f2', furSh: '#ddd4c6', furLine: '#c2b7a6',
      dark: '#33313c', darkSh: '#22212a',
      nose: '#211f27', blush: '#f7a8b4', tongue: '#ee6f85',
      eyeW: '#ffffff', pupil: '#17161d', shine: '#ffffff'
    },
    red: {
      fur: '#dd7a3c', furSh: '#bd5f28', furLine: '#95491d',
      cream: '#fff3e0', creamSh: '#e6d3ba',
      dark: '#4a2a1a', darkSh: '#331c11',
      nose: '#2b1710', blush: '#f79aa0', tongue: '#ee6f85',
      eyeW: '#ffffff', pupil: '#1c1009', shine: '#ffffff'
    }
  };
  S.PAL = PAL;

  function mk(k) { return function (v) { return Math.round(v * k); }; }

  /* ══════════ 表情：眼睛 ══════════ */
  function drawEye(px, x, y, face, P, k, side, t) {
    var R = mk(k);
    var r = Math.max(1, R(2));

    if (face === 'sleep' || face === 'blink') {
      px.arc(x, y, Math.max(1, R(3)), Math.max(1, R(1)), -1, P.pupil);
      return;
    }
    if (face === 'happy' || face === 'love') {
      // ^ ^ 弯弯的笑眼
      px.arc(x, y, Math.max(2, R(3)), Math.max(1, R(2)), -1, P.pupil);
      px.arc(x, y + 1, Math.max(2, R(3)), Math.max(1, R(2)), -1, P.pupil);
      return;
    }
    if (face === 'dizzy') {
      var d = Math.max(1, R(2));
      px.line(x - d, y - d, x + d, y + d, P.pupil);
      px.line(x + d, y - d, x - d, y + d, P.pupil);
      return;
    }

    // 普通睁眼
    var ew = Math.max(2, R(2));
    px.ellipse(x, y, ew, ew + (k > 0.8 ? 1 : 0), P.eyeW);
    var pupY = y + ((face === 'sad' || face === 'eat') ? Math.max(1, R(1)) : 0);
    var pw = Math.max(2, R(3));
    var half = Math.floor(pw / 2);
    var pxx = x - half;
    px.rect(pxx, pupY - half, pw, pw, P.pupil);
    px.px(pxx, pupY - half, P.shine);
  }

  /* ══════════ 表情：嘴 ══════════ */
  function drawMouth(px, x, y, face, P, k, t) {
    var R = mk(k);
    if (face === 'eat') {
      var open = (Math.floor(t * 7) % 2) === 0 ? R(2) : R(1);
      px.ellipse(x, y + R(1), Math.max(2, R(3)), Math.max(1, open), P.nose);
      px.ellipse(x, y + R(2), Math.max(1, R(2)), Math.max(1, R(1)), P.tongue);
      return;
    }
    if (face === 'happy' || face === 'love') {
      px.arc(x, y, Math.max(2, R(3)), Math.max(1, R(2)), 1, P.nose);
      px.ellipse(x, y + R(2), Math.max(1, R(2)), Math.max(1, R(1)), P.tongue);
      return;
    }
    if (face === 'sad' || face === 'sick') {
      px.arc(x, y + R(2), Math.max(2, R(3)), Math.max(1, R(1)), -1, P.nose);
      return;
    }
    if (face === 'sleep') {
      px.ellipse(x, y + R(1), Math.max(1, R(1)), Math.max(1, R(1)), P.nose);
      return;
    }
    // 默认小 w 嘴
    px.arc(x - R(2), y, Math.max(1, R(2)), 1, 1, P.nose);
    px.arc(x + R(2), y, Math.max(1, R(2)), 1, 1, P.nose);
  }

  /* ══════════ 装扮 ══════════ */
  function drawCosmetics(px, cx, hy, headRx, headRy, k, cos, P) {
    if (!cos) return;
    var R = mk(k);
    var topY = hy - headRy;

    if (cos.head === 'hat_leaf') {
      px.ellipse(cx, topY - R(1), headRx + R(4), Math.max(2, R(3)), '#5aa544');
      px.tri(cx, topY - R(2), headRx - R(1), Math.max(3, R(9)), '#77c95d', -1);
      px.line(cx - R(4), topY - R(5), cx + R(3), topY - R(7), '#4d9138');
      px.px(cx, topY - R(11), '#3f7d2e');
    } else if (cos.head === 'bow') {
      var bx = cx - headRx + R(2), by = topY + R(2);
      px.tri(bx - R(3), by, Math.max(2, R(3)), Math.max(2, R(4)), '#f77d99', 1);
      px.tri(bx + R(3), by, Math.max(2, R(3)), Math.max(2, R(4)), '#f77d99', 1);
      px.rect(bx - R(3), by - R(1), Math.max(2, R(6)), Math.max(2, R(4)), '#ff9ab2');
      px.ellipse(bx, by + R(1), Math.max(1, R(2)), Math.max(1, R(2)), '#e35f80');
    } else if (cos.head === 'flower') {
      var petals = ['#ffd6e8', '#fff0a8', '#ffd6e8', '#d8f0ff', '#ffd6e8'];
      for (var i = 0; i < 5; i++) {
        var a = -Math.PI * 0.86 + (Math.PI * 0.72 * i) / 4;
        var fx = cx + Math.cos(a) * (headRx - R(1));
        var fy = hy + Math.sin(a) * (headRy - R(1));
        px.ellipse(fx, fy, Math.max(1, R(2)), Math.max(1, R(2)), petals[i]);
        px.px(fx, fy, '#f0b429');
      }
    } else if (cos.head === 'crown') {
      var w = headRx - R(2);
      px.rect(cx - w, topY - R(2), w * 2, Math.max(2, R(4)), '#ffc94a');
      px.rect(cx - w, topY - R(2), w * 2, 1, '#ffe9a8');
      px.tri(cx - w + R(2), topY - R(2), Math.max(1, R(3)), Math.max(3, R(6)), '#ffdb7a', -1);
      px.tri(cx, topY - R(2), Math.max(2, R(4)), Math.max(4, R(9)), '#ffdb7a', -1);
      px.tri(cx + w - R(2), topY - R(2), Math.max(1, R(3)), Math.max(3, R(6)), '#ffdb7a', -1);
      px.px(cx, topY - R(11), '#fff6c9');
      px.px(cx - w + R(2), topY - R(8), '#fff6c9');
      px.px(cx + w - R(2), topY - R(8), '#fff6c9');
      px.ellipse(cx, topY, Math.max(1, R(2)), Math.max(1, R(1)), '#e2604f');
    }

    if (cos.face === 'glasses') {
      var ey = hy - R(1);
      px.rect(cx - R(10), ey - R(2), R(20), Math.max(2, R(5)), '#26242c');
      px.rect(cx - R(9), ey - R(1), Math.max(2, R(3)), Math.max(1, R(2)), '#5b6a80');
      px.rect(cx + R(6), ey - R(1), Math.max(2, R(3)), Math.max(1, R(2)), '#5b6a80');
    }
  }

  function drawScarf(px, cx, ny, bodyRx, k, cos) {
    if (!cos || cos.neck !== 'scarf') return;
    var R = mk(k);
    px.roundRect(cx - bodyRx + R(1), ny, bodyRx * 2 - R(2), Math.max(3, R(5)), 1, '#d94f45');
    px.rect(cx - bodyRx + R(1), ny + R(1), bodyRx * 2 - R(2), 1, '#ef7268');
    px.rect(cx + bodyRx - R(6), ny + R(4), Math.max(3, R(4)), Math.max(4, R(8)), '#c93f38');
    px.rect(cx + bodyRx - R(6), ny + R(11), Math.max(3, R(4)), 1, '#8f2a26');
  }

  /* ══════════ 大熊猫 ══════════ */
  function drawGiant(px, cx, footY, k, o) {
    var R = mk(k), P = PAL.giant, t = o.t || 0, face = o.face;
    var bob = o.bob || 0;
    var hy = footY - R(32) + bob + (face === 'sleep' ? R(3) : 0);
    var by = footY - R(13) + Math.round(bob * 0.4);
    var headRx = R(14), headRy = R(12);
    var bodyRx = R(12), bodyRy = R(11);
    var step = o.walk ? Math.sin(t * 9) : 0;

    // 影子
    px.ellipse(cx, footY + R(1), bodyRx + R(3), Math.max(2, R(3)), 'rgba(0,0,0,0)');

    // 脚
    px.ellipse(cx - R(6), footY - R(2) - Math.max(0, Math.round(step * 2)), R(5), R(3), P.dark);
    px.ellipse(cx + R(6), footY - R(2) - Math.max(0, Math.round(-step * 2)), R(5), R(3), P.dark);

    // 身体
    px.ellipse(cx, by, bodyRx, bodyRy, P.fur);
    px.ellipse(cx, by + R(3), R(8), R(7), '#f4eee3');   // 肚子的浅色阴影
    px.ellipse(cx, by - R(7), bodyRx - R(1), R(5), P.dark);   // 肩部黑带

    // 手臂
    var armY = by - R(2) + (face === 'happy' ? -R(5) : 0) + (face === 'eat' ? -R(4) : 0);
    var armSpread = (face === 'happy') ? R(2) : 0;
    px.ellipse(cx - bodyRx + R(1) - armSpread, armY, R(4), R(6), P.dark);
    px.ellipse(cx + bodyRx - R(1) + armSpread, armY, R(4), R(6), P.dark);

    drawScarf(px, cx, by - R(11), bodyRx, k, o.cos);

    // 耳朵
    px.circle(cx - R(11), hy - R(9), R(5), P.dark);
    px.circle(cx + R(11), hy - R(9), R(5), P.dark);
    px.circle(cx - R(11), hy - R(9), Math.max(1, R(2)), P.darkSh);
    px.circle(cx + R(11), hy - R(9), Math.max(1, R(2)), P.darkSh);

    // 头
    px.ellipse(cx, hy, headRx, headRy, P.fur);

    // 眼罩
    var exL = cx - R(6), exR = cx + R(6), ey = hy - R(1);
    px.ellipse(exL, ey, R(4), R(5), P.dark);
    px.ellipse(exL - R(2), ey + R(3), R(3), R(3), P.dark);
    px.ellipse(exR, ey, R(4), R(5), P.dark);
    px.ellipse(exR + R(2), ey + R(3), R(3), R(3), P.dark);

    drawEye(px, exL, ey, face, P, k, -1, t);
    drawEye(px, exR, ey, face, P, k, 1, t);

    // 鼻子 + 嘴
    px.roundRect(cx - R(2), hy + R(3), Math.max(3, R(4)), Math.max(2, R(3)), 1, P.nose);
    drawMouth(px, cx, hy + R(7), face, P, k, t);

    // 腮红
    if (face === 'happy' || face === 'love' || face === 'eat') {
      px.ellipse(cx - R(11), hy + R(4), Math.max(1, R(2)), Math.max(1, R(1)), P.blush);
      px.ellipse(cx + R(11), hy + R(4), Math.max(1, R(2)), Math.max(1, R(1)), P.blush);
    }

    drawCosmetics(px, cx, hy, headRx, headRy, k, o.cos, P);
    return { headY: hy, headRx: headRx, headRy: headRy };
  }

  /* ══════════ 小浣熊 ══════════ */
  function drawRed(px, cx, footY, k, o) {
    var R = mk(k), P = PAL.red, t = o.t || 0, face = o.face;
    var bob = o.bob || 0;
    var hy = footY - R(31) + bob + (face === 'sleep' ? R(3) : 0);
    var by = footY - R(13) + Math.round(bob * 0.4);
    var headRx = R(12), headRy = R(11);
    var bodyRx = R(11), bodyRy = R(11);
    var step = o.walk ? Math.sin(t * 9) : 0;
    var dir = o.flip ? -1 : 1;

    // 蓬松的环纹大尾巴：从屁股绕到身侧、尾尖向上翘（画在身体后面）
    var swing = Math.sin(t * 2.2) * R(2);
    var TAIL = [[-9, 7, 4.8], [-14, 5, 4.6], [-18, 1, 4.2], [-20, -4, 3.8],
                [-20, -9, 3.4], [-18, -14, 3], [-15, -18, 2.6]];
    for (var i = TAIL.length - 1; i >= 0; i--) {
      var seg = TAIL[i];
      px.ellipse(cx + dir * R(seg[0]), by + R(seg[1]) + swing * (i / 6),
                 Math.max(2, R(seg[2])), Math.max(2, R(seg[2])),
                 (i % 2 === 0) ? P.fur : P.dark);
    }

    // 脚
    px.ellipse(cx - R(6), footY - R(2) - Math.max(0, Math.round(step * 2)), R(4), R(3), P.dark);
    px.ellipse(cx + R(6), footY - R(2) - Math.max(0, Math.round(-step * 2)), R(4), R(3), P.dark);

    // 身体
    px.ellipse(cx, by, bodyRx, bodyRy, P.fur);
    px.ellipse(cx, by + R(5), R(7), R(5), P.dark);   // 深色胸腹

    // 手臂
    var armY = by - R(2) + (face === 'happy' ? -R(5) : 0) + (face === 'eat' ? -R(4) : 0);
    var armSpread = (face === 'happy') ? R(2) : 0;
    px.ellipse(cx - bodyRx + R(2) - armSpread, armY, R(3), R(5), P.dark);
    px.ellipse(cx + bodyRx - R(2) + armSpread, armY, R(3), R(5), P.dark);

    drawScarf(px, cx, by - R(11), bodyRx, k, o.cos);

    // 耳朵（又大又尖，内侧奶白，边缘白绒毛）
    var earY = hy - R(6);
    px.tri(cx - R(9), earY, R(6), R(12), P.furSh, -1);
    px.tri(cx + R(9), earY, R(6), R(12), P.furSh, -1);
    px.tri(cx - R(9), earY, R(5), R(10), P.fur, -1);
    px.tri(cx + R(9), earY, R(5), R(10), P.fur, -1);
    px.tri(cx - R(9), earY, Math.max(1, R(3)), Math.max(2, R(7)), P.cream, -1);
    px.tri(cx + R(9), earY, Math.max(1, R(3)), Math.max(2, R(7)), P.cream, -1);

    // 头
    px.ellipse(cx, hy, headRx, headRy, P.fur);
    // 奶白花纹：口鼻 + 眉斑 + 脸颊
    px.ellipse(cx, hy + R(6), R(7), R(4), P.cream);
    px.ellipse(cx - R(5), hy - R(5), R(3), Math.max(1, R(2)), P.cream);
    px.ellipse(cx + R(5), hy - R(5), R(3), Math.max(1, R(2)), P.cream);
    px.ellipse(cx - R(10), hy + R(1), Math.max(1, R(2)), Math.max(2, R(3)), P.cream);
    px.ellipse(cx + R(10), hy + R(1), Math.max(1, R(2)), Math.max(2, R(3)), P.cream);
    // 眼周深色 + 眼下泪痕
    px.ellipse(cx - R(5), hy - R(1), R(4), R(3), P.furSh);
    px.ellipse(cx + R(5), hy - R(1), R(4), R(3), P.furSh);
    px.rect(cx - R(6), hy + R(1), Math.max(1, R(2)), Math.max(2, R(3)), P.furSh);
    px.rect(cx + R(5), hy + R(1), Math.max(1, R(2)), Math.max(2, R(3)), P.furSh);

    var exL = cx - R(5), exR = cx + R(5), ey = hy - R(2);
    drawEye(px, exL, ey, face, P, k, -1, t);
    drawEye(px, exR, ey, face, P, k, 1, t);

    // 鼻子 + 嘴
    px.tri(cx, hy + R(3), Math.max(1, R(2)), Math.max(2, R(3)), P.nose, 1);
    drawMouth(px, cx, hy + R(6), face, P, k, t);

    if (face === 'happy' || face === 'love' || face === 'eat') {
      px.ellipse(cx - R(9), hy + R(3), Math.max(1, R(2)), Math.max(1, R(1)), P.blush);
      px.ellipse(cx + R(9), hy + R(3), Math.max(1, R(2)), Math.max(1, R(1)), P.blush);
    }

    drawCosmetics(px, cx, hy, headRx, headRy, k, o.cos, P);
    return { headY: hy, headRx: headRx, headRy: headRy };
  }

  /* ══════════ 宠物总入口 ══════════ */
  S.drawPet = function (px, cx, footY, o) {
    o = o || {};
    var k = o.k || 1;
    var R = mk(k);
    // 地面投影
    px.ellipse(cx, footY + R(1), R(13), Math.max(2, R(3)), o.shadow || '#00000022');

    var info = (o.species === 'red') ? drawRed(px, cx, footY, k, o) : drawGiant(px, cx, footY, k, o);

    // 脏兮兮
    if (o.dirty) {
      px.ellipse(cx - R(8), footY - R(16), Math.max(1, R(2)), Math.max(1, R(1)), '#9c8560');
      px.ellipse(cx + R(5), footY - R(10), Math.max(1, R(2)), Math.max(1, R(2)), '#9c8560');
      px.px(cx + R(9), info.headY + R(6), '#9c8560');
      px.px(cx + R(10), info.headY + R(7), '#9c8560');
    }
    // 生病：额头贴布 + 汗滴
    if (o.sick) {
      px.rect(cx - R(9), info.headY - R(8), Math.max(3, R(7)), Math.max(2, R(3)), '#f4efe4');
      px.rect(cx - R(7), info.headY - R(8), 1, Math.max(2, R(3)), '#e2604f');
      px.rect(cx - R(9), info.headY - R(7), Math.max(3, R(7)), 1, '#e2604f');
      px.ellipse(cx + R(13), info.headY - R(6), 1, 2, '#8fd6ff');
    }
    return info;
  };

  /* ══════════ 道具 ══════════ */
  S.drawItem = function (px, id, cx, cy, k) {
    k = k || 1;
    var R = mk(k);
    switch (id) {
      case 'bamboo': // 竹笋
        px.tri(cx, cy + R(7), R(4), R(12), '#eee5b4', -1);
        for (var bb = 0; bb < 3; bb++) {
          var byy = cy + R(4) - bb * R(4);
          px.rect(cx - R(4) + bb, byy, R(8) - bb * 2, 1, '#c9bb85');
        }
        px.tri(cx - R(3), cy - R(4), R(3), R(6), '#6fbf52', -1);
        px.tri(cx + R(3), cy - R(3), R(3), R(5), '#57a83f', -1);
        px.rect(cx - R(4), cy + R(6), R(8), Math.max(1, R(2)), '#d8cb96');
        break;
      case 'apple':
        px.ellipse(cx, cy + R(1), R(6), R(6), '#e2503f');
        px.ellipse(cx - R(2), cy - R(1), R(2), R(2), '#f2887a');
        px.rect(cx, cy - R(7), 1, R(3), '#7a4a26');
        px.tri(cx + R(3), cy - R(6), R(3), R(3), '#5fae43', 1);
        break;
      case 'berry':
        px.circle(cx - R(3), cy + R(2), R(3), '#8e5bd0');
        px.circle(cx + R(3), cy + R(2), R(3), '#a06ee0');
        px.circle(cx, cy - R(2), R(3), '#b985ee');
        px.px(cx - R(1), cy - R(3), '#e6d0ff');
        px.tri(cx, cy - R(5), R(3), R(3), '#5fae43', 1);
        break;
      case 'cake':
        px.roundRect(cx - R(7), cy - R(1), R(14), R(8), 1, '#f0c987');
        px.rect(cx - R(7), cy + R(2), R(14), Math.max(1, R(2)), '#d8a25e');
        px.roundRect(cx - R(6), cy - R(5), R(12), R(5), 1, '#fff0d0');
        px.ellipse(cx, cy - R(6), R(2), R(2), '#e2503f');
        px.px(cx - R(4), cy - R(4), '#ffc94a');
        px.px(cx + R(4), cy - R(4), '#ffc94a');
        break;
      case 'medicine':
        px.roundRect(cx - R(6), cy - R(3), R(12), R(7), 2, '#8ed07a');
        px.rect(cx - R(6), cy - R(3), R(6), R(7), '#f4f1e6');
        px.rect(cx - R(4), cy - R(1), R(3), 1, '#d3534a');
        px.rect(cx - R(3), cy - R(2), 1, R(3), '#d3534a');
        break;
      case 'coin':
        px.circle(cx, cy, R(5), '#ffc94a');
        px.circle(cx, cy, R(3), '#e0a01e');
        px.rect(cx - 1, cy - R(3), 2, R(6), '#fff0b8');
        break;
      case 'rock':
        px.ellipse(cx, cy + R(1), R(6), R(4), '#8b8377');
        px.ellipse(cx - R(1), cy - R(1), R(4), R(3), '#a49b8d');
        px.px(cx + R(2), cy + R(1), '#6f685e');
        break;
      case 'ball':
        px.circle(cx, cy, R(5), '#e2604f');
        px.arc(cx, cy - R(2), R(4), R(2), 1, '#fff3e0');
        px.arc(cx, cy + R(3), R(4), R(2), -1, '#fff3e0');
        px.px(cx - R(2), cy - R(3), '#ffd9d0');
        break;
      case 'heart':
        px.rect(cx - R(3), cy - R(2), R(2), R(2), '#f4657f');
        px.rect(cx + R(1), cy - R(2), R(2), R(2), '#f4657f');
        px.rect(cx - R(3), cy, R(6), R(2), '#f4657f');
        px.tri(cx, cy + R(4), R(3), R(3), '#f4657f', -1);
        px.px(cx - R(2), cy - R(1), '#ffc0cd');
        break;
      case 'star':
        px.rect(cx - 1, cy - R(4), 2, R(8), '#ffe07a');
        px.rect(cx - R(4), cy - 1, R(8), 2, '#ffe07a');
        px.px(cx, cy, '#fff6c9');
        break;
      case 'bowl':
        for (var bw = 0; bw <= R(7); bw++) {
          var half2 = Math.round(R(10) * Math.sqrt(Math.max(0, 1 - Math.pow(bw / R(9), 2))));
          px.rect(cx - half2, cy + bw, half2 * 2 + 1, 1, bw < R(2) ? '#8a6a45' : '#c98f4a');
        }
        px.ellipse(cx, cy, R(10), Math.max(1, R(2)), '#dbb27a');
        px.ellipse(cx, cy, R(8), Math.max(1, R(1)), '#8a6a45');
        px.rect(cx - R(3), cy + R(7), R(6), Math.max(1, R(2)), '#a97844');
        break;
      default:
        px.rect(cx - R(4), cy - R(4), R(8), R(8), '#cccccc');
    }
  };

  /* ══════════ 粒子 ══════════ */
  S.drawParticle = function (px, p) {
    var x = Math.round(p.x), y = Math.round(p.y);
    switch (p.type) {
      case 'heart':
        px.rect(x - 2, y - 1, 2, 2, p.color || '#f4657f');
        px.rect(x + 1, y - 1, 2, 2, p.color || '#f4657f');
        px.rect(x - 2, y + 1, 5, 1, p.color || '#f4657f');
        px.rect(x - 1, y + 2, 3, 1, p.color || '#f4657f');
        px.px(x, y + 3, p.color || '#f4657f');
        break;
      case 'star':
        px.px(x, y - 1, '#fff3b0'); px.px(x, y + 1, '#fff3b0');
        px.px(x - 1, y, '#fff3b0'); px.px(x + 1, y, '#fff3b0');
        px.px(x, y, '#ffffff');
        break;
      case 'zzz':
        px.rect(x - 2, y - 2, 5, 1, '#bcd8ff');
        px.rect(x - 2, y + 2, 5, 1, '#bcd8ff');
        px.line(x + 2, y - 1, x - 1, y + 1, '#bcd8ff');
        break;
      case 'bubble':
        px.circle(x, y, 2, 'rgba(0,0,0,0)');
        px.arc(x, y - 2, 2, 1, -1, '#dff3ff');
        px.arc(x, y + 2, 2, 1, 1, '#dff3ff');
        px.px(x - 2, y, '#dff3ff'); px.px(x + 2, y, '#dff3ff');
        px.px(x - 1, y - 1, '#ffffff');
        break;
      case 'crumb':
        px.px(x, y, p.color || '#c9a86a');
        break;
      case 'note':
        px.rect(x, y - 4, 1, 5, '#ffd9f0');
        px.rect(x - 2, y, 3, 2, '#ffd9f0');
        px.rect(x + 1, y - 4, 2, 1, '#ffd9f0');
        break;
      case 'coin':
        px.circle(x, y, 2, '#ffc94a');
        px.px(x, y, '#fff0b8');
        break;
      case 'sweat':
        px.ellipse(x, y, 1, 2, '#8fd6ff');
        px.px(x, y - 2, '#cdeeff');
        break;
      case 'confetti':
        px.rect(x, y, 2, 2, p.color || '#ffd166');
        break;
      case 'dust':
        px.px(x, y, '#d9cbb4');
        px.px(x + 1, y, '#d9cbb4');
        break;
    }
  };

  /* ══════════ 天空（窗外） ══════════ */
  function skyPalette(hour) {
    if (hour >= 5 && hour < 7) return { top: '#f7b27a', mid: '#ffd9a8', bot: '#ffeccd', sun: '#fff0a8', sunY: 0.7, stars: 0 };
    if (hour >= 7 && hour < 17) return { top: '#5fb3e6', mid: '#8fcdf0', bot: '#d3edfb', sun: '#fff5b8', sunY: 0.24, stars: 0 };
    if (hour >= 17 && hour < 19) return { top: '#e0705f', mid: '#f6a26a', bot: '#ffd7a0', sun: '#ffdb7a', sunY: 0.74, stars: 0 };
    return { top: '#141d3d', mid: '#233260', bot: '#3a4c86', moon: '#fff6d0', stars: 1 };
  }

  /* ══════════ 房间 ══════════ */
  /* 场景高度是可变的（手机竖屏更高），所有陈设都从地板往上算 */
  S.roomLayout = function (h) {
    var floorY = h - 32;
    return {
      floorY: floorY,
      footY: floorY + 20,                                   // 宠物站立的基准线
      winY: Math.max(6, floorY - 76),                       // 窗户上沿
      picY: Math.max(8, floorY - 74),                       // 挂画上沿
      lampY: Math.max(6, Math.min(76, floorY - 82)),        // 灯罩上沿
      tall: floorY > 104                                    // 高房间：顶部加一串小彩旗
    };
  };

  S.drawRoom = function (px, o) {
    var W = px.w, H = px.h;
    var hour = o.hour;
    var L = S.roomLayout(H);
    var floorY = L.floorY;

    // 墙
    px.rect(0, 0, W, floorY, '#efd9b0');
    for (var x = 0; x < W; x += 8) px.rect(x, 0, 1, floorY, '#e7cda0');
    px.rect(0, 0, W, 3, '#e2c493');

    // 踢脚线
    px.rect(0, floorY - 5, W, 5, '#8d6a45');
    px.rect(0, floorY - 5, W, 1, '#a5815a');

    // 地板
    px.rect(0, floorY, W, H - floorY, '#c08d54');
    for (var y = floorY; y < H; y += 7) px.rect(0, y, W, 1, '#a97844');
    for (var i = 0; i < 9; i++) {
      var px0 = (i * 23 + 9) % W;
      px.rect(px0, floorY + ((i % 4) * 7), 1, 7, '#a97844');
    }

    // ── 高房间：顶上挂一串竹叶小旗 ──
    if (L.tall) {
      px.line(0, 5, W, 9, '#8d6a45');
      for (var f = 0; f < 11; f++) {
        var fx = 8 + f * 15;
        var fy = 6 + Math.round(fx / W * 4);
        px.tri(fx, fy, 4, 7, ['#8fd36e', '#f5a3ae', '#ffd9a0'][f % 3], 1);
      }
    }

    // ── 窗户 ──
    var wx = 100, wy = L.winY, ww = 46, wh = 42;
    var sky = skyPalette(hour);
    px.rect(wx, wy, ww, wh, sky.top);
    px.rect(wx, wy + Math.round(wh * 0.35), ww, Math.round(wh * 0.35), sky.mid);
    px.rect(wx, wy + Math.round(wh * 0.7), ww, wh - Math.round(wh * 0.7), sky.bot);

    if (sky.stars) {
      var st = [[8, 6], [17, 12], [30, 5], [38, 16], [24, 20], [12, 22], [41, 8]];
      for (var s = 0; s < st.length; s++) {
        var tw = (Math.sin(o.t * 2 + s) > -0.4) ? '#ffffff' : '#c8d6ff';
        px.px(wx + st[s][0], wy + st[s][1], tw);
      }
      px.circle(wx + 34, wy + 11, 6, sky.moon);
      px.circle(wx + 30, wy + 9, 5, sky.top);
      px.px(wx + 36, wy + 13, '#e8dfb0');
    } else {
      var sunX = wx + 12 + Math.round(Math.sin(o.t * 0.05) * 2);
      px.circle(sunX, wy + Math.round(wh * sky.sunY), 5, sky.sun);
      // 云
      var cx1 = wx + 6 + Math.round((o.t * 2) % (ww + 26)) - 13;
      px.ellipse(cx1, wy + 12, 7, 3, '#ffffff');
      px.ellipse(cx1 + 5, wy + 11, 5, 3, '#ffffff');
      var cx2 = wx + 30 - Math.round((o.t * 1.3) % (ww + 26)) + 13;
      px.ellipse(cx2, wy + 26, 6, 2, '#f4fbff');
    }

    // 远处竹林剪影
    for (var b = 0; b < 6; b++) {
      var bx = wx + 3 + b * 8;
      var bh = 10 + (b % 3) * 4;
      var col = sky.stars ? '#1b2a4a' : '#4e8a4a';
      px.rect(bx, wy + wh - bh, 2, bh, col);
      px.tri(bx + 2, wy + wh - bh + 3, 3, 4, col, -1);
    }

    // 窗框
    px.frame(wx - 2, wy - 2, ww + 4, wh + 4, '#8d6a45');
    px.frame(wx - 3, wy - 3, ww + 6, wh + 6, '#6f5133');
    px.rect(wx + Math.floor(ww / 2) - 1, wy, 2, wh, '#8d6a45');
    px.rect(wx, wy + Math.floor(wh / 2) - 1, ww, 2, '#8d6a45');
    px.rect(wx - 5, wy + wh + 2, ww + 10, 3, '#8d6a45');

    // ── 墙上的画 ──
    var py = L.picY;
    px.rect(16, py, 30, 24, '#6f5133');
    px.rect(18, py + 2, 26, 20, '#dff0e4');
    px.rect(18, py + 16, 26, 6, '#bfe0c6');
    px.rect(24, py + 6, 2, 12, '#5fa049');
    px.tri(26, py + 8, 3, 4, '#7dc45f', -1);
    px.tri(23, py + 12, 3, 4, '#7dc45f', -1);
    px.rect(34, py + 9, 2, 9, '#4d8c3c');
    px.tri(36, py + 11, 3, 3, '#6fb352', -1);
    px.circle(39, py + 6, 2, '#ffd9e4');

    // ── 吊灯（房间越高，灯绳越长） ──
    var ly = L.lampY;
    px.rect(72, 0, 1, ly, '#6f5133');
    px.roundRect(66, ly, 13, 9, 2, o.lampOn ? '#ffdf8a' : '#e0c48a');
    px.rect(66, ly + 4, 13, 1, '#d9a95e');
    px.rect(70, ly + 9, 5, 2, '#c98f4a');
    if (o.lampOn) px.veilEllipse(72, ly + 10, 16, 10, '#fff2b0', 0.18);

    // ── 竹子盆栽 ──
    var potY = floorY + 8;
    px.roundRect(8, potY, 18, 12, 2, '#b5643f');
    px.rect(8, potY, 18, 3, '#cf7a51');
    px.rect(14, potY - 22, 2, 22, '#5fa049');
    px.rect(19, potY - 16, 2, 16, '#4d8c3c');
    px.rect(14, potY - 16, 2, 1, '#3f7a30');
    px.rect(14, potY - 9, 2, 1, '#3f7a30');
    px.tri(17, potY - 20, 4, 5, '#7dc45f', -1);
    px.tri(12, potY - 17, 4, 5, '#6fb352', -1);
    px.tri(22, potY - 14, 4, 4, '#7dc45f', -1);
    px.tri(17, potY - 12, 3, 4, '#5fa049', -1);

    // ── 地毯 ──
    var rugY = L.footY;
    px.ellipse(80, rugY, 36, 9, '#d9635a');
    px.ellipse(80, rugY, 30, 7, '#e8837a');
    px.ellipse(80, rugY, 24, 5, '#d9635a');
    px.ellipse(80, rugY, 12, 3, '#f3ada6');

    // ── 食盆 ──
    S.drawItem(px, 'bowl', 133, floorY + 12, 1);
    if (o.bowlFull) {
      px.ellipse(133, floorY + 11, 7, 2, '#eee5b4');
      px.tri(130, floorY + 11, 2, 5, '#7dc45f', -1);
      px.tri(136, floorY + 10, 2, 4, '#6fb352', -1);
      px.tri(133, floorY + 12, 2, 4, '#a0d98a', -1);
    }

    // ── 玩具球 ──
    S.drawItem(px, 'ball', 40, floorY + 16, 1);

    // 墙上的小碎花
    px.px(60, floorY - 48, '#e8c9a0'); px.px(61, floorY - 47, '#e8c9a0');
    px.px(150, floorY - 28, '#e8c9a0'); px.px(151, floorY - 27, '#e8c9a0');
  };

  /* 夜色 / 睡眠遮罩 */
  S.drawNight = function (px, alpha, lampOn) {
    if (alpha <= 0.01) return;
    px.veil(0, 0, px.w, px.h, '#101c46', alpha);
    if (lampOn) {
      var ly = S.roomLayout(px.h).lampY + 10;
      px.veilEllipse(72, ly + 2, 20, 13, '#ffe9a0', 0.10 + alpha * 0.16);
      px.veilEllipse(72, ly + 24, 30, 26, '#ffe9a0', 0.05 + alpha * 0.08);
      px.veilEllipse(72, ly + 54, 40, 36, '#ffe9a0', 0.03 + alpha * 0.05);
    }
  };

  /* ══════════ 界面用的像素小图标（16×16，不用 emoji） ══════════ */
  var UI_ICONS = {
    feed: function (p) {                    // 碗里插着一根竹笋
      p.tri(8, 9, 2, 6, '#eee5b4', -1);
      p.rect(7, 6, 3, 1, '#c9bb85');
      p.tri(5, 6, 2, 3, '#6fbf52', -1);
      p.tri(11, 5, 2, 3, '#57a83f', -1);
      for (var i = 0; i <= 4; i++) {
        var half = Math.round(6 * Math.sqrt(Math.max(0, 1 - Math.pow(i / 5.5, 2))));
        p.rect(8 - half, 9 + i, half * 2 + 1, 1, i < 1 ? '#8a6a45' : '#c98f4a');
      }
      p.ellipse(8, 9, 6, 1, '#dbb27a');
    },
    play: function (p) {                    // 玩具球
      p.circle(8, 9, 5, '#e2604f');
      p.arc(8, 6, 4, 2, 1, '#fff3e0');
      p.arc(8, 12, 4, 2, -1, '#fff3e0');
      p.px(6, 6, '#ffd9d0');
      p.px(13, 2, '#ffe07a'); p.px(12, 3, '#ffe07a'); p.px(14, 3, '#ffe07a'); p.px(13, 4, '#ffe07a');
    },
    bath: function (p) {                    // 浴盆 + 泡泡
      p.circle(4, 4, 1, '#bfe4f5');
      p.circle(8, 2, 2, '#dff3ff'); p.px(7, 1, '#ffffff');
      p.circle(12, 4, 1, '#bfe4f5');
      p.roundRect(1, 8, 14, 6, 2, '#e8f4fb');
      p.rect(2, 10, 12, 4, '#9fd4ee');
      p.rect(1, 8, 14, 2, '#ffffff');
      p.rect(2, 14, 2, 2, '#c9c2b4');
      p.rect(12, 14, 2, 2, '#c9c2b4');
    },
    sleep: function (p) {                   // 月牙（逐行算出来，不依赖合成模式）
      var cx = 9, cy = 9, R = 6.5, icx = 5, icy = 6, ir = 5.6;
      for (var y = -7; y <= 7; y++) {
        var yy = cy + y;
        if (Math.abs(y) > R) continue;
        var ho = R * Math.sqrt(Math.max(0, 1 - (y * y) / (R * R)));
        var left = Math.round(cx - ho), right = Math.round(cx + ho);
        var dy = yy - icy;
        var start = left;
        if (Math.abs(dy) < ir) start = Math.max(left, Math.round(icx + ir * Math.sqrt(1 - (dy * dy) / (ir * ir))) + 1);
        if (start <= right) p.rect(start, yy, right - start + 1, 1, '#ffe2a0');
      }
      p.px(13, 2, '#fff3b0'); p.px(12, 3, '#fff3b0'); p.px(14, 3, '#fff3b0'); p.px(13, 4, '#fff3b0');
      p.px(3, 13, '#fff3b0');
    },
    wake: function (p) {                    // 太阳
      p.circle(8, 8, 4, '#ffd34e');
      p.circle(8, 8, 2, '#ffe89a');
      var d = [[8, 1], [8, 15], [1, 8], [15, 8], [3, 3], [13, 3], [3, 13], [13, 13]];
      for (var i = 0; i < d.length; i++) p.px(d[i][0], d[i][1], '#ffb84a');
      p.rect(8, 2, 1, 1, '#ffb84a');
    },
    shop: function (p) {                    // 带条纹雨棚的小店
      p.rect(1, 2, 14, 1, '#8d6a45');
      for (var s = 0; s < 7; s++) p.rect(1 + s * 2, 3, 2, 3, s % 2 ? '#fff8ea' : '#e2604f');
      p.rect(2, 6, 12, 9, '#d9b98a');
      p.rect(2, 6, 12, 1, '#8d6a45');
      p.rect(5, 9, 6, 6, '#8d6a45');
      p.rect(6, 10, 4, 5, '#5f4530');
      p.px(9, 12, '#ffc94a');
    },
    dress: function (p) {                   // 蝴蝶结
      for (var i = 0; i < 5; i++) {
        var half = 5 - i;
        p.rect(1 + i, 8 - half, 1, half * 2, '#f07a92');
        p.rect(14 - i, 8 - half, 1, half * 2, '#f07a92');
      }
      p.rect(1, 4, 2, 2, '#ff9ab2');
      p.roundRect(5, 5, 6, 6, 1, '#ff9ab2');
      p.ellipse(8, 8, 2, 2, '#e35f80');
      p.px(6, 6, '#ffd0dc');
    },
    medal: function (p) {                   // 奖章
      p.rect(5, 1, 2, 5, '#e2604f');
      p.rect(9, 1, 2, 5, '#6fb3d9');
      p.circle(8, 10, 4, '#ffc94a');
      p.circle(8, 10, 2, '#e0a01e');
      p.px(6, 8, '#fff6c9');
    },
    more: function (p) {                    // 齿轮
      p.rect(6, 0, 4, 4, '#8d7a63');
      p.rect(6, 12, 4, 4, '#8d7a63');
      p.rect(0, 6, 4, 4, '#8d7a63');
      p.rect(12, 6, 4, 4, '#8d7a63');
      p.circle(8, 8, 6, '#8d7a63');
      p.circle(8, 8, 4, '#c2ab88');
      p.circle(8, 8, 1, '#6b5c48');
      p.px(5, 5, '#d9c8a8');
    },
    game_catch: function (p) {              // 掉落中的竹笋
      p.rect(1, 2, 2, 1, '#a8c8dd');
      p.rect(13, 4, 2, 1, '#a8c8dd');
      p.rect(2, 7, 2, 1, '#a8c8dd');
      p.tri(8, 14, 4, 12, '#eee5b4', -1);
      p.rect(5, 11, 7, 1, '#c9bb85');
      p.rect(6, 8, 5, 1, '#c9bb85');
      p.tri(4, 8, 2, 3, '#6fbf52', -1);
      p.tri(12, 7, 2, 3, '#57a83f', -1);
    },
    game_run: function (p) {                // 跳过障碍
      p.rect(0, 4, 3, 1, '#a8c8dd');
      p.rect(1, 7, 3, 1, '#a8c8dd');
      var arc = [[3, 11], [4, 8], [6, 6], [8, 5], [10, 6], [11, 8]];
      for (var i = 0; i < arc.length; i++) p.px(arc[i][0], arc[i][1], '#6cbf5a');
      p.ellipse(11, 13, 3, 2, '#8b8377');
      p.ellipse(10, 12, 2, 1, '#a49b8d');
      p.rect(0, 15, 16, 1, '#7fbf5a');
    },
    game_memory: function (p) {             // 灯笼
      p.rect(8, 0, 1, 3, '#6b5236');
      p.rect(4, 3, 8, 1, '#c9a34a');
      p.roundRect(3, 4, 10, 8, 3, '#e2604f');
      p.rect(3, 7, 10, 1, '#ff8a7a');
      p.rect(4, 12, 8, 1, '#c9a34a');
      p.rect(7, 13, 2, 3, '#e0c05a');
    },
    day: function (p) {                     // 日历
      p.rect(1, 3, 14, 12, '#fff8ea');
      p.rect(1, 3, 14, 4, '#6cbf5a');
      p.rect(4, 1, 2, 3, '#8d6a45');
      p.rect(10, 1, 2, 3, '#8d6a45');
      p.rect(3, 9, 3, 2, '#c2b7a6');
      p.rect(7, 9, 3, 2, '#e2604f');
      p.rect(11, 9, 3, 2, '#c2b7a6');
      p.rect(3, 12, 3, 2, '#c2b7a6');
      p.rect(7, 12, 3, 2, '#c2b7a6');
    },
    sound_on: function (p) {                // 小喇叭
      p.rect(2, 6, 3, 4, '#5f4530');
      for (var x = 5; x <= 10; x++) p.rect(x, 8 - (x - 4), 1, (x - 4) * 2, '#5f4530');
      p.rect(12, 6, 1, 4, '#6cbf5a');
      p.rect(14, 4, 1, 8, '#6cbf5a');
    },
    sound_off: function (p) {               // 静音
      p.rect(2, 6, 3, 4, '#5f4530');
      for (var x2 = 5; x2 <= 10; x2++) p.rect(x2, 8 - (x2 - 4), 1, (x2 - 4) * 2, '#5f4530');
      p.line(12, 5, 15, 10, '#c9453a');
      p.line(15, 5, 12, 10, '#c9453a');
    }
  };

  /* 统一的图标入口：界面图标 → 装扮图标 → 道具图标 */
  S.drawIcon = function (px, id, cx, cy) {
    if (UI_ICONS[id]) { UI_ICONS[id](px); return; }
    if (COSMETIC_ICON[id]) { COSMETIC_ICON[id](px); return; }
    S.drawItem(px, id, cx, cy, 1);
  };

  /* 给 DOM 用：返回一个透明底的图标画布 */
  S.makeIcon = function (id, size, species) {
    var logical = UI_ICONS[id] ? 16 : 24;
    var cv = document.createElement('canvas');
    var p = new global.Px(cv, logical, logical, { alpha: true });
    p.clear();
    if (id === 'petHead') S.drawPetHead(p, 12, 15, species, 0.62);
    else S.drawIcon(p, id, logical / 2, logical / 2);
    cv.style.width = size + 'px';
    cv.style.height = size + 'px';
    return cv;
  };

  var COSMETIC_ICON = {
    hat_leaf: function (p) {
      p.ellipse(12, 15, 10, 3, '#5aa544');
      p.tri(12, 14, 8, 9, '#77c95d', -1);
      p.line(8, 10, 15, 8, '#4d9138');
    },
    bow: function (p) {
      p.tri(6, 12, 4, 5, '#f77d99', 1);
      p.tri(18, 12, 4, 5, '#f77d99', 1);
      p.rect(6, 10, 12, 6, '#ff9ab2');
      p.ellipse(12, 13, 3, 3, '#e35f80');
    },
    flower: function (p) {
      p.ellipse(12, 13, 3, 3, '#ffd6e8');
      p.ellipse(6, 15, 3, 3, '#fff0a8');
      p.ellipse(18, 15, 3, 3, '#d8f0ff');
      p.px(12, 13, '#f0b429'); p.px(6, 15, '#f0b429'); p.px(18, 15, '#f0b429');
    },
    crown: function (p) {
      p.rect(4, 13, 16, 5, '#ffc94a');
      p.tri(6, 13, 2, 5, '#ffdb7a', -1);
      p.tri(12, 13, 3, 8, '#ffdb7a', -1);
      p.tri(18, 13, 2, 5, '#ffdb7a', -1);
      p.px(12, 5, '#fff6c9');
    },
    glasses: function (p) {
      p.rect(2, 10, 20, 6, '#26242c');
      p.rect(4, 11, 5, 3, '#5b6a80');
      p.rect(15, 11, 5, 3, '#5b6a80');
    },
    scarf: function (p) {
      p.roundRect(3, 8, 18, 6, 1, '#d94f45');
      p.rect(3, 9, 18, 1, '#ef7268');
      p.rect(14, 13, 5, 8, '#c93f38');
      p.rect(14, 20, 5, 1, '#8f2a26');
    }
  };

  /* 只画一个头，用于图标 / 选宠 */
  S.drawPetHead = function (px, cx, cy, species, k) {
    var R = mk(k);
    var o = { species: species, k: k, face: 'happy', t: 0 };
    if (species === 'red') {
      var P = PAL.red;
      px.tri(cx - R(10), cy - R(6), R(5), R(9), P.fur, -1);
      px.tri(cx + R(10), cy - R(6), R(5), R(9), P.fur, -1);
      px.tri(cx - R(10), cy - R(6), Math.max(1, R(3)), Math.max(2, R(6)), P.cream, -1);
      px.tri(cx + R(10), cy - R(6), Math.max(1, R(3)), Math.max(2, R(6)), P.cream, -1);
      px.ellipse(cx, cy, R(13), R(11), P.fur);
      px.ellipse(cx, cy + R(3), R(11), R(7), P.cream);
      px.ellipse(cx - R(6), cy - R(4), R(4), R(3), P.cream);
      px.ellipse(cx + R(6), cy - R(4), R(4), R(3), P.cream);
      px.rect(cx - R(8), cy - R(1), Math.max(1, R(2)), Math.max(2, R(5)), P.furSh);
      px.rect(cx + R(7), cy - R(1), Math.max(1, R(2)), Math.max(2, R(5)), P.furSh);
      drawEye(px, cx - R(5), cy - R(2), 'idle', P, k, -1, 0);
      drawEye(px, cx + R(5), cy - R(2), 'idle', P, k, 1, 0);
      px.tri(cx, cy + R(3), Math.max(1, R(2)), Math.max(2, R(3)), P.nose, 1);
      drawMouth(px, cx, cy + R(6), 'idle', P, k, 0);
      px.ellipse(cx - R(9), cy + R(3), Math.max(1, R(2)), 1, P.blush);
      px.ellipse(cx + R(9), cy + R(3), Math.max(1, R(2)), 1, P.blush);
    } else {
      var G = PAL.giant;
      px.circle(cx - R(11), cy - R(9), R(5), G.dark);
      px.circle(cx + R(11), cy - R(9), R(5), G.dark);
      px.circle(cx - R(11), cy - R(9), Math.max(1, R(2)), G.darkSh);
      px.circle(cx + R(11), cy - R(9), Math.max(1, R(2)), G.darkSh);
      px.ellipse(cx, cy, R(14), R(12), G.fur);
      var exL = cx - R(6), exR = cx + R(6), ey = cy - R(1);
      px.ellipse(exL, ey, R(4), R(5), G.dark);
      px.ellipse(exL - R(2), ey + R(3), R(3), R(3), G.dark);
      px.ellipse(exR, ey, R(4), R(5), G.dark);
      px.ellipse(exR + R(2), ey + R(3), R(3), R(3), G.dark);
      drawEye(px, exL, ey, 'idle', G, k, -1, 0);
      drawEye(px, exR, ey, 'idle', G, k, 1, 0);
      px.roundRect(cx - R(2), cy + R(3), Math.max(3, R(4)), Math.max(2, R(3)), 1, G.nose);
      drawMouth(px, cx, cy + R(7), 'idle', G, k, 0);
      px.ellipse(cx - R(11), cy + R(4), Math.max(1, R(2)), 1, G.blush);
      px.ellipse(cx + R(11), cy + R(4), Math.max(1, R(2)), 1, G.blush);
    }
    return o;
  };

  global.Sprites = S;
})(window);
