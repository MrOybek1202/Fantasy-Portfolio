// Bridge between a section page (shown in an iframe over the world) and the world's audio engine.
// - the first touch / key inside the page starts the audio (needed after a browser refresh, when the world
//   never got a tap of its own);
// - window.pfSfx('page_<id>_<what>') plays one of this page's own sounds. World sounds are muted while a page is open.
(() => {
  let A = null;
  try { if (parent !== window && parent.PFAudio) A = parent.PFAudio; } catch {}
  window.pfSfx = (name, gain, rate) => { try { A && A.sfx(name, gain, rate); } catch {} };
  if (!A) return;
  const unlock = () => { try { A.start(); } catch {} };
  ['pointerdown', 'touchstart', 'keydown'].forEach(t => addEventListener(t, unlock, { once: true, capture: true, passive: true }));
})();
