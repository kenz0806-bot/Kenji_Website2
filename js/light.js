(function () {
  var root = document.documentElement;
  var ORDER = ['paper', 'light', 'dark'], OLD = ['paper', 'dark', 'light'];

  var NAMES = {
    'en-dark': { v: { paper: 'Paper', light: 'Light', dark: 'Dark' }, k: { paper: 'ペーパー', light: 'ライト', dark: 'ダーク' }, lang: 'en' },
    'en-night': { v: { paper: 'Paper', light: 'Light', dark: 'Night' }, k: { paper: 'ペーパー', light: 'ライト', dark: 'ナイト' }, lang: 'en' },
    'en-essence': { v: { paper: 'Essence', light: 'Clarity', dark: 'Depth' }, k: { paper: 'エッセンス', light: 'クラリティ', dark: 'デプス' }, lang: 'en' },
    'kana': { v: { paper: 'ペーパー', light: 'ライト', dark: 'ダーク' }, k: { paper: 'ペーパー', light: 'ライト', dark: 'ダーク' }, lang: 'ja' } };
  var WHAT = { paper: '紙の色の画面', light: '白い画面', dark: '暗い画面' };
  function nm() { return NAMES[root.getAttribute('data-lt-name')] || NAMES['en-dark']; }
  var NAME = {}, SAY = {};
  function names() { var n = nm(); ORDER.forEach(function (t) { NAME[t] = n.k[t]; SAY[t] = (n.lang === 'en' ? n.v[t] + '（' + n.k[t] + '：' : n.k[t] + '（') + WHAT[t] + '）'; });
    all('[data-tone-btn] .lt-n').forEach(function (e) { var t = e.parentNode.getAttribute('data-tone-btn'); e.textContent = n.v[t]; e.setAttribute('lang', n.lang); });

    all('.tcyc').forEach(function (b) { var e = b.querySelector('.lt-cn'); if (!e) { e = document.createElement('span'); e.className = 'lt-cn'; e.setAttribute('aria-hidden', 'true'); b.insertBefore(e, b.firstChild); } e.textContent = n.v[tone()]; e.setAttribute('lang', n.lang); }); }
  var BG = { paper: '#f3eee4', light: '#f7f8f9', dark: '#17181b' }, BG_A = { paper: '#f3eee4', dark: '#212121', light: '#f5f5f5' };
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function lt() { return root.getAttribute('data-lt') || 'C'; }
  function ui() { return root.getAttribute('data-lt-ui') || '4'; }
  function now() { return lt() !== 'A' && ui() !== '1'; }
  function tone() { var t = root.getAttribute('data-tone'); return ORDER.indexOf(t) < 0 ? 'dark' : t; }
  function meta() { var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', (lt() === 'A' ? BG_A : BG)[tone()]); }
  function labels() {
    var t = tone(), seq = now() ? ORDER : OLD, n = seq[(seq.indexOf(t) + 1) % 3];
    all('[data-tone-btn]').forEach(function (b) {
      if (!b.hasAttribute('data-lt-al')) b.setAttribute('data-lt-al', b.getAttribute('aria-label') || '');
      var o = b.getAttribute('data-lt-al');
      if (now()) b.setAttribute('aria-label', SAY[b.getAttribute('data-tone-btn')]); else if (o) b.setAttribute('aria-label', o); else b.removeAttribute('aria-label');
    });
    if (now()) all('[data-tone-cycle]').forEach(function (b) { b.setAttribute('aria-label', nm().v[t] + '：画面の光。いまは' + NAME[t] + '。押すと' + NAME[n] + 'に替わります（' + NAME.paper + '・' + NAME.light + '・' + NAME.dark + 'の順）'); });
    all('.mode2, .seg').forEach(function (g) { g.setAttribute('aria-label', now() ? '画面の光' : '画面の明るさ'); });
  }
  function order() { var seq = now() ? ORDER : OLD; all('.mode2, .seg').forEach(function (g) { var a = document.activeElement; seq.forEach(function (t) { var b = g.querySelector('[data-tone-btn="' + t + '"]'); if (b) g.appendChild(b); }); if (a && g.contains(a)) a.focus(); }); }

  var INK = { paper: [38, 34, 29, [1, .88, .7, .65]], light: [27, 29, 32, [1, .88, .7, .63]], dark: [236, 232, 224, [1, .88, .7, .52]] };
  function ink(from, to) {
    if (!root.animate || root.getAttribute('data-lt-ink') === '0' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    var down = to === 'dark', T = 320, t = down ? 128 : 100, f = INK[from], g = INK[to], K = [{ offset: 0 }, { offset: t / T }, { offset: t / T + .0005 }, { offset: 1 }];
    function c(x, a) { return 'rgba(' + x[0] + ', ' + x[1] + ', ' + x[2] + ', ' + a + ')'; }
    ['--fg', '--fg1', '--fg2', '--fg3'].forEach(function (n, i) {
      var a0 = f[3][i], a1 = g[3][i];
      if (down) { K[0][n] = c(f, a0); K[1][n] = c([0, 0, 0], a0); K[2][n] = c(g, a1); K[3][n] = c(g, a1); }
      else { K[0][n] = c(f, a0); K[1][n] = c(f, a0); K[2][n] = c([0, 0, 0], a1); K[3][n] = c(g, a1); }
    });
    try { if (ink.a) ink.a.cancel(); ink.a = root.animate(K, { duration: T, easing: 'linear' }); } catch (e) {}
  }

  var HEX = { paper: ['#f3eee4', '#e9e2d4'], light: ['#f7f8f9', '#eaedf0'], dark: ['#17181b', '#212328'] };
  function lin(v) { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }
  function gam(v) { v = v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055; return Math.max(0, Math.min(255, Math.round(v * 255))); }
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function toLab(c) { var r = lin(c[0]), g = lin(c[1]), b = lin(c[2]);
    var l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .7936177850 * m - .0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .8086757660 * s]; }
  function fromLab(o) { var l = Math.pow(o[0] + .3963377774 * o[1] + .2158037573 * o[2], 3), m = Math.pow(o[0] - .1055613458 * o[1] - .0638541728 * o[2], 3), s = Math.pow(o[0] - .0894841775 * o[1] - 1.2914855480 * o[2], 3);
    return [gam(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s), gam(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s), gam(-.0041960863 * l - .7034186147 * m + 1.7076147010 * s)]; }
  function Y(c) { return .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]); }
  function mixLab(a, b, p) { return fromLab([0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * p; })); }
  function bez(x1, y1, x2, y2) { return function (x) { var t = x, i; for (i = 0; i < 8; i++) { var cx = 3 * x1 * t * (1 - t) * (1 - t) + 3 * x2 * t * t * (1 - t) + t * t * t - x; var d = 3 * x1 * (1 - t) * (1 - t) + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t; if (Math.abs(d) < 1e-6) break; t -= cx / d; t = Math.max(0, Math.min(1, t)); } return 3 * y1 * t * (1 - t) * (1 - t) + 3 * y2 * t * t * (1 - t) + t * t * t; }; }
  var EASE = bez(.4, 0, .2, 1), HI = .19, LO = .125;
  function cross(from, to) {
    var T = 320, N = 64, down = to === 'dark', K = [], ta = null;
    var bg = [toLab(rgb(HEX[from][0])), toLab(rgb(HEX[to][0]))], pn = [toLab(rgb(HEX[from][1])), toLab(rgb(HEX[to][1]))];
    function pAt(L, y) { var lo = 0, hi = 1; for (var i = 0; i < 30; i++) { var mid = (lo + hi) / 2; if ((Y(mixLab(L[0], L[1], mid)) > y) === down) lo = mid; else hi = mid; } return (lo + hi) / 2; }
    var b1 = pAt(bg, down ? HI : LO), b2 = pAt(bg, down ? LO : HI), p1 = pAt(pn, down ? HI : LO), p2 = pAt(pn, down ? LO : HI), pm = (b1 + b2) / 2;
    for (var k = 0; k <= N; k++) { var u = k / N, p = EASE(u); if (ta === null && p >= pm) ta = u; }
    var f = INK[from], g = INK[to];
    function c(x, a) { return 'rgba(' + x[0] + ', ' + x[1] + ', ' + x[2] + ', ' + a + ')'; }
    function frame(u, side) {
      var p = EASE(u), before = side === 0, fr = {};
      var pb = before ? Math.min(p, b1) : Math.max(p, b2), pp = before ? Math.min(p, p1) : Math.max(p, p2);
      var B = mixLab(bg[0], bg[1], pb), P = mixLab(pn[0], pn[1], pp);
      fr['--bg'] = 'rgb(' + B.join(', ') + ')'; fr['--panel'] = 'rgb(' + P.join(', ') + ')';

      var w = before ? (ta > 0 ? u / ta : 1) : (ta < 1 ? (1 - u) / (1 - ta) : 1); w = Math.max(0, Math.min(1, w));
      ['--fg', '--fg1', '--fg2', '--fg3'].forEach(function (n, i) {
        if (down) { if (before) fr[n] = c([Math.round(f[0] * (1 - w)), Math.round(f[1] * (1 - w)), Math.round(f[2] * (1 - w))], f[3][i] + (1 - f[3][i]) * w); else fr[n] = c(g, g[3][i] + (1 - g[3][i]) * w); }
        else { if (before) fr[n] = c(f, f[3][i] + (1 - f[3][i]) * w); else fr[n] = c([Math.round(g[0] * (1 - w)), Math.round(g[1] * (1 - w)), Math.round(g[2] * (1 - w))], g[3][i] + (1 - g[3][i]) * w); }
      });
      fr.offset = u; return fr;
    }
    for (var j = 0; j <= N; j++) { var u = j / N; if (u < ta) K.push(frame(u, 0)); else { if (!K.length || K[K.length - 1].offset < ta) { K.push(frame(ta - .0005, 0)); K.push(frame(ta, 1)); } if (u > ta) K.push(frame(u, 1)); } }
    try { if (cross.a) cross.a.cancel(); cross.a = root.animate(K, { duration: T, easing: 'linear' }); window.__ltCross = { ta: Math.round(ta * T), b1: b1, b2: b2 }; } catch (e) {}
  }
  function shift(to) {
    if (lt() !== 'C') return; var from = tone(); if (from === to) return;
    if ((from === 'dark') !== (to === 'dark')) { root.setAttribute('data-lt-cross', to === 'dark' ? 'down' : 'up'); if (root.getAttribute('data-lt-ink') === '2' && root.animate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) cross(from, to); else ink(from, to); } else root.removeAttribute('data-lt-cross');
    root.classList.add('lt-shift'); clearTimeout(shift.t);
    if (!window.__ltHold) shift.t = setTimeout(function () { root.classList.remove('lt-shift'); root.removeAttribute('data-lt-cross'); }, 420);
  }

  var warmed = false;
  function warm() {
    if (warmed || lt() === 'A') return; warmed = true; var seen = {};
    all('.hero, [class*="ph-"]').forEach(function (el) { [null, '::before', '::after'].forEach(function (ps) { var cs = getComputedStyle(el, ps);
      [cs.backgroundImage, cs.getPropertyValue('--ph'), cs.getPropertyValue('--ph-sp'), cs.getPropertyValue('--kp'), cs.getPropertyValue('--kp-sp')].forEach(function (v) {
        (String(v).match(/url\(["']?[^"')]+/g) || []).forEach(function (u) { u = u.replace(/^url\(["']?/, ''); u = u.replace(/\\/g, ''); if (!/-(paper|light|dark)(?=[-.])/.test(u)) return;
          ORDER.forEach(function (t) { var w = u.replace(/-(paper|light|dark)(?=[-.])/, '-' + t); if (!seen[w]) { seen[w] = 1; new Image().src = w; } }); }); }); }); });
    window.__ltWarm = Object.keys(seen).length;
  }
  ['pointerenter', 'focusin', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (e.target.closest && e.target.closest('.mode2, .seg, .tcyc')) warm(); }, { capture: true, passive: true }); });
  function apply(t) {
    root.setAttribute('data-tone', t); try { localStorage.setItem('mode', t); } catch (e) {}
    all('[data-tone-btn]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-tone-btn') === t)); });
  }
  // 2026-12-08 画面の光の切り替え：新しい光が左上から斜めに、輪郭のやわらかい帯として紙の上を渡る（光は左上から一つ、の決まりに沿う）。
  // 使えるブラウザーだけ。動きを減らす設定・使えないブラウザーでは今のまま。
  function rich(to) {
    if (!document.startViewTransition || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || tone() === to) return false;
    root.classList.add('lt-vt');
    var vt = document.startViewTransition(function () { apply(to); meta(); names(); labels(); });
    vt.ready.then(function () {
      root.animate({ maskPosition: ['100% 100%', '0% 0%'], webkitMaskPosition: ['100% 100%', '0% 0%'] }, { duration: 1400, easing: 'cubic-bezier(.45, 0, .2, 1)', pseudoElement: '::view-transition-new(root)', fill: 'both' });
    }).catch(function () {});
    vt.finished.then(function () { root.classList.remove('lt-vt'); }, function () { root.classList.remove('lt-vt'); });
    return true;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-tone-btn], [data-tone-cycle]'); if (!b) return;
    if (b.hasAttribute('data-tone-btn')) { var tb = b.getAttribute('data-tone-btn'); if (rich(tb)) { e.stopPropagation(); return; } shift(tb); return; }
    if (!now()) return;
    e.stopPropagation(); var to = ORDER[(ORDER.indexOf(tone()) + 1) % 3]; if (rich(to)) return; shift(to); apply(to); meta(); names(); labels();
  }, true);
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-tone-btn], [data-tone-cycle]')) { meta(); names(); labels(); } });

  var KU = /(第\d+条(?:第\d+項)?(?:第\d+号)?|約?(?:\d+〜)?\d+(?:\.\d+)?(?:万円|億円|円|年|か月|ヶ月|カ月|日|時間|分|社|名|件|回|期|%|％|倍|歳|字|ページ|人日)(?:〜)?|N-\d期|N期|\d{4}年\d{1,2}月(?:\d{1,2}日)?)/g,
      KW = /(PwC Japan|J-SOX|AI・IT|Microsoft 365|Google Workspace)/g;
  function marks() {
    var on = root.getAttribute('data-ty') === 'C', have = document.querySelector('ks-u, ks-w');
    if (!on) { if (have) { all('ks-u, ks-w').forEach(function (e) { e.replaceWith(document.createTextNode(e.textContent)); }); document.body.normalize(); } return; }
    if (have) return;
    var tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { var p = n.parentNode; return (!p || p.closest('script, style, textarea, svg, noscript, ks-u, ks-w') || !/[\d]|PwC|J-SOX|AI・IT|Microsoft|Google/.test(n.data)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } }), list = [], n;
    while ((n = tw.nextNode())) list.push(n);
    list.forEach(function (n) { var h = n.data.replace(/&/g, '&amp;').replace(/</g, '&lt;'), r = h.replace(KU, '<ks-u>$1</ks-u>').replace(KW, '<ks-w>$1</ks-w>'); if (r === h) return;
      var t = document.createElement('template'); t.innerHTML = r; n.replaceWith(t.content); });
  }
  function sync() { names(); marks(); order(); labels(); meta(); if (window.MV && window.MV.sync) window.MV.sync(); }
  if (!root.hasAttribute('data-lt-name')) root.setAttribute('data-lt-name', 'en-dark');
  if (!root.hasAttribute('data-lt-ink')) root.setAttribute('data-lt-ink', '2');
  function start() { sync(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
