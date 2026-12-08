(function () {
  var root = document.documentElement, RM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  try { localStorage.removeItem('motion'); } catch (e) {}
  function stored() { return null; }
  function level() { return root.getAttribute('data-mv-level') || 'C'; }
  var figs = [], running = false, last = 0, T0 = performance.now(), TAU = 6.2832, playing = null, busy = 0, hold = 0, timer = 0, onceIO = null;
  function parse(d) {
    if (/[^MLlZz\d\s.,e-]/.test(d) || (d.match(/M/g) || []).length !== 1) return null;
    var re = /([MLlZz])|(-?\d*\.?\d+(?:e-?\d+)?)/g, m, cmd = '', buf = [], pts = [], x = 0, y = 0, closed = false;
    while ((m = re.exec(d))) {
      if (m[1]) { cmd = m[1]; if (cmd === 'Z' || cmd === 'z') closed = true; buf = []; }
      else { buf.push(+m[2]); if (buf.length === 2) { if (cmd === 'l') { x += buf[0]; y += buf[1]; } else { x = buf[0]; y = buf[1]; } pts.push(x, y); buf = []; } }
    }
    return pts.length >= 4 ? { a: new Float32Array(pts), closed: closed } : null;
  }
  function envf(spec) {
    if (!spec) return null;
    var k = spec.split(',').map(function (q) { var p = q.split(':'); return [+p[0], +p[1]]; });
    return function (x) {
      if (x <= k[0][0]) return k[0][1];
      for (var i = 1; i < k.length; i++) if (x <= k[i][0]) { var u = (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); u = u * u * (3 - 2 * u); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * u; }
      return k[k.length - 1][1];
    };
  }
  function setup(fig, n) {
    var svgs = fig.querySelectorAll('svg'), ps = [], ss = []; if (!svgs.length) return;
    Array.prototype.forEach.call(svgs, function (svg, si) {
      ss.push({ el: svg, vbw: svg.viewBox.baseVal.width || 600, sc: 1 });
      Array.prototype.forEach.call(svg.querySelectorAll('path[data-mv],path[data-mvb]'), function (el, j) {
        var g = parse(el.getAttribute('d')); if (!g) return;
        var D = el.dataset, xs = g.a, mnx = 1e9, byMax = -1e9, bx = 0;
        for (var i = 0; i < xs.length; i += 2) { if (xs[i] < mnx) mnx = xs[i]; if (xs[i + 1] > byMax) { byMax = xs[i + 1]; bx = xs[i]; } }
        ps.push({ el: el, g: g, si: si, d0: el.getAttribute('d'), dirty: false, out: new Array(xs.length / 2), mode: D.mv || '', b: !!D.mvb,
          a: +(D.a || 3), l: +(D.l || 420), t: +(D.t || 15), kx: D.kx != null ? +D.kx : .25, env: envf(D.env), base: +(D.base || byMax),
          s: +(D.s || .06), ph: +(D.ph || 0), h: +(D.h || 130), w: +(D.w || 2), u0: +(D.u0 || 0), x0: mnx, bx: bx, seed: D.seed != null ? +D.seed : ((n * 7 + si * 31 + j) * 2.399) % 6.283 });
      });
    });
    figs.push({ fig: fig, svg: svgs[0], ss: ss, ps: ps, vis: false, k: 0, sc: 1, seed: (n * 1.618) % 6.283, ms: +(fig.getAttribute('data-once-ms') || 0) });
  }
  function scale(f) { f.sc = 0; f.ss.forEach(function (s) { var w = s.el.getBoundingClientRect().width; s.sc = w ? w / s.vbw : 0; if (!f.sc && s.sc) f.sc = s.sc; }); if (!f.sc) f.sc = 1; }
  function S(x) { return Math.sin(x); }
  function draw(p, t, k, sc, lv) {
    var a = p.g.a, o = p.out, n = a.length / 2, mode = lv === 'B' ? 'field' : p.mode, A = (lv === 'B' ? 1.4 : p.a) / sc * k * (sc < 1 ? Math.sqrt(sc) : 1);
    var l = lv === 'B' ? 520 : p.l, T = lv === 'B' ? 17 : p.t, kx = lv === 'B' ? .2 : p.kx, env = p.env, sd = p.seed;
    var gx = 0, gy = 0;
    if (mode === 'drift') { gx = A * (.6 * S(TAU * t / T + sd) + .4 * S(TAU * t / (T * 1.7) + 2.1 * sd)); gy = A * .7 * (.6 * S(TAU * t / (T * 1.31) + 1.3 * sd) + .4 * S(TAU * t / (T * .83) + sd)); }
    for (var i = 0; i < n; i++) {
      var x = a[2 * i], y = a[2 * i + 1], dx = gx, dy = gy, e = env ? env(x) : 1;
      if (mode === 'field') {
        dy = A * e * (.62 * S(TAU * (x / l - t / T) + sd) + .38 * S(TAU * (x / (l * .53) + t / (T * 1.37)) + 1.7 * sd));
        dx = A * e * kx * (.6 * S(TAU * (y / (l * .4) + t / (T * 1.19)) + sd) + .4 * S(TAU * (x / (l * .71) - t / (T * 1.61))));
      } else if (mode === 'grass') {
        var h = Math.max(0, Math.min(1, (p.base - y) / p.h)), hh = Math.pow(h, 1.6);
        var w = .58 * S(TAU * (p.bx / 260 - t / T) + .3) + .3 * S(TAU * (p.bx / 120 - t / (T * .61)) + sd) + .12 * S(TAU * t / (T * 2.3) + sd);
        dx = A * hh * w; dy = -A * .18 * hh * h * Math.abs(w);
      } else if (mode === 'along') {
        var half = p.g.closed ? n / 2 : n, fwd = i < half, u = fwd ? i / half : (n - 1 - i) / half, i0 = i > 0 ? i - 1 : 0, i1 = i < n - 1 ? i + 1 : i;
        var tx = a[2 * i1] - a[2 * i0], ty = a[2 * i1 + 1] - a[2 * i0 + 1], tl = Math.sqrt(tx * tx + ty * ty) || 1, g = Math.max(0, Math.min(1, (u - p.u0) / .15)); g = g * g * (3 - 2 * g);
        var q = A * e * g * (fwd ? 1 : -1) * (.7 * S(TAU * (u * p.w - t / T) + sd) + .3 * S(TAU * (u * p.w * 1.9 - t / (T * 1.43)) + 2 * sd));
        dx = -ty / tl * q; dy = tx / tl * q;
      } else if (mode === 'len') {
        dx = (x - p.x0) * p.s * k * (.7 * S(TAU * t / T + p.ph) + .3 * S(TAU * t / (T * 1.53) + p.ph));
      }
      o[i] = (x + dx).toFixed(1) + ' ' + (y + dy).toFixed(1);
    }
    p.el.setAttribute('d', 'M' + o.join('L') + (p.g.closed ? 'Z' : '')); p.dirty = true;
  }
  function rest(f) { f.ps.forEach(function (p) { if (p.dirty) { p.el.setAttribute('d', p.d0); p.dirty = false; } }); }
  function moving(p, lv) { return lv === 'B' ? p.b : !!p.mode; }
  function onceOn() { return !RM.matches && stored() !== 'off' && level() === 'C'; }
  function sync() { root.classList.toggle('mv-once', onceOn()); root.classList.toggle('mv-off', stored() === 'off'); }
  function active() { return !RM.matches && stored() !== 'off' && level() !== 'A' && !document.hidden; }
  function focus() {
    var lv = level(), best = null, bd = 1e9, mid = innerHeight / 2;
    figs.forEach(function (f) { if (!f.vis) return; var r = f.fig.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = f; } });
    return best && best.ps.some(function (p) { return moving(p, lv); }) ? best : null;
  }
  function swell(t, f) { var u = .5 + .5 * S(TAU * t / 53 + f.seed); return .18 + .82 * Math.pow(u, 1.4); }
  function frame(now) {
    running = false;
    if (!active()) { figs.forEach(function (f) { f.k = 0; rest(f); }); return; }
    var fixed = window.__mvT != null, t = fixed ? window.__mvT : (now - T0) / 1000, dt = fixed ? 1 : Math.min(.1, (now - last) / 1000);
    if (!fixed && now - last < 33) { running = true; requestAnimationFrame(frame); return; }
    last = now; var lv = level(), fo = window.__mvFocus || (playing && now < busy && playing.vis ? playing : focus())   , again = false;
    figs.forEach(function (f) {
      var target = f === fo ? 1 : 0;
      f.k = fixed ? target : (target > f.k ? Math.min(1, f.k + dt / 3) : Math.max(0, f.k - dt / 2));
      if (f.k <= 0 || !f.vis) { if (!fixed) f.k = f.vis ? f.k : 0; rest(f); return; }
      var k = f.k * f.k * (3 - 2 * f.k) * (lv === 'B' || fixed && window.__mvNoSwell ? 1 : swell(t, f));
      f.ps.forEach(function (p) { var sc = f.ss[p.si].sc; if (sc && moving(p, lv)) draw(p, t, k, sc, lv); else if (p.dirty) { p.el.setAttribute('d', p.d0); p.dirty = false; } });
      again = true;
    });
    if (again && !fixed) { running = true; requestAnimationFrame(frame); }
  }
  function kick() { if (active()) { if (!running) { running = true; last = 0; requestAnimationFrame(frame); } } else figs.forEach(function (f) { f.k = 0; rest(f); }); }
  function ratio(f) { var r = f.fig.getBoundingClientRect(), h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); return r.height ? h / r.height : 0; }
  function see(f) {
    if (f.fig.classList.contains('seen')) return;
    var now = performance.now();
    if (!f.ms || !onceOn()) { f.fig.classList.add('seen'); return; }
    if (now >= busy || !playing || ratio(playing) < .4 || now >= hold) { f.fig.classList.add('seen'); playing = f; busy = now + f.ms; hold = 0; kick(); return; }
    if (!hold) hold = now + 1500;
    clearTimeout(timer); timer = setTimeout(next, Math.min(busy, hold) - now + 30);
  }
  function next() {
    var best = null, bd = 1e9, mid = innerHeight / 2;
    figs.forEach(function (f) {
      if (f.fig.classList.contains('seen') || ratio(f) < .4) return;
      if (!f.ms || !onceOn()) { f.fig.classList.add('seen'); return; }
      var r = f.fig.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = f; }
    });
    if (best) see(best);
  }
  function replay() { busy = 0; hold = 0; playing = null; figs.forEach(function (f) { f.fig.classList.remove('seen'); }); void root.offsetWidth; requestAnimationFrame(function () { requestAnimationFrame(next); }); }
  window.MV = { kick: kick, sync: sync, replay: replay, figs: figs, render: function (t, fig) { window.__mvT = t; window.__mvFocus = fig != null ? figs[fig] : null; frame(performance.now()); } };
  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('figure.zu'), setup);
    sync();
    if (!('IntersectionObserver' in window)) { figs.forEach(function (f) { f.fig.classList.add('seen'); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { figs.forEach(function (f) { if (f.fig === e.target) { if (e.isIntersecting && !f.vis) scale(f); f.vis = e.isIntersecting; } }); });
      kick();
    }, { rootMargin: '40px 0px' });
    onceIO = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.intersectionRatio >= .4; })) next();
    }, { threshold: [.4] });
    figs.forEach(function (f) { io.observe(f.fig); onceIO.observe(f.fig); });
    addEventListener('resize', function () { figs.forEach(scale); });
    addEventListener('scroll', function () { if (active() && !running) kick(); }, { passive: true });
    document.addEventListener('visibilitychange', kick);
    if (RM.addEventListener) RM.addEventListener('change', function () { sync(); kick(); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-mv-toggle]'), function (b) {
      function show() { var on = stored() !== 'off'; b.setAttribute('aria-pressed', String(!on)); b.textContent = on ? '動きを止める' : '動きを再開する'; sync(); }
      b.addEventListener('click', function () { try { localStorage.setItem('motion', stored() === 'off' ? 'on' : 'off'); } catch (e) {} show(); kick(); });
      show();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
