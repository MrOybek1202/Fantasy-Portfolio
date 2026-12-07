// Shared colour themes. Switch with ?theme=water | sand | cyber (the choice is remembered).
(() => {
  const T = {
    water: { bg:'#04141c', bg2:'#0c4256', acc:'#7fe3f0', ink:'#e6f6f8', dim:'#9cc3cb', b:[.006,.03,.045], s:[.45,.92,1], f:[.02,.24,.38], g:[.35,.85,1] },
    sand:  { bg:'#17120b', bg2:'#46391f', acc:'#e6d3a3', ink:'#f6efde', dim:'#c9bb9a', b:[.035,.028,.014], s:[.95,.84,.55], f:[.28,.21,.1], g:[.95,.82,.5] },
    cyber: { bg:'#07040f', bg2:'#2d0c42', acc:'#ff4fd8', ink:'#f4eaff', dim:'#b9a4d6', b:[.02,.004,.04], s:[1,.22,.82], f:[.04,.34,.5], g:[.1,.9,1] }
  };
  let n = new URLSearchParams(location.search).get('theme');
  try { if (T[n]) localStorage.setItem('pf-theme', n); else n = localStorage.getItem('pf-theme'); } catch {}
  if (!T[n]) n = 'water';
  const t = T[n], rgb = h => [1,3,5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
  const r = document.documentElement.style;
  r.setProperty('--bg', t.bg); r.setProperty('--bg2', t.bg2); r.setProperty('--accent', t.acc); r.setProperty('--gold', t.acc);
  r.setProperty('--fg', t.ink); r.setProperty('--dim', t.dim);
  r.setProperty('--bg-rgb', rgb(t.bg)); r.setProperty('--bg2-rgb', rgb(t.bg2)); r.setProperty('--acc-rgb', rgb(t.acc));
  window.PF_THEME = { name: n, ...t };
})();
