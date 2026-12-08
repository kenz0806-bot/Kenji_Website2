(function () {
  var root = document.documentElement, NS = 'http://www.w3.org/2000/svg';

  var GOAL = [
    { k: [8, 30], p: [[15, 30], [21, 30], [27, 30], [33, 30], [39, 30], [45, 30], [51, 30], [57, 30]] },
    { k: [30, 30], p: [[18, 18], [30, 18], [42, 18], [18, 30], [42, 30], [18, 42], [30, 42], [42, 42]] },
    { k: [30, 30], p: [] }
  ];
  for (var a = 0; a < 8; a++) GOAL[2].p.push([30 + 16 * Math.cos(a * Math.PI / 4 - Math.PI / 2), 30 + 16 * Math.sin(a * Math.PI / 4 - Math.PI / 2)]);
  function rnd(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function marks(on, atB) {
    var lis = document.querySelectorAll('.simple3 > li');
    for (var i = 0; i < lis.length && i < 3; i++) {
      var li = lis[i], old = li.querySelector('.ex-mk');
      if (old && (!on || old.classList.contains('at-b') !== atB)) { old.remove(); old = null; }
      if (!on || old) continue;
      var g = GOAL[i], r = rnd(97 + i * 31), svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'ex-mk' + (atB ? ' at-b' : '')); svg.setAttribute('viewBox', '0 0 60 60'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
      svg.style.setProperty('--li', i);
      g.p.forEach(function (q, j) {
        var c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', q[0].toFixed(1)); c.setAttribute('cy', q[1].toFixed(1)); c.setAttribute('r', '2.2');
        var x0 = 4 + r() * 52, y0 = 4 + r() * 52;
        var s = 'translate(' + (x0 - q[0]).toFixed(1) + 'px,' + (y0 - q[1]).toFixed(1) + 'px)';
        c.style.transform = s; c.style.setProperty('--s', s); c.style.setProperty('--d', (j * 0.06) + 's');
        svg.appendChild(c);
      });
      var k = document.createElementNS(NS, 'circle'); k.setAttribute('class', 'k'); k.setAttribute('cx', g.k[0]); k.setAttribute('cy', g.k[1]); k.setAttribute('r', '3'); svg.appendChild(k);
      (atB ? li.querySelector('b') : li).appendChild(svg);
    }
  }

  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)'), busy = {};
  function again(li) {
    var v = root.getAttribute('data-ex'); if ((v !== 'U2' && v !== 'U3') || (calm && calm.matches)) return;
    var svg = li && li.querySelector('.ex-mk.at-b'); if (!svg || !li.closest('.in')) return;
    var k = svg.style.getPropertyValue('--li'); if (busy[k]) return; busy[k] = 1;
    if (v === 'U3') {
      svg.classList.add('scat');
      setTimeout(function () { svg.classList.remove('scat'); svg.classList.add('re'); }, 300);
      setTimeout(function () { svg.classList.remove('re'); busy[k] = 0; }, 300 + 1700 + 600);
    } else {
      svg.classList.add('again'); void svg.getBoundingClientRect(); svg.classList.remove('again'); svg.classList.add('re');
      setTimeout(function () { svg.classList.remove('re'); busy[k] = 0; }, 2100);
    }
  }
  function bind() {
    Array.prototype.forEach.call(document.querySelectorAll('.simple3 > li'), function (li) {
      if (li.__exb) return; li.__exb = 1;
      li.addEventListener('mouseenter', function () { again(li); });
      li.addEventListener('click', function (e) { if (e.pointerType !== 'mouse') again(li); });
    });
  }

  function dup(on) {
    var p = document.querySelector('.simple-l'); if (!p) return;
    var old = p.querySelector('.ex-dup');
    if (!on) { if (old) old.remove(); return; }
    if (old) return;
    var d = document.createElement('span'); d.className = 'ex-dup'; d.setAttribute('aria-hidden', 'true');
    Array.prototype.forEach.call(p.childNodes, function (n) { d.appendChild(n.cloneNode(true)); });
    p.appendChild(d);
  }

  function dupRw(on) {
    var r = document.querySelector('section > .rw-top:not(.ex-dup-rw)'), old = document.querySelector('.ex-dup-rw');
    var want = on && (' ' + (root.getAttribute('data-ai') || '') + ' ').indexOf(' UD3 ') >= 0;
    if (!want) { if (old) old.remove(); return; }
    if (old || !r) return;
    var c = r.cloneNode(true); c.classList.add('ex-dup-rw'); c.setAttribute('aria-hidden', 'true');
    c.querySelectorAll('.rw-p').forEach(function (e) { e.remove(); });
    r.parentNode.insertBefore(c, r.nextSibling);
  }
  function light(on) {
    var h = document.querySelector('.hero'), old = h && h.querySelector('.ex-light'); if (!h) return;
    if (!on) { if (old) old.remove(); return; }
    if (!old) { var e = document.createElement('i'); e.className = 'ex-light'; e.setAttribute('aria-hidden', 'true'); h.insertBefore(e, h.firstChild); }
  }
  function sync() { var v = root.getAttribute('data-ex') || '0', u = v === 'U2' || v === 'U3'; marks(v === 'B' || v === 'U' || u, u); dup(u); dupRw(u); light(v === 'D'); }

  function rwShown() { var c = document.querySelector('.ex-dup-rw'); return !!c && getComputedStyle(c).display !== 'none'; }
  var lastW = window.innerWidth, lastShown = false;
  function mark() { lastShown = rwShown(); }
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return; lastW = window.innerWidth;
    var was = lastShown; mark();
    if (!(was || lastShown) || !document.getAnimations) return;
    document.getAnimations().forEach(function (a) {
      var t = a.effect && a.effect.target;
      if ((a.transitionProperty === 'clip-path' || a.transitionProperty === '-webkit-clip-path') && t && t.matches && t.matches('.ex-dup, .ex-dup-rw')) a.finish();
    });
  });
  window.addEventListener('load', mark);
  function start() { sync(); mark(); bind(); new MutationObserver(function () { sync(); mark(); }).observe(root, { attributes: true, attributeFilter: ['data-ex', 'data-ai'] }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
