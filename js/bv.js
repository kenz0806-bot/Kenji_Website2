(function () {
  var root = document.documentElement, NS = 'http://www.w3.org/2000/svg';
  var calm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  var PAL = {
    lite: { g0: '#1b2955', g1: '#111b3d', fig: '#c08b27', figL: '#d9a443', ivo: '#f1e8d8', blu: '#3a4c92', shu: '#dd675c',
            tLit: '#f7f0e3', tSh: '#6f7086', oLit: '#e7b552', oSh: '#6a4d23', rimBase: '#1a2652', rim: '#f2d59b' },
    dark: { g0: '#d8d3c9', g1: '#c9c3b8', fig: '#a3741c', figL: '#b8862a', ivo: '#f7f3ec', blu: '#16224a', shu: '#922822',
            tLit: '#fbf8f2', tSh: '#9c968d', oLit: '#c99a3e', oSh: '#6b5226', rimBase: '#c6c0b4', rim: '#fffdf8' }
  };

  var WORKS = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'C1', 'C1M', 'C2', 'C2M', 'C3', 'C4', 'C5'];
  var MOTION_C = { delay: 1300, dur: 1600 };
  var LIGHT_END = norm([-0.5, -0.62, 0.6]);
  var LIGHT_BEHIND = norm([-0.55, -0.68, -0.48]);
  var MOTION = { delay: 1000, dur: 2200 };

  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  function tone() { var t = root.getAttribute('data-tone'); return (t === 'paper' || t === 'light') ? 'lite' : 'dark'; }
  function hex(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function mix(a, b, t) { a = hex(a); b = hex(b); return 'rgb(' + a.map(function (x, i) { return Math.round(x + (b[i] - x) * t); }).join(',') + ')'; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function textRects(dup) {
    var b = dup.getBoundingClientRect(), out = [];
    Array.prototype.forEach.call(dup.childNodes, function (n) {
      if (n.nodeName && n.nodeName.toLowerCase() === 'svg') return;
      var r = document.createRange(); r.selectNodeContents(n.nodeType === 3 ? n.parentNode : n);
      if (n.nodeType === 3) { r = document.createRange(); r.selectNode(n); }
      Array.prototype.forEach.call(r.getClientRects(), function (q) { if (q.width > 1 && q.height > 1) out.push({ x1: q.left - b.left, y1: q.top - b.top, x2: q.right - b.left, y2: q.bottom - b.top + q.height * 0.16 }); });
    });
    return out;
  }
  function dist(x, y, q) { var dx = Math.max(q.x1 - x, 0, x - q.x2), dy = Math.max(q.y1 - y, 0, y - q.y2); return Math.hypot(dx, dy); }
  function maxR(x, y, rects, gap) { var m = 1e9; rects.forEach(function (q) { m = Math.min(m, dist(x, y, q) - gap); }); return m; }

  function shadedRings(defs, g, id, cx, cy, r0, r1, n, normalAt) {
    var list = [], dr = (r1 - r0) / n;
    for (var i = 0; i < n; i++) {
      var r = r0 + dr * (i + 0.5), nc = normalAt(r), gid = id + i;
      var lg = document.createElementNS(NS, 'linearGradient'); lg.setAttribute('id', gid); lg.setAttribute('gradientUnits', 'userSpaceOnUse');
      var stops = [];
      for (var k = 0; k <= 8; k++) { var st = document.createElementNS(NS, 'stop'); st.setAttribute('offset', k / 8); lg.appendChild(st); stops.push(st); }
      defs.appendChild(lg);
      var c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', cx); c.setAttribute('cy', cy); c.setAttribute('r', Math.max(r, 0.01));
      c.setAttribute('fill', 'none'); c.setAttribute('stroke', 'url(#' + gid + ')'); c.setAttribute('stroke-width', dr + 0.7);
      g.appendChild(c);
      list.push({ r: r, s: nc[0], c: nc[1], lg: lg, stops: stops });
    }
    return { list: list, cx: cx, cy: cy };
  }

  function paint(obj, L, colorAt, wrap) {
    wrap = wrap || 0;
    var lxy = Math.hypot(L[0], L[1]) || 1e-6, ux = L[0] / lxy, uy = L[1] / lxy;
    obj.list.forEach(function (o) {
      o.lg.setAttribute('x1', obj.cx - o.r * ux); o.lg.setAttribute('y1', obj.cy - o.r * uy);
      o.lg.setAttribute('x2', obj.cx + o.r * ux); o.lg.setAttribute('y2', obj.cy + o.r * uy);
      o.stops.forEach(function (st, k) { var p = k / 4 - 1, I = o.c * L[2] + o.s * lxy * p; st.setAttribute('stop-color', colorAt(Math.max(0, Math.min(1, (I + wrap) / (1 + wrap))))); });
    });
  }
  function torusNormal(R, rho) { return function (r) { var s = Math.max(-1, Math.min(1, (r - R) / rho)); return [s, Math.sqrt(1 - s * s)]; }; }
  function sphereNormal(R) { return function (r) { var s = Math.min(1, r / R); return [s, Math.sqrt(1 - s * s)]; }; }

  function fitCircle(W, H, rects, gap, fx, fy, cap) {
    var R = Math.min(H, W) * 0.5, cx, cy;
    for (var i = 0; i < 12; i++) { cx = fx(R); cy = fy(R); R = Math.min(cap, Math.max(20, maxR(cx, cy, rects, gap))); }
    return { cx: cx, cy: cy, R: R };
  }

  var state = null, inAt = -1e9;
  function build() {
    var v = root.getAttribute('data-bv') || '0', dup = document.querySelector('.simple-l .ex-dup');
    var old = document.querySelector('.bv-art'); if (old) old.remove();
    if (state && state.anim) { try { state.anim.cancel(); } catch (e) {} }
    if (state && state.mo) state.mo.disconnect();
    state = null;
    if (WORKS.indexOf(v) < 0 || !dup) return;
    var W = dup.clientWidth, H = dup.clientHeight; if (!W || !H) return;
    var P = PAL[tone()], rects = textRects(dup), gap = Math.max(22, W * 0.03);
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'bv-art'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('preserveAspectRatio', 'none');
    var defs = document.createElementNS(NS, 'defs'); svg.appendChild(defs);

    defs.insertAdjacentHTML('beforeend', '<linearGradient id="bvG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + P.g0 + '"/><stop offset="1" stop-color="' + P.g1 + '"/></linearGradient>');
    svg.insertAdjacentHTML('beforeend', '<rect width="' + W + '" height="' + H + '" fill="url(#bvG)"/>');
    var g = document.createElementNS(NS, 'g'); svg.appendChild(g);
    var right = function (k) { return function (R) { return W - k * R; }; }, at = function (k) { return function () { return H * k; }; };
    var anim = null, paintFn = null;

    if (v === 'W1') {
      var R1 = maxR(W, H, rects, gap);
      g.insertAdjacentHTML('beforeend', '<defs><linearGradient id="bvF1" gradientUnits="userSpaceOnUse" x1="' + (W - R1) + '" y1="' + (H - R1) + '" x2="' + W + '" y2="' + H + '"><stop offset="0" stop-color="' + P.figL + '"/><stop offset=".55" stop-color="' + P.fig + '"/></linearGradient></defs>' +
        '<path d="M' + W + ',' + H + ' L' + (W - R1) + ',' + H + ' A' + R1 + ',' + R1 + ' 0 0 1 ' + W + ',' + (H - R1) + ' Z" fill="url(#bvF1)"/>');
    }
    if (v === 'W2' || v === 'W6' || v === 'W7') {
      var f = fitCircle(W, H, rects, gap, right(v === 'W7' ? 0.62 : 0.34), at(v === 'W7' ? 0.5 : 0.66), H * (v === 'W7' ? 0.62 : 0.98));
      var rho = f.R * 0.17, Rm = f.R - rho;
      var tor = shadedRings(defs, g, 'bvT', f.cx, f.cy, Rm - rho, Rm + rho, 44, torusNormal(Rm, rho));
      var lit = v === 'W7' ? P.oLit : P.tLit, sh = v === 'W7' ? P.oSh : P.tSh;
      paintFn = function (L, w) { paint(tor, L, function (I) { return mix(sh, lit, I); }, w == null ? 0.55 : w); };
      if (v === 'W7') {
        var rr = Math.max(4, Math.min(9, (Rm - rho) * 0.16));
        svg.insertAdjacentHTML('beforeend', '<circle cx="' + f.cx + '" cy="' + f.cy + '" r="' + rr + '" fill="' + P.shu + '"/>');
      }
      paintFn(LIGHT_END);
      if (v !== 'W2' && !calm.matches) anim = true;
    }
    if (v === 'W3') {
      var f3 = fitCircle(W, H, rects, gap, right(0.34), at(0.62), H * 0.98), rho3 = f3.R * 0.17, Rm3 = f3.R - rho3;
      var ring3 = shadedRings(defs, g, 'bvS', f3.cx, f3.cy, Rm3 - rho3, Rm3 + rho3, 44, torusNormal(Rm3, rho3));
      paint(ring3, LIGHT_BEHIND, function (I) { return mix(P.rimBase, P.rim, Math.pow(Math.min(1, I * 1.35), 1.5)); }, 0);
    }
    if (v === 'W4') {
      var f4 = fitCircle(W, H, rects, gap, right(0.3), at(0.6), H * 1.05);
      var fam = '"Shippori Mincho", "Hiragino Mincho ProN", "Yu Mincho", serif', cv = document.createElement('canvas').getContext('2d');
      cv.font = '500 1000px ' + fam; var m = cv.measureText('。');
      var inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      var fs = 1000 * (2 * f4.R) / Math.max(inkW, inkH);
      var ox = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2 * fs / 1000, oy = (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2 * fs / 1000;
      var t = document.createElementNS(NS, 'text'); t.setAttribute('x', f4.cx - ox); t.setAttribute('y', f4.cy - oy); t.setAttribute('font-size', fs);
      t.setAttribute('font-weight', '500'); t.setAttribute('style', 'font-family:' + fam); t.setAttribute('fill', P.fig); t.textContent = '。'; g.appendChild(t);
    }
    if (v === 'W5') {
      var best = null, xr = 0; rects.forEach(function (q) { xr = Math.max(xr, q.x2); });
      [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].forEach(function (a0) {
        for (var px = Math.min(xr + gap, W * 0.8); px <= W - 24; px += 12) for (var py = H * 0.25; py <= H * 0.75; py += H * 0.05) {
          var lo = 8, hi = H * 1.2;
          for (var it = 0; it < 18; it++) {
            var rho5 = (lo + hi) / 2, d = rho5 * 2.06 / Math.sqrt(3), ok = maxR(px, py, rects, gap) > (d - rho5) * 0.5;
            for (var k = 0; k < 3 && ok; k++) { var a = (a0 + k * 120) * Math.PI / 180, qx = px + d * Math.cos(a), qy = py + d * Math.sin(a); if (qx > W - rho5 * 0.25 || qy < rho5 * 0.3 || qy > H - rho5 * 0.3 || maxR(qx, qy, rects, gap) < rho5) ok = false; }
            if (ok) lo = rho5; else hi = rho5;
          }
          if (!best || lo > best.rho) best = { rho: lo, px: px, py: py, a0: a0 };
        }
      });
      var cols = [P.ivo, P.fig, P.blu], d5 = best.rho * 2.06 / Math.sqrt(3), s5 = '';
      for (var k5 = 0; k5 < 3; k5++) { var a5 = (best.a0 + k5 * 120) * Math.PI / 180; s5 += '<circle cx="' + (best.px + d5 * Math.cos(a5)) + '" cy="' + (best.py + d5 * Math.sin(a5)) + '" r="' + best.rho + '" fill="' + cols[k5] + '"/>'; }
      var gapR = d5 - best.rho; s5 += '<circle cx="' + best.px + '" cy="' + best.py + '" r="' + Math.max(3.5, Math.min(9, gapR * 0.42)) + '" fill="' + P.shu + '"/>';
      g.insertAdjacentHTML('beforeend', s5);
    }

    var frameFn = null, xr = 0; rects.forEach(function (q) { xr = Math.max(xr, q.x2); });
    var Rc = maxR(W, H, rects, gap);
    var arcPath = 'M' + W + ',' + H + ' L' + (W - Rc) + ',' + H + ' A' + Rc + ',' + Rc + ' 0 0 1 ' + W + ',' + (H - Rc) + ' Z';

    if (v === 'C1' || v === 'C1M') {
      var pitch = Math.max(6, Math.min(11, H / 34)), th = Math.max(1.6, pitch * 0.3), ls = [], s1 = '';
      for (var y1 = H - pitch * 0.5; y1 > H - Rc + pitch * 0.25; y1 -= pitch) { var dy1 = H - y1; ls.push({ y: y1, x0: W - Math.sqrt(Rc * Rc - dy1 * dy1) }); }
      ls.reverse();
      ls.forEach(function (l, i) { s1 += '<rect data-i="' + i + '" x="' + l.x0 + '" y="' + (l.y - th / 2) + '" width="' + (W - l.x0) + '" height="' + th + '" fill="' + P.fig + '"/>'; });
      g.insertAdjacentHTML('beforeend', s1);
      if (v === 'C1M' && !calm.matches) {
        var rs1 = g.querySelectorAll('rect'), n1 = rs1.length;

        frameFn = function (p) { Array.prototype.forEach.call(rs1, function (r, i) { var s = n1 > 1 ? i / (n1 - 1) * 0.55 : 0, q = Math.max(0, Math.min(1, (p - s) / 0.45)); r.setAttribute('width', (W - ls[i].x0) * ease(q)); }); };
      }
    }
    if (v === 'C2' || v === 'C2M') {
      var hid = tone() === 'lite' ? mix(P.g1, P.blu, 0.30) : mix(P.g1, P.blu, 0.07);
      var shaftC = tone() === 'lite' ? mix(P.g1, P.ivo, 0.075) : mix(P.g0, '#ffffff', 0.42);
      var k2 = 0.36, sw2 = Rc * 0.46, px2 = W - Rc * 0.55, py2 = H - Rc * 0.42, sh2 = 0;
      rects.forEach(function (q) { sh2 = Math.max(sh2, q.x2 + gap - (px2 + k2 * (q.y1 - py2) - sw2 / 2)); });
      px2 += sh2;
      var xl = function (y) { return px2 + k2 * (y - py2) - sw2 / 2; };
      var poly2 = xl(0) + ',0 ' + (xl(0) + sw2) + ',0 ' + (xl(H) + sw2) + ',' + H + ' ' + xl(H) + ',' + H;
      g.insertAdjacentHTML('beforeend', '<defs><clipPath id="bvC2"><polygon points="' + poly2 + '"/></clipPath><clipPath id="bvC2t"><rect id="bvC2r" x="0" y="0" width="' + W + '" height="' + H + '"/></clipPath></defs>' +
        '<path d="' + arcPath + '" fill="' + hid + '"/>' +
        '<g clip-path="url(#bvC2t)"><polygon points="' + poly2 + '" fill="' + shaftC + '"/><path d="' + arcPath + '" fill="' + P.fig + '" clip-path="url(#bvC2)"/></g>');
      if (v === 'C2M' && !calm.matches) {
        var cr2 = g.querySelector('#bvC2r');
        frameFn = function (p) { cr2.setAttribute('height', H * ease(Math.max(0, Math.min(1, p)))); };
      }
    }
    if (v === 'C3') {
      var h3 = Math.max(2.5, Rc * 0.028), vx = W - 0.42 * Rc, vy = H - 0.18 * Rc;
      var sx3 = vx - 0.707 * Rc * 0.75, sy3 = vy - 0.707 * Rc * 0.75, lx3 = vx + 0.5 * Rc * 1.3, ly3 = vy - 0.866 * Rc * 1.3;
      g.insertAdjacentHTML('beforeend', '<defs><mask id="bvM3" maskUnits="userSpaceOnUse" x="0" y="0" width="' + W + '" height="' + H + '"><rect width="' + W + '" height="' + H + '" fill="#fff"/>' +
        '<polyline points="' + sx3 + ',' + sy3 + ' ' + vx + ',' + vy + ' ' + lx3 + ',' + ly3 + '" fill="none" stroke="#000" stroke-width="' + (2 * h3) + '" stroke-linejoin="miter" stroke-miterlimit="12"/></mask></defs>' +
        '<path d="' + arcPath + '" fill="' + P.fig + '" mask="url(#bvM3)"/>');
    }
    if (v === 'C4') {
      var th4 = -6 * Math.PI / 180, ut = [Math.cos(th4), Math.sin(th4)], ul = [-Math.sin(th4), Math.cos(th4)];
      var cx4 = xr + gap * 1.6, cy4 = H * 0.17, Lg = W * 3;
      for (var it4 = 0; it4 < 30; it4++) {
        var okk = true;
        for (var s4 = 0; s4 <= 1; s4 += 0.02) { var e1 = [cx4 + ul[0] * H * 1.2 * s4, cy4 + ul[1] * H * 1.2 * s4], e2 = [cx4 + ut[0] * W * s4, cy4 + ut[1] * W * s4]; if (maxR(e1[0], e1[1], rects, gap) < 0 || maxR(e2[0], e2[1], rects, gap) < 0) { okk = false; break; } }
        if (okk) break; cx4 += 6;
      }
      var C = [cx4, cy4], aa = (W - cx4) * 0.72, bb = (H - cy4) * 0.78;
      var F1 = [C[0] + ut[0] * aa, C[1] + ut[1] * aa], F2 = [C[0] + ul[0] * bb, C[1] + ul[1] * bb];
      var fx = F2[0] - F1[0], fy = F2[1] - F1[1], fl = Math.hypot(fx, fy), nx = fx / fl, ny = fy / fl;
      var dx4 = C[0] - F1[0], dy4 = C[1] - F1[1], dd = dx4 * nx + dy4 * ny, Cp = [2 * (F1[0] + nx * dd) - C[0], 2 * (F1[1] + ny * dd) - C[1]];
      var pt = function (a) { return a[0] + ',' + a[1]; }, far = function (a, u) { return [a[0] + u[0] * Lg, a[1] + u[1] * Lg]; };
      var back = tone() === 'lite' ? mix(P.fig, P.ivo, 0.55) : mix(P.fig, '#ffffff', 0.55);
      var rr4 = Math.max(4, Math.min(8, aa * 0.045)), cen = [(C[0] + F1[0] + F2[0]) / 3, (C[1] + F1[1] + F2[1]) / 3];
      g.insertAdjacentHTML('beforeend',
        '<polygon points="' + pt(F1) + ' ' + pt(far(C, ut)) + ' ' + pt([far(C, ut)[0] + ul[0] * Lg, far(C, ut)[1] + ul[1] * Lg]) + ' ' + pt(far(C, ul)) + ' ' + pt(F2) + '" fill="' + P.fig + '"/>' +
        '<polygon points="' + pt(F1) + ' ' + pt(F2) + ' ' + pt(Cp) + '" fill="' + back + '"/>');
    }
    if (v === 'C5') {
      var room = W - xr - gap, sw5 = Math.max(56, Math.min(240, room * 0.42)), x5 = W - Math.max(room * 0.18, 20) - sw5, top5 = H * 0.13;
      var hh = H - top5, cyL = top5 + hh * 0.30, cyR = top5 + hh * 0.55;
      var ux = sw5, uy = cyR - cyL, ul5 = Math.hypot(ux, uy); ux /= ul5; uy /= ul5;
      var d5 = sw5 * 0.11, g5 = Math.max(2, sw5 * 0.022), tx = ux * d5 + uy * g5 * 1, ty = uy * d5 - ux * g5 * 1;
      var lower = x5 + ',' + cyL + ' ' + (x5 + sw5) + ',' + cyR + ' ' + (x5 + sw5) + ',' + H + ' ' + x5 + ',' + H;
      var upper = x5 + ',' + top5 + ' ' + (x5 + sw5) + ',' + top5 + ' ' + (x5 + sw5) + ',' + cyR + ' ' + x5 + ',' + cyL;
      g.insertAdjacentHTML('beforeend', '<polygon points="' + lower + '" fill="' + P.fig + '"/><polygon points="' + upper + '" fill="' + P.fig + '" transform="translate(' + tx + ',' + ty + ')"/>');
    }

    dup.insertBefore(svg, dup.firstChild);
    state = { v: v, svg: svg, paint: paintFn };
    if (anim && paintFn) start(state);
    if (frameFn) { state.frame = frameFn; startC(state); }
  }

  function startC(st) {
    var sec = st.svg.closest('section'); if (!sec) return;
    var D = MOTION_C.delay, T = MOTION_C.dur;
    var run = function (from) {
      if (st.anim) { try { st.anim.cancel(); } catch (e) {} }
      st.anim = st.svg.animate([{ opacity: 1 }, { opacity: 1 }], { duration: T, delay: D, fill: 'both', easing: 'linear' });
      if (from) st.anim.currentTime = from;
      var a = st.anim, last = null, tick = function () {
        if (state !== st || st.anim !== a) return;
        var ct = a.currentTime == null ? 0 : a.currentTime, p = Math.max(0, Math.min(1, (ct - D) / T));
        if (p !== last) { last = p; st.frame(p); }
        if (a.playState !== 'finished' || p < 1) requestAnimationFrame(tick);
      };
      tick();
    };
    var was = sec.classList.contains('in'), el = document.timeline.currentTime - inAt;
    if (!was) st.frame(0); else if (el < D + T) run(el); else st.frame(1);
    st.mo = new MutationObserver(function () {
      var now = sec.classList.contains('in'); if (now === was) return; was = now;
      if (now) run(); else { if (st.anim) { try { st.anim.cancel(); } catch (e) {} st.anim = null; } st.frame(0); }
    });
    st.mo.observe(sec, { attributes: true, attributeFilter: ['class'] });
  }

  function start(st) {
    var sec = st.svg.closest('section'); if (!sec) return;
    var paintAt = function (p) { var e = ease(p), L = norm([LIGHT_BEHIND[0] + (LIGHT_END[0] - LIGHT_BEHIND[0]) * e, LIGHT_BEHIND[1] + (LIGHT_END[1] - LIGHT_BEHIND[1]) * e, LIGHT_BEHIND[2] + (LIGHT_END[2] - LIGHT_BEHIND[2]) * e]); st.paint(L, 0.55 * e); };
    var run = function (from) {
      if (st.anim) { try { st.anim.cancel(); } catch (e) {} }
      st.lastP = null;
      st.anim = st.svg.animate([{ opacity: 1 }, { opacity: 1 }], { duration: MOTION.dur, delay: MOTION.delay, fill: 'both', easing: 'linear' });
      if (from) st.anim.currentTime = from;
      var a = st.anim, tick = function () {
        if (state !== st || st.anim !== a) return;
        var ct = a.currentTime == null ? 0 : a.currentTime, p = Math.max(0, Math.min(1, (ct - MOTION.delay) / MOTION.dur));
        if (p !== st.lastP) { st.lastP = p; paintAt(p); }
        if (a.playState !== 'finished' || p < 1) requestAnimationFrame(tick);
      };
      tick();
    };

    var was = sec.classList.contains('in'), el = document.timeline.currentTime - inAt;
    if (!was) paintAt(0); else if (el < MOTION.delay + MOTION.dur) run(el); else paintAt(1);
    st.mo = new MutationObserver(function () {
      var now = sec.classList.contains('in'); if (now === was) return; was = now;
      if (now) run(); else { if (st.anim) { try { st.anim.cancel(); } catch (e) {} st.anim = null; } paintAt(0); }
    });
    st.mo.observe(sec, { attributes: true, attributeFilter: ['class'] });
  }

  var tm = 0;
  function later() { clearTimeout(tm); tm = setTimeout(build, 60); }
  function init() {
    var sl = document.querySelector('.simple-l'), sec = sl && sl.closest('section');
    if (sec) { var w0 = sec.classList.contains('in'); new MutationObserver(function () { var n = sec.classList.contains('in'); if (n && !w0) inAt = document.timeline.currentTime; w0 = n; }).observe(sec, { attributes: true, attributeFilter: ['class'] }); }
    build();
    new MutationObserver(later).observe(root, { attributes: true, attributeFilter: ['data-bv', 'data-tone', 'data-ex', 'data-rw'] });
    addEventListener('resize', later);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); }); else setTimeout(init, 0);
})();
