const pages = [
  {
    id: 'experience', title: 'Experience', stamp: 'RESUME',
    html: `<div class="page-intro"><p class="section-label">01 / Experience</p><h2 id="page-heading">Selected project work</h2><p class="profile">Artificial Intelligence student with hands-on experience in Machine Learning, NLP, and AI application development. Building ML pipelines, RAG-based assistants, data workflows and modern web applications.</p></div>
      <div class="experience-table">
        <article class="experience-row"><div class="record-meta"><span class="record-number">№ 001</span><p>Machine<br>Learning</p></div><div class="record-detail"><h3>Come Back Later</h3><p class="project-type">Customer Retention Prediction</p><ul><li>Developed an ML solution to predict customer retention from user behavioral activity data.</li><li>Built an end-to-end workflow covering data cleaning, EDA, feature engineering, model training and evaluation.</li></ul><p class="tech-line">Python · Pandas · NumPy · Matplotlib · Scikit-learn</p></div></article>
        <article class="experience-row"><div class="record-meta"><span class="record-number">№ 002</span><p>NLP / LLM</p></div><div class="record-detail"><h3>AI RAG Assistant</h3><p class="project-type">Document Question Answering System</p><ul><li>Built a Retrieval-Augmented Generation assistant that answers questions directly from documents.</li><li>Implemented PDF text extraction, chunking, embedding generation and vector search with FAISS.</li></ul><p class="tech-line">Python · Sentence Transformers · FAISS · NLP · LLM APIs</p></div></article>
        <article class="experience-row"><div class="record-meta"><span class="record-number">№ 003</span><p>AI / Data<br>Processing</p></div><div class="record-detail"><h3>MedTest AI</h3><p class="project-type">Data Pipeline &amp; Improvement</p><ul><li>Engineered an automated data standardization and optimization pipeline using Python and the Gemini API.</li></ul><p class="tech-line">Python · Gemini API · Data Pipelines</p></div></article>
        <article class="experience-row"><div class="record-meta"><span class="record-number">№ 004</span><p>Frontend</p></div><div class="record-detail"><h3>Kinopoisk Clone &amp; Interactive Film Page</h3><ul><li>Developed a streaming platform interface and web application with React, TypeScript and modern UI practices.</li></ul><p class="tech-line">React · TypeScript · Vite · Tailwind CSS · JavaScript</p></div></article>
      </div>`
  },
  {
    id: 'skills', title: 'Skills', stamp: 'SKILLS',
    html: `<div class="page-intro"><p class="section-label">02 / Skills</p><h2 id="page-heading">Technical toolkit</h2><p class="profile">From exploring a dataset to delivering a usable interface. My focus is Machine Learning engineering, LLM applications and AI-powered products.</p></div>
      <dl class="skills-table">
        <div><dt>Languages</dt><dd>Python · JavaScript · TypeScript</dd></div>
        <div><dt>ML &amp; Data Science</dt><dd>NumPy · Pandas · Matplotlib · Scikit-learn<br>Feature Engineering · EDA · Model Evaluation</dd></div>
        <div><dt>AI &amp; NLP</dt><dd>RAG · Hugging Face · Sentence Transformers · FAISS<br>PDF text extraction · Chunking · Embeddings · Prompt engineering</dd></div>
        <div><dt>Deep Learning</dt><dd>PyTorch (basic) · Neural Network Fundamentals</dd></div>
        <div><dt>Computer Vision</dt><dd>OpenCV · MediaPipe · Hand landmarks and gesture recognition</dd></div>
        <div><dt>Web Development</dt><dd>HTML · CSS · React · React Router · Vite · Tailwind CSS</dd></div>
        <div><dt>Interactive 3D</dt><dd>WebGL · GLSL · Three.js · React Three Fiber · GSAP</dd></div>
        <div><dt>Data &amp; APIs</dt><dd>Supabase · PostgreSQL · REST APIs · Gemini API</dd></div>
        <div><dt>Tools &amp; Deployment</dt><dd>Git · GitHub · KNIME · Linux basics · Vercel · Netlify</dd></div>
      </dl><h3 class="small-heading">Languages I speak</h3><div class="language-row"><span>Uzbek / Native</span><span>Russian / Fluent</span><span>English / B2</span></div>`
  },
  {
    id: 'education', title: 'Education', stamp: 'EDUCATION',
    html: `<div class="page-intro"><p class="section-label">03 / Education</p><h2 id="page-heading">Learning &amp; milestones</h2><p class="profile">Developing a foundation in Artificial Intelligence through university studies, practical projects and participation in the tech community.</p></div>
      <article class="education-block"><p class="year">2026 — Present / Tashkent, Uzbekistan</p><h3>PDP University</h3><p>Bachelor Student<br><strong>Artificial Intelligence Solutions and Applications</strong></p></article>
      <h3 class="small-heading">Certificates &amp; achievements</h3><ol class="achievement-list">
        <li><span>01</span><div><h3>AI Grant Examination</h3><p>Scored <strong>78/100</strong> in competitive selection testing.</p></div></li>
        <li><span>02</span><div><h3>Yandex ML School</h3><p>Accepted participant of the selection process.</p></div></li>
        <li><span>03</span><div><h3>Programming &amp; AI community</h3><p>Active participant in programming competitions, hackathons and AI tech events.</p></div></li>
      </ol>
      <h3 class="small-heading">Beyond the screen</h3><p class="interests">Artificial Intelligence · Machine Learning Engineering · Table Tennis · Football</p>
      <p class="interests">Locations: Qashqadaryo · Shahrisabz · Tashkent</p>`
  }
];

const content = document.querySelector('#page-content');
const sheet = document.querySelector('#sheet');
const paper = document.querySelector('.paper');
const tool = document.querySelector('#stamp-tool');
const footerEl = document.querySelector('.paper-footer');
const folder = document.querySelector('.folder');
const tabs = [...document.querySelectorAll('[data-page]')];
const previous = document.querySelector('#previous-page');
const next = document.querySelector('#next-page');
const soundButton = document.querySelector('#sound-toggle');
// This dossier uses the explicitly requested page and stamp animations.
const reducedMotion = { matches: false };
let index = Math.max(0, pages.findIndex(page => page.id === location.hash.slice(1)));
let transitioning = false;
let pending = null;
let soundEnabled = false; // sound removed
let audio;
let noiseBuffer;

function unlockSound() {
  if (!soundEnabled) return;
  try {
    if (!audio) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audio = new Audio();
      noiseBuffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * .8), audio.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < samples.length; i++) {
        last = (last + (Math.random() * 2 - 1) * .3) / 1.3;
        samples[i] = last;
      }
    }
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch { /* Visual navigation remains usable without audio support. */ }
}

function playPaper(backward) {
  window.pfSfx && pfSfx('page_resume_flip', backward ? .85 : 1, backward ? 1.15 : 1);
  const length = backward ? .85 : 1.1;
  if (!soundEnabled || !audio || audio.state !== 'running') return;
  const now = audio.currentTime;
  const noise = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  noise.buffer = noiseBuffer;
  noise.loop = true;
  noise.playbackRate.value = backward ? .92 : 1.08;
  filter.type = 'bandpass';
  filter.Q.value = .7;
  filter.frequency.setValueAtTime(600, now);
  filter.frequency.exponentialRampToValueAtTime(3500, now + length * .5);
  filter.frequency.exponentialRampToValueAtTime(1000, now + length);
  gain.gain.setValueAtTime(.001, now);
  gain.gain.exponentialRampToValueAtTime(.27, now + length * .4);
  gain.gain.exponentialRampToValueAtTime(.001, now + length);
  noise.connect(filter).connect(gain).connect(audio.destination);
  noise.start(now);
  noise.stop(now + length + .15);
}

function playStamp() {
  window.pfSfx && pfSfx('page_resume_stamp', 1);
  if (!soundEnabled || !audio || audio.state !== 'running') return;
  const now = audio.currentTime;
  const master = audio.createGain();
  master.gain.value = .6;
  master.connect(audio.destination);
  // A low wooden thump, the rubber pad hit and a brief mechanical click.
  for (const [frequency, volume, length] of [[115,.6,.22],[62,.38,.26]]) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(30, now + length);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(.001, now + length);
    oscillator.connect(gain).connect(master);
    oscillator.start(now); oscillator.stop(now + length);
  }
  const noise = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  noise.buffer = noiseBuffer;
  filter.type = 'lowpass'; filter.frequency.value = 1700;
  gain.gain.setValueAtTime(.5, now);
  gain.gain.exponentialRampToValueAtTime(.001, now + .09);
  noise.connect(filter).connect(gain).connect(master);
  noise.start(now); noise.stop(now + .12);
}

function playLift() {
  if (!soundEnabled || !audio || audio.state !== 'running') return;
  const noise = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  const now = audio.currentTime;
  noise.buffer = noiseBuffer;
  filter.type = 'bandpass';filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(700,now);
  filter.frequency.exponentialRampToValueAtTime(1800,now+.12);
  gain.gain.setValueAtTime(.001,now);
  gain.gain.exponentialRampToValueAtTime(.16,now+.01);
  gain.gain.exponentialRampToValueAtTime(.001,now+.15);
  noise.connect(filter).connect(gain).connect(audio.destination);
  noise.start(now);noise.stop(now+.2);
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function render() {
  const page = pages[index];
  content.innerHTML = page.html;
  sheet.dataset.page = page.id;
  document.querySelector('#ink-stamp').textContent = page.stamp;
  document.querySelector('#ink-stamp').classList.remove('visible');
  paper.querySelectorAll('.ink-dot').forEach(dot => dot.remove());
  tabs.forEach(tab => {
    if (navigationReady && tab.dataset.page === page.id) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });
  previous.disabled = index === 0;
  next.disabled = index === pages.length - 1;
  document.querySelector('#page-counter').innerHTML = `0${index + 1} <span>/ 03</span>`;
  document.title = `${page.title} — Oybek Karimjonov`;
}

const easeInOut = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

function makeFace(source) {
  const face = document.createElement('div');
  face.className = 'leaf-face leaf-front';
  const copy = source.cloneNode(true);
  copy.removeAttribute('id');
  copy.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
  if (copy.classList.contains('opening-cover')) copy.hidden = false;
  face.append(copy);
  return face;
}

/* One physical leaf pivots around the binding; the destination stays underneath. */
async function runTurn({top, bottom = null, backward = false, duration = 1100, full = false}) {
  const stage = document.createElement('div');
  stage.className = 'turn-stage';
  stage.setAttribute('aria-hidden', 'true');
  stage.inert = true;
  stage.style.height = paper.clientHeight + 'px';
  const leaf = document.createElement('div');
  leaf.className = 'leaf-turn';
  const back = document.createElement('div');
  back.className = 'leaf-face leaf-back';
  const shade = document.createElement('div');
  shade.className = 'leaf-shade';
  back.append(shade);
  leaf.append(top, back);
  if (bottom) stage.append(bottom);
  stage.append(leaf);
  paper.append(stage);
  try {
    await leaf.animate([
      {transform: `rotateY(${backward ? -180 : 0}deg)`},
      {transform: `rotateY(${backward ? 0 : -180}deg)`}
    ], {duration, easing:'cubic-bezier(.35,.05,.25,1)', fill:'forwards'}).finished;
  } finally {
    if (backward) stage.remove();
    else {
      // Leave the reverse of the turned leaf open beside the dossier.
      paper.querySelector('.open-leaf-rest')?.remove();
      bottom?.remove();
      stage.classList.replace('turn-stage', 'open-leaf-rest');
      stage.style.height = paper.clientHeight + 'px';
    }
  }
}

function reveal(delay = 300) {
  if (reducedMotion.matches) return;
  const items = content.querySelectorAll('.page-intro > *, .experience-row, .skills-table > div, .small-heading, .language-row span, .education-block, .achievement-list li, .interests');
  items.forEach((item, i) => item.animate(
    [{opacity:0, transform:'translateY(10px)'}, {opacity:1, transform:'none'}],
    {duration:450, delay:delay + i * 60, easing:'cubic-bezier(.2,.7,.2,1)', fill:'backwards'}
  ));
}

async function stamp() {
  const ink = document.querySelector('#ink-stamp');
  if (reducedMotion.matches) {
    ink.classList.add('visible');
    playStamp();
    return;
  }
  const bounds = paper.getBoundingClientRect();
  const target = ink.getBoundingClientRect();
  const cx = target.left - bounds.left + target.width / 2;
  const cy = target.top - bounds.top + target.height / 2;
  const w = ink.offsetWidth + 24, h = ink.offsetHeight + 20;
  tool.getAnimations().forEach(animation => animation.cancel());
  tool.innerHTML = '<div class="stamp-shadow"></div><div class="stamp-base"></div><div class="stamp-grip"></div>';
  tool.style.cssText = `left:${cx}px;top:${cy}px;--w:${w}px;--h:${h}px`;
  const shadow = tool.querySelector('.stamp-shadow');
  const timing = {duration:260, easing:'cubic-bezier(.6,0,.9,.55)', fill:'forwards'};
  shadow.animate([
    {transform:'translate(70px,95px) scale(1.2)', opacity:.15, filter:'blur(20px)'},
    {transform:'translate(3px,4px) scale(1)', opacity:.6, filter:'blur(2px)'}
  ], timing);
  const down = tool.animate([
    {opacity:0, transform:'translate(110px,-150px) rotate(-1deg) scale(2.1)'},
    {opacity:1, transform:'translate(50px,-70px) rotate(-6deg) scale(1.5)', offset:.4},
    {opacity:1, transform:'translate(0,0) rotate(-9deg) scale(1)'}
  ], timing);
  await down.finished;
  // Impact: thud, ink, shock ring, splatter and a nudge of the whole sheet.
  playStamp();
  ink.classList.add('visible');
  ink.animate([
    {opacity:0, transform:'rotate(-9deg) scale(1.1)', filter:'blur(3px)'},
    {opacity:.95, transform:'rotate(-9deg) scale(.975)', filter:'blur(.5px)', offset:.55},
    {opacity:.9, transform:'rotate(-9deg) scale(1)', filter:'blur(0)'}
  ], {duration:260, easing:'ease-out'});
  const ring = document.createElement('div');
  ring.className = 'ink-ring';
  ring.style.cssText = `left:${cx}px;top:${cy}px;width:${w}px;height:${h}px`;
  paper.append(ring);
  ring.animate([{transform:'translate(-50%,-50%) rotate(-9deg) scale(1)', opacity:.7},
    {transform:'translate(-50%,-50%) rotate(-9deg) scale(1.5)', opacity:0}], {duration:550, easing:'ease-out'}).finished.then(() => ring.remove());
  for (let i = 0; i < 9; i++) {
    const dot = document.createElement('span');
    const angle = Math.random() * Math.PI * 2, reach = Math.max(w, h) / 2 + 4 + Math.random() * 20, size = 1.5 + Math.random() * 3;
    dot.className = 'ink-dot';
    const x = Math.max(8, Math.min(paper.clientWidth - size - 8, cx + Math.cos(angle) * reach * 1.25));
    const y = Math.max(8, cy + Math.sin(angle) * reach * .7);
    dot.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
    paper.append(dot);
    dot.animate([{opacity:0, transform:'scale(0)'}, {opacity:.55, transform:'scale(1)'}], {duration:200, delay:Math.random() * 80, fill:'backwards'});
  }
  paper.animate([{transform:'translateY(0)'},{transform:'translateY(3px)'},{transform:'translateY(-1px)'},{transform:'translateY(0)'}], {duration:220});
  tool.animate([{transform:'translate(0,0) rotate(-9deg) scale(1)'},{transform:'translate(0,1px) rotate(-9deg) scale(.94)'}], {duration:80, fill:'forwards', easing:'ease-out'});
  await wait(80);
  playLift();
  tool.animate([
    {opacity:1, transform:'translate(0,1px) rotate(-9deg) scale(.94)'},
    {opacity:.8, transform:'translate(30px,-60px) rotate(-6deg) scale(1.4)', offset:.5},
    {opacity:0, transform:'translate(70px,-120px) rotate(-3deg) scale(1.9)'}
  ], {duration:220, easing:'ease-in', fill:'forwards'}).finished
    .then(() => tool.getAnimations().forEach(animation => animation.cancel())).catch(() => {});
}

async function turnTo(targetIndex) {
  if (!opened) return;
  if (targetIndex < 0 || targetIndex >= pages.length || targetIndex === index) return;
  if (transitioning) { pending = targetIndex; return; }
  transitioning = true;
  const backward = targetIndex < index;
  unlockSound();
  playPaper(backward);
  paper.setAttribute('aria-busy', 'true');
  const animate = !reducedMotion.matches;
  const outgoing = animate ? makeFace(sheet) : null;
  index = targetIndex;
  render();
  history.replaceState(null, '', '#' + pages[index].id);
  if (scrollY > paper.offsetTop + 40) window.scrollTo({top:Math.max(0,paper.offsetTop-24),behavior:'instant'});
  if (animate) {
    if (backward) await runTurn({top:makeFace(sheet), bottom:outgoing, backward:true, duration:850});
    else await runTurn({top:outgoing});
  } else await wait(80);
  paper.removeAttribute('aria-busy');
  document.querySelector('#page-status').textContent = `${pages[index].title}, page ${index + 1} of 3`;
  await stamp();
  transitioning = false;
  if (pending !== null) {
    const queued = pending;
    pending = null;
    if (queued !== index) turnTo(queued);
  }
}

addEventListener('hashchange', () => {
  const destination = pages.findIndex(page => page.id === location.hash.slice(1));
  if (destination !== -1) turnTo(destination);
});

tabs.forEach(tab => tab.addEventListener('click', () => turnTo(pages.findIndex(page => page.id === tab.dataset.page))));
previous.addEventListener('click', () => turnTo(index - 1));
next.addEventListener('click', () => turnTo(index + 1));
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
  if (event.key === 'ArrowRight') { event.preventDefault(); turnTo(index + 1); }
  if (event.key === 'ArrowLeft') { event.preventDefault(); turnTo(index - 1); }
});
document.addEventListener('pointerdown', unlockSound, {once:true});
document.addEventListener('keydown', unlockSound, {once:true});
soundButton?.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  soundButton.setAttribute('aria-pressed', String(soundEnabled));
  soundButton.innerHTML = soundEnabled ? 'Sound on <span aria-hidden="true">◖))</span>' : 'Sound off <span aria-hidden="true">◖</span>';
  if (soundEnabled) unlockSound();
});

const cover = document.querySelector('#opening-cover');
const openButton = document.querySelector('#open-dossier');
let opened = false;
let navigationReady = false;
// Keep the open reverse flush with the current page, including its footer.
new ResizeObserver(() => {
  const reverse = paper.querySelector('.open-leaf-rest');
  if (reverse) reverse.style.height = paper.clientHeight + 'px';
}).observe(paper);
render();
if (!reducedMotion.matches) folder.animate([{opacity:0,transform:'translateY(18px) scale(.985)'},{opacity:1,transform:'none'}],{duration:700,easing:'cubic-bezier(.2,.7,.2,1)'});
cover.hidden = false;
paper.classList.add('dossier-closed');
tabs.forEach(tab => tab.disabled = true);

openButton.addEventListener('click', async () => {
  if (opened) return;
  opened = true;
  transitioning = true;
  openButton.disabled = true;
  unlockSound();
  if (audio?.state === 'suspended') await audio.resume().catch(() => {});
  playPaper(false);
  const openingFace = reducedMotion.matches ? null : makeFace(cover);
  paper.classList.remove('dossier-closed');
  cover.hidden = true;
  if (openingFace) await runTurn({top:openingFace, duration:1300, full:true});
  await wait(reducedMotion.matches ? 0 : 40);
  await stamp();
  navigationReady = true;
  tabs.forEach(tab => {
    tab.disabled = false;
    if (tab.dataset.page === pages[index].id) tab.setAttribute('aria-current', 'page');
  });
  transitioning = false;
  document.querySelector('[data-page="' + pages[index].id + '"]').focus({preventScroll:true});
  if (pending !== null) {
    const queued = pending;
    pending = null;
    turnTo(queued);
  }
});
