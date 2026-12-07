// On-screen controls for touch devices.
// The stick is analogue and camera-relative: push where you want to go and the character walks that way.
if (matchMedia('(pointer:coarse)').matches) {
  const style = document.createElement('style');
  style.textContent = `
  #tc{display:none}html.world-on #tc{display:block}
  #tc .stick{position:fixed;left:max(22px,env(safe-area-inset-left));bottom:max(26px,env(safe-area-inset-bottom));width:124px;height:124px;border-radius:50%;z-index:30;touch-action:none;border:1px solid rgba(var(--acc-rgb),.4);background:rgba(var(--bg-rgb),.45);backdrop-filter:blur(6px)}
  #tc .nub{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(var(--acc-rgb),.5);border:1px solid var(--accent);box-shadow:0 0 22px rgba(var(--acc-rgb),.4)}
  #tc .act{position:fixed;right:max(22px,env(safe-area-inset-right));z-index:30;min-width:58px;height:58px;border-radius:29px;padding:0 18px;border:1px solid rgba(var(--acc-rgb),.6);background:rgba(var(--bg-rgb),.62);color:var(--fg);font:600 14px system-ui;touch-action:none;backdrop-filter:blur(6px);-webkit-tap-highlight-color:transparent}
  #tc .act:active{background:rgba(var(--acc-rgb),.35)}
  #tcUse{display:none;border-color:var(--accent)!important;box-shadow:0 0 22px rgba(var(--acc-rgb),.45)}`;
  document.head.appendChild(style);
  const root = document.createElement('div');
  root.id = 'tc';
  root.innerHTML = '<div class="stick" role="application" aria-label="Movement stick"><div class="nub"></div></div><button class="act" id="tcJump" style="bottom:104px" aria-label="Jump">Jump</button><button class="act" id="tcUse" style="bottom:32px" aria-label="Open">Open</button>';
  document.body.appendChild(root);
  const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  const J = window.PF_JOY = { on: false, x: 0, y: 0 };
  const stick = root.querySelector('.stick'), nub = root.querySelector('.nub');
  let pid = null;
  const drive = e => {
    const r = stick.getBoundingClientRect(), R = r.width / 2;
    let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R);
    const len = Math.hypot(dx, dy), k = len > R ? R / len : 1;
    dx *= k; dy *= k;
    nub.style.transform = `translate(${dx}px,${dy}px)`;
    J.x = dx / R; J.y = -dy / R; J.on = true;
  };
  const release = () => { pid = null; nub.style.transform = ''; J.on = false; J.x = J.y = 0; };
  stick.addEventListener('pointerdown', e => { pid = e.pointerId; stick.setPointerCapture(pid); drive(e); });
  stick.addEventListener('pointermove', e => { if (e.pointerId === pid) drive(e); });
  stick.addEventListener('pointerup', release); stick.addEventListener('pointercancel', release);
  const tap = (id, code) => document.getElementById(id).addEventListener('pointerdown', e => { e.preventDefault(); key(code, true); setTimeout(() => key(code, false), 90); });
  tap('tcJump', 'Space'); tap('tcUse', 'KeyE');
  // The Open button exists only while you stand next to a page station.
  const prompt = document.getElementById('prompt'), use = document.getElementById('tcUse');
  const sync = () => { use.style.display = prompt.hidden ? 'none' : 'block'; if (!prompt.hidden) use.textContent = 'Open ' + prompt.textContent.replace(/^E\s*·\s*/, ''); };
  new MutationObserver(sync).observe(prompt, { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true });
  sync();
  const tip = document.createElement('div');
  tip.textContent = 'Left stick to walk · drag to look around · walk up to a glowing orb to open it';
  tip.style.cssText = 'position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:30;max-width:46vw;text-align:center;padding:8px 14px;border-radius:14px;background:rgba(var(--bg-rgb),.8);color:var(--fg);font:12px/1.4 system-ui;opacity:0;transition:opacity .6s;pointer-events:none';
  document.body.appendChild(tip);
  const w = setInterval(() => { if (!document.documentElement.classList.contains('world-on')) return; clearInterval(w); tip.style.opacity = 1; setTimeout(() => { tip.style.opacity = 0; }, 7000); }, 400);
}
