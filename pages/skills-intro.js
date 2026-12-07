// Entrance layer only: the existing gallery owns its sprites and scroll motion.
const GSAP_URL = 'https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js';
let enginePromise;
function loadGSAP() {
  if (window.gsap) return Promise.resolve(window.gsap);
  if (enginePromise) return enginePromise;
  enginePromise = new Promise(resolve => {
    const script = document.createElement('script');
    const timer = setTimeout(() => resolve(null), 1800);
    script.src = GSAP_URL; script.async = true;
    script.onload = () => { clearTimeout(timer); resolve(window.gsap || null); };
    script.onerror = () => { clearTimeout(timer); resolve(null); };
    document.head.append(script);
  });
  return enginePromise;
}
async function decodeImage(image) {
  let timer;
  try {
    await Promise.race([image.decode(), new Promise((_, reject) => { timer = setTimeout(reject, 6500); })]);
    return image.naturalWidth > 0;
  } catch { return false; }
  finally { clearTimeout(timer); }
}
export function createSkillsLoader() {
  const root = document.documentElement, screen = document.getElementById('scene-loader');
  const skip = document.getElementById('skip-intro');
  const status = document.getElementById('loader-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const surfaces = [...document.querySelectorAll('main,.passage-header,.journey-footer,.portal-field')];
  const reveal = [...document.querySelectorAll('.passage-header,.opening>.eyebrow,.opening h1,.opening-subtitle,.opening-copy,.journey-footer,.scroll-prompt')];
  const visual = screen.querySelector('.intro-visual');
  const scene = [...document.querySelectorAll('.png-background,.portal-field')];
  const objects = document.getElementById('portal-field');
  const cavern = document.getElementById('landscape');
  let done = false, running = false, timeline, watchdog, gsap;
  let resolveDone;
  const completion = new Promise(resolve => { resolveDone = resolve; });
  // Every entrance now plays, including navigation from the world.
  const gsapReady = loadGSAP();
  function clearReveal() {
    for (const node of [...reveal,...scene,cavern,...document.querySelectorAll('.gate-navigation>button')]) {
      for (const property of ['opacity','visibility','transform','translate','scale','clip-path','will-change','filter','transform-origin']) node.style.removeProperty(property);
    }
  }
  function finish() {
    if (done && !running) return;
    const focusedInIntro = screen.contains(document.activeElement);
    timeline?.kill(); timeline = null;
    clearTimeout(watchdog);
    screen.getAnimations({subtree:true}).forEach(animation => animation.cancel());
    clearReveal(); screen.hidden = true;
    screen.setAttribute('aria-hidden', 'true');
    root.classList.remove('is-loading','intro-active');
    surfaces.forEach(surface => { surface.inert = false; });
    running = false; done = true;
    root.dataset.introState = 'complete';
    if (focusedInIntro) document.querySelector('.passage-header a')?.focus({preventScroll:true});
    resolveDone();
    window.dispatchEvent(new Event('skillsintrocomplete'));
  }
  function prepare() {
    done = false; running = true;
    root.classList.remove('intro-bypass');
    root.dataset.introState = 'preparing';
    root.classList.add('is-loading','intro-active');
    screen.hidden = false; screen.removeAttribute('aria-hidden');
    surfaces.forEach(surface => { surface.inert = true; });
    watchdog = setTimeout(finish, 11500);
  }
  function play(explicitMotion = false) {
    if (!running) return;
    root.dataset.introState = 'playing';
    status.textContent = 'Entering the crystal passage.';
    if (!gsap || (reduced.matches && !explicitMotion)) {
      // A genuine native dissolve, rather than a substitute animation engine.
      root.dataset.introEngine = 'dissolve';
      screen.animate([{opacity:1},{opacity:0}], {duration:reduced.matches ? 180 : 650, easing:'ease-out'}).finished.then(finish, finish);
      return;
    }
    root.dataset.introEngine = 'gsap'; window.pfSfx && pfSfx('page_skills_intro', 1);
    const $ = selector => screen.querySelector(selector);
    clearTimeout(watchdog);
    watchdog = setTimeout(finish, 8500);
    gsap.set(visual, {opacity:1});
    gsap.set($('.intro-darkness'), {opacity:1});
    gsap.set($('.intro-seam'), {opacity:0, xPercent:-50, scaleX:.015, scaleY:.15});
    gsap.set($('.intro-light'), {opacity:0, scale:.85});
    gsap.set(scene, {opacity:1, filter:'brightness(.65)'});
    // Near objects cover much more distance than the far walls. This opens up
    // the existing cavern instead of shrinking the entire page into a rectangle.
    gsap.set(objects, {scale:innerWidth <= 700 ? .62 : .5, transformOrigin:'63% 58%'});
    gsap.set(cavern, {scale:1, transformOrigin:'63% 58%'});
    gsap.set([$('.intro-near-left'),$('.intro-near-right')], {xPercent:0, scale:1, opacity:1, filter:'brightness(.45)'});
    gsap.set($('.intro-haze'), {opacity:0, scale:1, xPercent:-2});
    gsap.set($('.intro-caption'), {opacity:0, y:6});
    gsap.set($('.intro-motes'), {opacity:0, y:0});
    gsap.set($('.intro-topline'), {opacity:1});
    gsap.set(reveal, {opacity:0, willChange:'transform,opacity'});
    timeline = gsap.timeline({onComplete:finish, defaults:{ease:'sine.inOut'}});
    timeline
      .to($('.intro-darkness'), {opacity:0, duration:1.3}, .05)
      .to($('.intro-motes'), {opacity:.45, y:-30, duration:3.6}, .1)
      .to($('.intro-seam'), {opacity:1, scaleY:1, duration:.85}, .12)
      .to($('.intro-seam'), {scaleX:1, duration:1.6, ease:'power2.inOut'}, .5)
      .to($('.intro-light'), {opacity:.65, scale:1.1, duration:1.6}, .45)
      // The rock faces uncover the actual gallery. No second cavern or duplicate
      // sculpture is rendered, and nothing is swapped at the end of the intro.
      .to($('.intro-near-left'), {xPercent:-67, duration:3.35, ease:'power2.inOut'}, .5)
      .to($('.intro-near-right'), {xPercent:41, duration:3.35, ease:'power2.inOut'}, .5)
      .to([$('.intro-near-left'),$('.intro-near-right')], {filter:'brightness(.85)', duration:1.5}, .4)
      .to($('.intro-seam'), {opacity:0, duration:1.25}, 1.4)
      .to($('.intro-light'), {opacity:0, scale:1.25, duration:1.8}, 1.95)
      .to($('.intro-haze'), {opacity:.4, duration:1.4}, .9)
      .to(scene, {filter:'brightness(1)', duration:3.3, ease:'sine.inOut'}, 1.25)
      .to(objects, {scale:1, duration:4, ease:'sine.inOut'}, .85)
      .to(cavern, {scale:1.3, duration:4, ease:'sine.inOut'}, .85)
      .to([$('.intro-near-left'),$('.intro-near-right')], {scale:1.25, duration:3}, 1.25)
      .to($('.intro-haze'), {scale:1.5, xPercent:8, duration:3.5}, 1.1)
      .to($('.intro-caption'), {opacity:1, y:0, duration:.7}, 1.6)
      .to($('.intro-caption'), {opacity:0, y:-5, duration:.6}, 3.1)
      // Only the remaining foreground mist and light dissolve. The gallery stays.
      .to(visual, {opacity:0, duration:1.15}, 3.65)
      .fromTo('.passage-header', {opacity:0, y:-8}, {opacity:1, y:0, duration:.6}, 4)
      .fromTo('.opening>.eyebrow', {opacity:0, y:10}, {opacity:1, y:0, duration:.55}, 4.1)
      .fromTo('.opening h1', {opacity:1, y:18, clipPath:'inset(100% 0 0 0)'}, {opacity:1, y:0, clipPath:'inset(-10% 0 -10% 0)', duration:.8, ease:'power3.out'}, 4.2)
      .fromTo('.opening-subtitle', {opacity:0, y:6}, {opacity:1, y:0, duration:.6}, 4.4)
      .fromTo('.opening-copy', {opacity:0, x:-10}, {opacity:1, x:0, duration:.6}, 4.5)
      .fromTo('.journey-footer', {opacity:0, y:6}, {opacity:1, y:0, duration:.55}, 4.7)
      .fromTo('.gate-navigation>button', {opacity:0}, {opacity:1, duration:.35, stagger:.05, clearProps:'opacity'}, 4.75)
      .to([$('.intro-topline'),$('.intro-motes')], {opacity:0, duration:.45}, 4.4)
      .fromTo('.scroll-prompt', {opacity:0, y:5}, {opacity:1, y:0, duration:.6}, 5.1);
    timeline.call(() => { screen.style.pointerEvents = 'none'; }, [], 4.85);
  }
  skip.addEventListener('click', finish);
  screen.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); finish(); } });
  reduced.addEventListener('change', () => { if (running && reduced.matches) finish(); });
  prepare();
  return {
    get done() { return done; },
    async load(images) {
      const [decoded, engine] = await Promise.all([Promise.all(images.map(decodeImage)), gsapReady]);
      gsap = engine;
      if (!running) return completion;
      root.dataset.introMissing = images.filter((image,index)=>!decoded[index]).map(image=>image.id||image.getAttribute('src')).join(',');
      // A slow secondary gate must not silently cancel the entire entrance.
      // The background is the only essential plate; other sprites can settle
      // while the stone faces open, and already-decoded images remain usable.
      if (!cavern.naturalWidth) finish(); else play(true);
      return completion;
    }
  };
}
