(function () {
  'use strict';
  var root = document.documentElement;
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function all(s) { return [].slice.call(document.querySelectorAll(s)); }

  function rnd(seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; }
  function path(pts, r) {
    var d = '', i, k, a, b, n, t;
    for (i = 0; i < pts.length - 1; i++) {
      a = pts[i]; b = pts[i + 1]; n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 56));
      for (k = 0; k <= n; k++) { if (i > 0 && k === 0) continue; t = k / n;
        d += (d ? ' L' : 'M') + (a[0] + (b[0] - a[0]) * t + (r() - .5) * 1.8).toFixed(1) + ' ' + (a[1] + (b[1] - a[1]) * t + (r() - .5) * 1.8).toFixed(1); }
    }
    return d;
  }
  function draw(h, anim) {
    var hh = h.querySelector('.hh'), hb = h.querySelector('.hb'); if (!hh || !hb) return;
    var R = h.getBoundingClientRect(), A = hh.getBoundingClientRect(), B = hb.getBoundingClientRect();
    var ax0 = A.left - R.left, ax1 = A.right - R.left, ay0 = A.top - R.top, ay1 = A.bottom - R.top, bx0 = B.left - R.left, bx1 = B.right - R.left, by0 = B.top - R.top, by1 = B.bottom - R.top;
    var mid = (ay1 + by0) / 2;
    var pts = [[ax0, mid], [ax0, ay0], [ax1, ay0], [ax1, mid], [bx1, mid], [bx1, by1], [bx0, by1], [bx0, mid], [ax0 + 3, mid + .6]];
    var svg = h.querySelector('svg.ink'), NS = 'http://www.w3.org/2000/svg';
    if (!svg) { svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'ink'); svg.setAttribute('aria-hidden', 'true'); svg.appendChild(document.createElementNS(NS, 'path')); h.appendChild(svg); }
    var p = svg.firstChild; p.setAttribute('d', path(pts, rnd(+h.getAttribute('data-seed') || 7)));
    p.style.setProperty('--len', Math.ceil(p.getTotalLength()));
    if (anim && !h.classList.contains('drawn')) requestAnimationFrame(function () { requestAnimationFrame(function () { h.classList.add('drawn'); }); });
  }

  var els = all('[data-io]');
  /* 時間の体系 C（12-09）：待たせない現れ。次のときは、現れの動き（せり上がり・淡く浮かぶ）を省いて、すぐ読める状態で見せる。
     ・速いスクロール（毎秒 1600px 超）のさなか　・キー操作やページ内の移動の直後 1.2 秒　・同じ回に二度目に開いたページの最初の画面
     ふつうに読み進めるときの動きは今のまま。qk は 2 コマ後に外す（値はもう最後の形なので、外しても動かない）。 */
  var tmT0 = performance.now(), tmKey = -1e9;
  addEventListener('keydown', function (e) { if (/^(PageDown|PageUp|End|Home|ArrowDown|ArrowUp| |Spacebar|Tab)$/.test(e.key)) tmKey = performance.now(); }, true);
  addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href*="#"]'); if (a && a.pathname === location.pathname) tmKey = performance.now(); }, true);
  addEventListener('hashchange', function () { tmKey = performance.now(); });
  function quick() {
    var t = performance.now();
    if ((root.classList.contains('seen') || root.classList.contains('nosm')) && t - tmT0 < 1500) return true;
    if (t - tmKey < 1200) return true;
    return !!(window.ndScrollV && window.ndScrollV() > 1600);
  }
  function on(e) { if (quick()) { e.classList.add('qk'); requestAnimationFrame(function () { requestAnimationFrame(function () { e.classList.remove('qk'); }); }); } e.classList.add('in'); if (e.classList.contains('hand')) draw(e, true); }
  if (!('IntersectionObserver' in window)) els.forEach(on);
  else { var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { on(x.target); io.unobserve(x.target); } }); }, { threshold: .1 }); els.forEach(function (e) { io.observe(e); }); }
  var hands = all('.hand');
  function redraw() { hands.forEach(function (h) { draw(h, false); }); }
  redraw();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw);
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(redraw, 150); });

  var TONES = ['paper', 'dark', 'light'], TNAME = {paper: 'ペーパー', dark: 'ダーク', light: 'ライト'}, TBG = {paper: '#f3eee4', dark: '#212121', light: '#f5f5f5'};
  function setTone(t, save) { if (TONES.indexOf(t) < 0) t = 'paper'; root.setAttribute('data-tone', t); if (save) store('mode', t);
    all('[data-tone-btn]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-tone-btn') === t)); });
    var n = TONES[(TONES.indexOf(t) + 1) % TONES.length];
    all('[data-tone-cycle]').forEach(function (b) { b.setAttribute('aria-label', '画面の明るさ: いまは' + TNAME[t] + '。押すと' + TNAME[n] + 'に切り替わります（ペーパー・ダーク・ライトの順）'); });
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', TBG[t]);
    setTimeout(redraw, 50); }
  all('[data-tone-btn]').forEach(function (b) { b.addEventListener('click', function () { setTone(b.getAttribute('data-tone-btn'), true); }); });
  all('[data-tone-cycle]').forEach(function (b) { b.addEventListener('click', function () { var c = root.getAttribute('data-tone'); if (TONES.indexOf(c) < 0) c = 'paper'; setTone(TONES[(TONES.indexOf(c) + 1) % TONES.length], true); }); });
  setTone(root.getAttribute('data-tone') || 'paper');

  function setAcc(a) { if (a === 'fuji') root.removeAttribute('data-acc'); else root.setAttribute('data-acc', a); store('acc', a);
    all('[data-acc-btn]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-acc-btn') === a)); }); }
  all('[data-acc-btn]').forEach(function (b) { b.addEventListener('click', function () { setAcc(b.getAttribute('data-acc-btn')); }); });
  setAcc(root.getAttribute('data-acc') || 'fuji');

  var mb = document.querySelector('.menu'), dr = document.querySelector('.drawer');
  function bg(on) { Array.prototype.forEach.call(document.body.children, function (el) { if (el === dr || el.contains(mb) || el.tagName === 'SCRIPT') return; if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); }); }
  function closeDr(back) { if (!dr || !dr.classList.contains('open')) return; dr.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); mb.textContent = 'Menu'; document.body.style.overflow = ''; bg(false); if (back) mb.focus(); }
  if (mb && dr) {
    mb.addEventListener('click', function () { var o = dr.classList.toggle('open'); mb.setAttribute('aria-expanded', String(o)); mb.textContent = o ? 'Close' : 'Menu'; document.body.style.overflow = o ? 'hidden' : ''; bg(o); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDr(true); });
    window.addEventListener('resize', function () { if (dr.classList.contains('open') && getComputedStyle(mb).display === 'none') closeDr(false); });
  }

  var sb = document.querySelector('.sbar');
  if (sb && 'IntersectionObserver' in window) {
    var first = document.querySelector('main .hero, main .kv, main .dh, main .ph1'), seen = new Set();
    var away = all('.cta, footer');
    var upd = function () { root.classList.toggle('sb-on', !(first && seen.has(first)) && !away.some(function (e) { return seen.has(e); })); };
    var sio = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) seen.add(x.target); else seen.delete(x.target); }); upd(); }, { threshold: 0 });
    if (first) sio.observe(first); away.forEach(function (e) { sio.observe(e); });
  }

  all('a.totop').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var r = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      try { window.scrollTo({ top: 0, behavior: r ? 'auto' : 'smooth' }); } catch (x) { window.scrollTo(0, 0); }
      var m = document.getElementById('main'); if (m) { try { m.focus({ preventScroll: true }); } catch (x) {   } }
    });
  });

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  all('.fq details').forEach(function (dt) {
    var sm = dt.querySelector('summary'), body = dt.querySelector('summary + *'); if (!sm || !body || !body.animate || reduce) return;
    sm.addEventListener('click', function (e) {
      e.preventDefault();
      if (dt.open) {
        var a = body.animate([{ height: body.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 400, easing: 'cubic-bezier(.22,.61,.36,1)' });
        body.style.overflow = 'hidden'; a.onfinish = function () { dt.open = false; body.style.overflow = ''; };
      } else {
        dt.open = true; var h = body.offsetHeight; body.style.overflow = 'hidden';
        var b = body.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.22,.61,.36,1)' });
        b.onfinish = function () { body.style.overflow = ''; };
      }
    });
  });

  function lift() { root.classList.remove('pt-out'); if (root.classList.contains('pt-in')) { requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('pt-go'); root.classList.remove('pt-in'); setTimeout(function () { root.classList.remove('pt-go'); }, 1300); }); }); } }
  lift();
  window.addEventListener('pageshow', function (e) { if (e.persisted) { root.classList.remove('pt-out', 'pt-in', 'pt-go'); } });
  /* 時間の体系（12-09 試作）：ページ移動で待たせない。押したらすぐ移る（いままでは 0.52 秒待ってから移り、移った先も幕が明けるまで約 0.6 秒隠れていた）。
     もとに戻すときは PT を true に。 */
  var PT = false;
  document.addEventListener('click', function (e) {
    if (!PT || reduce || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a[href]') : null; if (!a) return;
    var href = a.getAttribute('href');
    if (!href || a.target === '_blank' || a.hasAttribute('download') || /^(https?:|mailto:|tel:|#)/.test(href) || /\.pdf($|#)/.test(href)) return;
    var u; try { u = new URL(href, location.href); } catch (x) { return; }
    if (u.origin !== location.origin) return;
    if (u.pathname === location.pathname && u.search === location.search) { closeDr(); return; }
    e.preventDefault(); closeDr();
    try { sessionStorage.setItem('pt', '1'); } catch (x) {   }
    root.classList.add('pt-out');
    setTimeout(function () { location.href = u.href; }, 520);
  });
})();
;(function(){var r=document.documentElement;if(!r.classList.contains('nosm'))return;var moved=false,done=false,q=0,ro=null;['wheel','touchstart','keydown','mousedown'].forEach(function(t){addEventListener(t,function(){moved=true;},{once:true,passive:true});});function fit(){if(moved||done||!location.hash)return;var t=null;try{t=document.getElementById(decodeURIComponent(location.hash.slice(1)));}catch(e){}if(t)t.scrollIntoView({block:'start'});}function end(){if(done)return;fit();done=true;if(ro)ro.disconnect();r.classList.remove('nosm');}function calm(){clearTimeout(q);q=setTimeout(end,600);}addEventListener('load',function(){var f=(document.fonts&&document.fonts.ready)||Promise.resolve();f.then(function(){requestAnimationFrame(function(){fit();if(window.ResizeObserver){ro=new ResizeObserver(function(){fit();calm();});ro.observe(document.body);}calm();setTimeout(end,4000);});});});})();
