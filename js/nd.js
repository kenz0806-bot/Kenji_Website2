/* スクロールの実際の速さ（px/秒）を測る。直近 0.25 秒の動きから求め、止まると 0 に戻る */
(function () {
  var last = null, v = 0;
  function now() { return performance.now(); }
  addEventListener('scroll', function () {
    var t = now(), y = scrollY;
    if (last) { var dt = (t - last.t) / 1000; if (dt > 0) { var inst = Math.abs(y - last.y) / dt; var k = Math.min(1, dt / 0.25); v = v + (inst - v) * k; } }
    last = { t: t, y: y };
  }, { passive: true });
  window.ndScrollV = function () { if (!last) return 0; var idle = (now() - last.t) / 1000; return idle > 0.25 ? 0 : v; };
  /* 動きの長さを決める: 基本の長さ base（秒）。いまの速さで、要素の上端が画面の上 35% の線に届くまでの時間の 8 割に収める。ただし min（秒）より短くしない */
  window.ndFit = function (el, base, min) {
    var v = window.ndScrollV(); if (v < 40) return base;
    var top = el.getBoundingClientRect().top, line = innerHeight * 0.35;
    var avail = (top - line) / v; if (avail <= 0) return min;
    return Math.max(min, Math.min(base, avail * 0.8));
  };
})();
/* nd.js 試作: 見出しの字を 1字ずつ打ち出す（見えたとき一度だけ。打ち終えたら止まる）
   1字 0.12 秒ずつ、0.5 秒かけて淡く浮かぶ（代表「早過ぎ。忙しく品がない」12-09）。カーソルは出さない。消して繰り返すこともしない。
   読み上げには元の文をそのまま渡す（打ち出す字は aria-hidden）。動きを減らす設定では何もしない。 */
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var STEP = 120, MIN_STEP = 100, PAUSE = 300;   /* 1字 0.12 秒ずつ始め、各字は 0.5 秒かけて浮かぶ。速くスクロールしても 0.1 秒より速くしない（代表「早過ぎ。忙しく品がない」12-09） */
  /* 打ち出すのは2か所だけ: トップの開幕（Keep it simple.）と、結びの一文。
     日本デザインセンターも打ち出しはトップの開幕だけ（実測）。ほかの見出しは止まったまま見せる（12-09 磨き上げ） */
  var SEL = [
    '.hero .ks .l > span',
    '.cta .state'
  ].join(',');
  var STILL = ['.sh h2 .ja', '.simple-l', '.kv .cap .sub', '.dh .dt', '.jh2 .jt'].join(',');

  function wrap(el) {
    var lanes = { main: [], dup: [] };
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nodes = [], n;
    while ((n = walker.nextNode())) { if (n.nodeValue.replace(/\s/g, '').length) nodes.push(n); }
    nodes.forEach(function (t) {
      if (t.parentNode.closest && t.parentNode.closest('.vh, rt')) return;
      var dup = !!(t.parentNode.closest && t.parentNode.closest('.ex-dup'));
      var f = document.createDocumentFragment();
      Array.from(t.nodeValue).forEach(function (ch) {
        if (/\s/.test(ch)) { f.appendChild(document.createTextNode(ch)); return; }
        var s = document.createElement('span'); s.className = 'nd-c'; s.textContent = ch;
        f.appendChild(s); (dup ? lanes.dup : lanes.main).push(s);
      });
      t.parentNode.replaceChild(f, t);
    });
    return lanes;
  }

  function prep(el) {
    var text = el.textContent.replace(/\s+/g, ' ').trim();
    if (!text) return null;
    // 読み上げ用に元の文を残し、見た目の字は読み上げから外す
    if (!el.hasAttribute('aria-label') && !el.querySelector('.vh')) {
      var vh = document.createElement('span'); vh.className = 'vh'; vh.textContent = text;
      var box = document.createElement('span'); box.setAttribute('aria-hidden', 'true');
      while (el.firstChild) box.appendChild(el.firstChild);
      el.appendChild(vh); el.appendChild(box);
    }
    var lanes = wrap(el);
    // 打ち出す見出しは、せり上がり・透明からの現れを止める（二重の動きにしない）
    var p = el, i = 0;
    while (p && p !== document.body && i < 4) { if (p.classList.contains('rv') || p.classList.contains('l')) p.classList.add('nd-still'); p = p.parentElement; i++; }
    el.classList.add('nd-still');
    el.classList.add('nd-ty');
    return lanes;
  }

  function type(el, lanes, delay) {
    var max = Math.max(lanes.main.length, lanes.dup.length);
    var total = window.ndFit(el, (max * STEP + delay) / 1000, (max * MIN_STEP) / 1000) * 1000;
    var step = Math.max(MIN_STEP, Math.min(STEP, (total - delay) / max));
    if (step === MIN_STEP) delay = Math.min(delay, 60);
    el.dataset.ndStep = Math.round(step);
    /* 間: 最後の句点（。や .）だけは、ひと呼吸 0.3 秒おいてから浮かべる。点そのものは動かさない */
    function at(lane, i) { var c = lane[i]; return i * step + (c && i === lane.length - 1 && /^[。.]$/.test(c.textContent) ? PAUSE : 0); }
    var t0 = null;
    function tick(ts) {
      if (t0 === null) t0 = ts + (delay || 0);
      var el2 = ts - t0, left = false;
      [lanes.main, lanes.dup].forEach(function (lane) {
        for (var i = 0; i < lane.length; i++) {
          if (lane[i].classList.contains('on')) continue;
          if (el2 >= at(lane, i)) lane[i].classList.add('on'); else left = true;
        }
      });
      if (left) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function still(el) {
    var p = el, i = 0;
    while (p && p !== document.body && i < 4) { if (p.classList.contains('rv') || p.classList.contains('l')) p.classList.add('nd-still'); p = p.parentElement; i++; }
    el.classList.add('nd-still');
  }
  function start() {
    document.querySelectorAll(STILL).forEach(still);
    var items = [];
    document.querySelectorAll(SEL).forEach(function (el) {
      if (el.closest('[hidden]')) return;
      if (el.closest('.hero') && document.documentElement.classList.contains('seen')) return;   /* 時間の体系 C：同じ回に二度目に開いたトップは、打ち出しを繰り返さない */
      var lanes = prep(el); if (lanes) items.push([el, lanes]);
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var it = items.find(function (x) { return x[0] === e.target; });
        if (it) type(e.target, it[1], e.target.closest('.hero') ? 350 : 120);
      });
    }, { rootMargin: '0px 0px 8% 0px', threshold: 0 });   /* 画面に入る少し手前から始める。速さで帳尻を合わせない */
    items.forEach(function (x) { io.observe(x[0]); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

/* 写真: 見えたら一度だけ現れる */
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var els = document.querySelectorAll('.duo2 figure, .kv');
  if (!els.length) return;
  document.documentElement.classList.add('nd-js');
  // 隠した写真そのものは「見えた」と判定されないので、外側の箱を見張る
  var map = new Map();
  els.forEach(function (e) { e.classList.add('nd-ph'); var w = e.parentElement; if (!map.has(w)) map.set(w, []); map.get(w).push(e); });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (x) { if (!x.isIntersecting) return; var d = window.ndFit(x.target, 1.6, 0.9).toFixed(2) + 's'; (map.get(x.target) || []).forEach(function (e) { e.style.setProperty('--nd-d', d); e.classList.add('nd-in'); }); io.unobserve(x.target); });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  map.forEach(function (v, w) { io.observe(w); });
})();
