(function () {
  var R = document.documentElement, NS = 'http://www.w3.org/2000/svg';
  var tok = function (t) { return (' ' + (R.getAttribute('data-pe') || '') + ' ').indexOf(' ' + t + ' ') >= 0; };
  if (!R.getAttribute('data-pe')) return;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var C = { ruri: '#193A66', kin: '#D9A13D', shu: '#922822', sumi: '#26221D' };
  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function dark() { var t = R.getAttribute('data-tone'); return t !== 'light' && t !== 'paper'; }

  function textRects(sec, ox, oy) {
    var out = [], w = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT, null);
    while (w.nextNode()) {
      var n = w.currentNode; if (!n.nodeValue.trim()) continue;
      var p = n.parentElement; if (!p || p.closest('.ex-dup, .pe-art, [aria-hidden="true"]')) continue;
      var cs = getComputedStyle(p); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      var r = document.createRange(); r.selectNodeContents(n);
      [].forEach.call(r.getClientRects(), function (b) { if (b.width > 1 && b.height > 1) out.push({ l: b.left - ox, t: b.top - oy, r: b.right - ox, b: b.bottom - oy }); });
    }
    return out;
  }
  function distRect(cx, cy, b) { var dx = Math.max(b.l - cx, 0, cx - b.r), dy = Math.max(b.t - cy, 0, cy - b.b); return Math.hypot(dx, dy); }
  function draw() {
    var lead = document.querySelector('.simple-l'); if (!lead) return;
    var sec = lead.closest('section'); if (!sec) return;
    var old = sec.querySelector(':scope > .pe-art'); if (old) old.remove();
    var sb = sec.getBoundingClientRect(), vw = R.clientWidth, lb = lead.getBoundingClientRect();

    var rects = textRects(sec, 0, sb.top), fs = parseFloat(getComputedStyle(lead).fontSize), gap = Math.max(28, fs * .55);
    var top = lb.top - sb.top, bot = lb.bottom - sb.top, sp = vw < 640;
    if (tok('C')) {
      [].forEach.call(sec.querySelectorAll('.simple3 li'), function (li) {
        var h = li.querySelector('.h'), b = li.querySelector('b'); if (!h || !b) return;
        var x = (b.getBoundingClientRect().right + h.getBoundingClientRect().left) / 2 - li.getBoundingClientRect().left;
        li.style.setProperty('--pe-col', Math.round(x) + 'px');
      });
    }
    if (tok('F') && tok('Fm') && !calm) {
      var rt = sec.querySelector('.rw-top');
      if (rt && !rt.dataset.peDraw) {
        rt.dataset.peDraw = '1'; rt.classList.add('pe-wait');
        var io3 = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { setTimeout(function () { rt.classList.remove('pe-wait'); }, 350); io3.disconnect(); } }); }, { threshold: .8 });
        io3.observe(rt);
      }
    }
    if (!(tok('B') || tok('D') || tok('E'))) return;
    var s = el('svg', { 'class': 'pe-art', 'aria-hidden': 'true', focusable: 'false', viewBox: '0 0 ' + vw + ' ' + Math.round(sb.height) });
    s.style.left = (-sb.left) + 'px'; s.style.width = vw + 'px'; s.style.height = sb.height + 'px';
    sec.insertBefore(s, sec.firstChild);
    if (tok('B')) {

      var rw = sec.querySelector('.rw-top'), yMax = rw ? rw.getBoundingClientRect().top - sb.top - gap * .6 : bot;
      var h2 = sec.querySelector('.sh'), yMin = h2 ? h2.getBoundingClientRect().bottom - sb.top + gap * .6 : top;
      var best = null;
      for (var kx = -0.15; kx <= 0.55; kx += 0.05) for (var fy = 0.2; fy <= 0.9; fy += 0.05) {
        var cy = yMin + (yMax - yMin) * fy, lo = 20, hi = Math.min(vw * .6, 900);
        for (var it = 0; it < 22; it++) {
          var r = (lo + hi) / 2, cx = vw + r * kx, ok = cy - r >= yMin && cy + r <= yMax;
          if (ok) for (var i = 0; i < rects.length; i++) if (distRect(cx, cy, rects[i]) < r + gap) { ok = false; break; }
          if (ok) lo = r; else hi = r;
        }
        var r2 = lo, cx2 = vw + r2 * kx, vis = Math.PI * r2 * r2 * Math.min(1, Math.max(0, (vw - (cx2 - r2)) / (2 * r2)));
        if (!best || vis > best.vis) best = { cx: cx2, cy: cy, r: r2, vis: vis };
      }
      if (best && best.r > 40) {
        el('circle', { cx: best.cx, cy: best.cy, r: best.r, fill: C.ruri }, s);
        el('circle', { cx: best.cx, cy: best.cy, r: best.r - Math.max(9, best.r * .06), fill: 'none', stroke: C.kin, 'stroke-width': sp ? 1.25 : 1.5 }, s);
      }
    }
    if (tok('D')) {

      var dup = sec.querySelector('.ex-dup'); if (dup) {
        var db = dup.getBoundingClientRect(), dl = Math.max(0, db.left), dr = Math.min(vw, db.right), cy = db.top - sb.top + db.height * .3, cx = dl + (dr - dl) * (sp ? .84 : .86);
        if (dr < vw - 2) {
          var nbs = sec.querySelectorAll('.simple3 li:last-child .f .nb'), tail = nbs.length ? nbs[nbs.length - 1].getClientRects() : null;
          if (tail && tail.length) { var lr = tail[tail.length - 1]; cy = (lr.top + lr.bottom) / 2 - sb.top; }
        }
        for (var k = 0; k < 40; k++) { var bad = rects.some(function (b) { return distRect(cx, cy, b) < gap; }); if (!bad) break; cy += 6; }
        s.style.zIndex = 2; el('circle', { 'class': 'pe-star', cx: cx, cy: cy, r: sp ? 2.6 : 3.4 }, s);
        if (tok('Dm') && !calm && !dup.dataset.peDone) {
          dup.dataset.peDone = '1'; dup.classList.add('pe-dusk');
          var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { setTimeout(function () { dup.classList.remove('pe-dusk'); }, 400); io.disconnect(); } }); }, { threshold: .4 });
          io.observe(dup);
        }
      }
    }
    if (tok('E')) {

      var line = rects.filter(function (b) { return b.t >= top - 2 && b.b <= bot + 2; });
      var last = line.reduce(function (a, b) { return !a || b.t > a.t + 4 || (Math.abs(b.t - a.t) < 4 && b.r > a.r) ? b : a; }, null);
      var x0 = (last ? last.r : vw * .5) + gap * 1.6, x1 = vw - (sp ? 20 : vw * .07);
      var y0 = line.length ? Math.min.apply(null, line.map(function (b) { return b.b; })) + gap * .4 : top, y1 = bot - gap * .2;
      var Wd = x1 - x0, Hd = y1 - y0; if (Wd > 80 && Hd > 60) {
        var r1 = Math.min(Hd * .26, Wd * .12, sp ? 30 : 48), r2 = r1 * .24, a = r1 * .55, b = a * (r1 * r1) / (r2 * r2);
        if (a + b > Wd * .92) { var f = Wd * .92 / (a + b); a *= f; b *= f; }
        var px = x0 + a + (Wd - a - b) * .35, py = y0 + Hd * .16, t1 = Hd * .38, t2 = Hd * .2;
        var g = el('g', { 'class': 'pe-beam' }, s), sw = sp ? 1 : 1.2, ink = dark() ? '#ece8e0' : C.sumi;
        el('line', { x1: px, y1: y0 - gap * .2, x2: px, y2: py, stroke: ink, 'stroke-width': sw }, s);
        el('line', { x1: px - a, y1: py, x2: px + b, y2: py, stroke: ink, 'stroke-width': sw }, g);
        el('line', { x1: px - a, y1: py, x2: px - a, y2: py + t1, stroke: ink, 'stroke-width': sw }, g);
        el('line', { x1: px + b, y1: py, x2: px + b, y2: py + t2, stroke: ink, 'stroke-width': sw }, g);
        el('circle', { cx: px - a, cy: py + t1 + r1, r: r1, fill: C.ruri }, g);
        el('circle', { cx: px + b, cy: py + t2 + r2, r: r2, fill: C.kin }, g);
        el('circle', { cx: px, cy: py, r: sp ? 3.2 : 4.2, fill: C.shu }, s);
        if (!calm && !tok('Es') && !sec.dataset.peSway) {
          sec.dataset.peSway = '1';
          var io2 = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; io2.disconnect();
            var cur = sec.querySelector('.pe-beam'); if (!cur || !cur.animate) return;
            var o = px + 'px ' + py + 'px'; cur.style.transformOrigin = o;
            cur.animate([{ transform: 'rotate(-5deg)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(-1.4deg)' }, { transform: 'rotate(.6deg)' }, { transform: 'rotate(0deg)' }],
              { duration: 3600, easing: 'cubic-bezier(.37,0,.63,1)', delay: 300 }); }); }, { threshold: .5 });
          io2.observe(lead);
        }
      }
    }
  }
  var tm; function later() { clearTimeout(tm); tm = setTimeout(draw, 120); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', draw); else draw();
  window.addEventListener('load', draw); window.addEventListener('resize', later);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  new MutationObserver(later).observe(R, { attributes: true, attributeFilter: ['data-tone', 'data-pe'] });

  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', later);
  if (window.ResizeObserver) { var ol0 = document.querySelector('ol.simple3'), sec0 = ol0 && ol0.closest('section');
    if (ol0) { var ro = new ResizeObserver(later); ro.observe(ol0); if (sec0) ro.observe(sec0); } }
  window.__peDraw = draw;
})();
