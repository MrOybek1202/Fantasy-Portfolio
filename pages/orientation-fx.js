// Short transition when the phone is rotated, so the page feels like it re-composes instead of jumping.
(() => {
  const s = document.createElement('style');
  s.textContent = '@keyframes pf-rot{from{opacity:0;transform:scale(.94) rotate(-1deg);filter:blur(6px)}to{opacity:1;transform:none;filter:none}}html.pf-rot body{animation:pf-rot .55s cubic-bezier(.2,.8,.2,1)}@media(prefers-reduced-motion:reduce){html.pf-rot body{animation:none}}@media(pointer:coarse){html,body,*{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}img,canvas{-webkit-user-drag:none}}';
  document.head.append(s);
  let land = innerWidth > innerHeight, t;
  addEventListener('resize', () => {
    const now = innerWidth > innerHeight; if (now === land) return; land = now;
    const h = document.documentElement; h.classList.remove('pf-rot'); void h.offsetWidth; h.classList.add('pf-rot');
    clearTimeout(t); t = setTimeout(() => h.classList.remove('pf-rot'), 700);
  });
})();
