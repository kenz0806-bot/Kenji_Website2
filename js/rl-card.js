(function () {
  var r = document.documentElement;
  if (!/(^|\s)C(\s|$)/.test(r.getAttribute('data-rl') || '')) return;
  var rm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  if (rm.matches) return;
  var hero = document.querySelector('.hero');
  var wrap = hero && hero.querySelector('.hero-r');
  var hand = wrap && wrap.querySelector('.mc-hand');
  var card = hand && hand.querySelector('.mc-card');
  var shadow = wrap && wrap.querySelector('.mc-shadow');
  if (!hand || !card || !hand.animate || !wrap.getAnimations) return;

  var A = 3.5, T = 2.0, TAU = .8, DUR = 3.4, W0 = 2 * Math.PI / T, LATE = 60;
  function theta(t) {
    var w = t > DUR - .4 ? Math.max(0, (DUR - t) / .4) : 1;
    return A * Math.exp(-t / TAU) * (Math.cos(W0 * t) + Math.sin(W0 * t) / (W0 * TAU)) * (w * w * (3 - 2 * w));
  }

  var N = 204, kh = [], ks = [];
  for (var i = 0; i <= N; i++) {
    var z = i === N ? 0 : theta(DUR * i / N);
    kh.push({ transform: 'rotateZ(' + z.toFixed(3) + 'deg)' });
    ks.push({ transform: 'translateX(' + (z * 2.2).toFixed(2) + 'px)' });
  }
  var anims = [];
  function stop() { anims.forEach(function (a) { a.cancel(); }); anims = []; }
  if (rm.addEventListener) rm.addEventListener('change', function () { if (rm.matches) stop(); });
  function fade() {
    var l = wrap.getAnimations();
    for (var k = 0; k < l.length; k++) if (l[k].transitionProperty === 'opacity') return l[k];
    return null;
  }
  function begin() {
    var tr = fade();
    if (!tr) return;
    var b = card.getBoundingClientRect();
    if (b.bottom <= 0 || b.top >= innerHeight) return;
    var d = +(tr.effect.getTiming().delay) || 0;
    if (tr.currentTime != null && tr.currentTime - d > LATE) return;
    var o = { duration: DUR * 1000, delay: d, fill: 'backwards', easing: 'linear' };
    anims = [hand.animate(kh, o)];
    if (shadow) anims.push(shadow.animate(ks, o));
    tr.ready.then(function () {
      if (anims.length && tr.startTime != null) anims.forEach(function (a) { a.startTime = tr.startTime; });
    });
  }
  if (hero.classList.contains('in')) begin();
  else {
    var mo = new MutationObserver(function () { if (hero.classList.contains('in')) { mo.disconnect(); begin(); } });
    mo.observe(hero, { attributes: true, attributeFilter: ['class'] });
  }
})();
