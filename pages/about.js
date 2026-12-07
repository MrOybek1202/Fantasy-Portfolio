document.documentElement.classList.add('js');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('.hero');
const statue = hero.querySelector('.hero-statue img');
const titleLines = [...hero.querySelectorAll('h1 > span')];
const intro = [...hero.querySelectorAll('.hero-intro, .explore')];

hero.classList.add('hero-waiting');

function reveal(element, x, y, duration, delay = 0) {
  const reduced = motion.matches;
  const scale = reduced ? .43 : 1;
  return element.animate([
    {opacity:0,transform:`translate(${x*scale}px,${y*scale}px)`},
    {opacity:1,transform:'none'}
  ],{
    duration:Math.round(duration*(reduced?.80:1.12)),
    delay:reduced?Math.round(delay*.74):delay,
    easing:'cubic-bezier(.37,.12,.22,1)',
    fill:'backwards'
  });
}

let heroVisible=false, heroAnimations=[], introRun=0;
const heroObserver = new IntersectionObserver(entries => {
  const {intersectionRatio}=entries[0];
  if(intersectionRatio===0){
    heroVisible=false;
    return;
  }
  if(intersectionRatio<.14||heroVisible)return;
  heroVisible=true;
  const run=++introRun;
  heroAnimations.forEach(animation=>animation.cancel());
  hero.classList.remove('hero-waiting');
  heroAnimations=[
    ...titleLines.map((line,index)=>reveal(line,0,54,920,160+index*150)),
    ...intro.map((element,index)=>reveal(element,0,35,680,610+index*135))
  ];
  if(statue){
    statue.classList.add('statue-waiting');
    statue.decode().catch(()=>{}).then(()=>{
      if(run!==introRun)return;
      statue.classList.remove('statue-waiting');
      heroAnimations.push(reveal(statue,142,0,1280,80));
    });
  }
},{threshold:[0,.14]});
heroObserver.observe(hero);

const sectionObserver = new IntersectionObserver(entries => {
  for(const entry of entries){
    if(!entry.isIntersecting)continue;
    const element=entry.target;
    element.classList.add('visible');
    const delay=Number(element.dataset.revealDelay||0);
    reveal(element,0,element.matches('h2,.origin-heading')?44:27,760,delay);
    sectionObserver.unobserve(element);
  }
},{threshold:.12});
document.querySelectorAll('.reveal').forEach(element=>sectionObserver.observe(element));
