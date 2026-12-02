// 図が画面に入ったら .on を付ける（1回だけ）。観察できない環境では最初から付ける。
(function () { var z = document.querySelectorAll('.zu'); if (!z.length) return;
  if (!('IntersectionObserver' in window)) { z.forEach(function (e) { e.classList.add('on'); }); return; }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -12% 0px' });
  z.forEach(function (e) { io.observe(e); }); })();
