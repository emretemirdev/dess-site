// Akıllı imleç: ince işaretçi fareyi yumuşakça takip eder; data-cur="İncele" gibi bir etiket taşıyan
// öğelerin üzerinde büyüyüp o etiketi gösterir. Dokunmatik ekranlarda ve azaltılmış harekette kapalıdır.
const fine = matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches;
if (fine && !document.querySelector('.cur')) {
  const cur = document.createElement('div');
  cur.className = 'cur';
  cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = '<span></span><i></i>';
  document.body.appendChild(cur);
  const label = cur.firstChild;
  let x = -100, y = -100, tx = -100, ty = -100, last = '';
  addEventListener('pointermove', (e) => {
    tx = e.clientX; ty = e.clientY;
    cur.classList.add('on');
    const el = e.target.closest && e.target.closest('[data-cur]');
    const t = el ? el.getAttribute('data-cur') : '';
    if (t !== last) { last = t; if (t) label.textContent = t; cur.classList.toggle('big', !!t); }
  }, { passive: true });
  addEventListener('pointerdown', () => cur.classList.add('down'));
  addEventListener('pointerup', () => cur.classList.remove('down'));
  document.documentElement.addEventListener('pointerleave', () => cur.classList.remove('on'));
  addEventListener('pageshow', () => { last = ''; cur.classList.remove('big'); });
  (function loop() {
    x += (tx - x) * 0.22; y += (ty - y) * 0.22;
    cur.style.transform = `translate3d(${x}px,${y}px,0)`;
    requestAnimationFrame(loop);
  })();
}
