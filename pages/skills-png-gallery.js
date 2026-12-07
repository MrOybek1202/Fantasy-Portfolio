import {skills} from './skills-data.js?v=v14';
import {createSkillsLoader} from './skills-intro.js?v=v14';
const skillsLoader=createSkillsLoader();
import {createWheelGesture} from './wheel-gesture.js?v=v14';
const acceptWheel=createWheelGesture();

const $=id=>document.getElementById(id),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const field=$('portal-field'),dialog=$('skill-dialog'),focus=$('skill-focus');
const sprites=[];
const files=['01-chrome-peridot','02-quartz-star','03-obsidian-ruby','04-silver-helix','05-quartz-emerald','06-silver-crescent'];
const root=document.documentElement,stops=[],buttons=[];
let motion=true,active=-2,selected=0,maxScroll=1,points=[],pointerX=0,pointerY=0,hoverIndex=-1,inspecting=false;
let raf=0,lastTime=0,elapsed=0,entryTimer=0;


skills.forEach((skill,i)=>{
  const portal=document.createElement('button');portal.type='button';portal.className='portal-sprite';portal.setAttribute('aria-label','Explore '+skill.name);portal.setAttribute('aria-haspopup','dialog');
  const image=document.createElement('img');image.src='../assets/skills/portal-png/'+files[i]+'.png';image.alt='';image.draggable=false;image.decoding='async';portal.append(image);
  const caption=document.createElement('span');caption.className='sprite-caption';caption.textContent=String(i+1).padStart(2,'0')+' / '+skill.short;portal.append(caption);
  const invite=document.createElement('span');invite.className='portal-invite';invite.innerHTML='<span class="invite-icon" aria-hidden="true">↗</span><span>Click to explore</span>';portal.append(invite);
  portal.addEventListener('click',()=>openSkill(i));
  image.addEventListener('load',()=>{portal.style.setProperty('--aspect',image.naturalWidth/image.naturalHeight);wake()});
  field.append(portal);sprites.push({button:portal,image});

  const section=document.createElement('section');section.id='chapter-'+(i+1);section.className='journey-stop';section.setAttribute('aria-label','Chapter '+(i+1)+': '+skill.name);
  const h=document.createElement('h2');h.className='sr-only';h.textContent=skill.name;section.append(h);$('journey-track').append(section);stops.push(section);
  const button=document.createElement('button');button.type='button';button.setAttribute('aria-label','Go to '+skill.name);button.setAttribute('aria-current','false');
  button.append(document.createTextNode(String(i+1).padStart(2,'0')));const text=document.createElement('span');text.textContent=skill.short;button.append(text);
  button.addEventListener('click',()=>goTo(i));$('gate-navigation').append(button);buttons.push(button);
});
function measure(){maxScroll=Math.max(1,document.documentElement.scrollHeight-innerHeight);points=[0,...stops.map(stop=>Math.min(maxScroll,stop.offsetTop))];updateChapter();wake()}
let transitionFrame=0,transitionTarget=null,pendingDirection=0;
function nearestStop(){let nearest=0;points.forEach((point,i)=>{if(Math.abs(point-scrollY)<Math.abs(points[nearest]-scrollY))nearest=i});return nearest}
function moveToStop(index,fromQueue=false){
  if(!fromQueue)pendingDirection=0;
  if(transitionFrame)cancelAnimationFrame(transitionFrame);
  transitionTarget=clamp(index,0,points.length-1);
  const from=scrollY,to=points[transitionTarget],start=performance.now(),duration=motion?1050:0;
  function advance(now){
    const t=duration?clamp((now-start)/duration):1;
    const ease=t*t*t*(t*(t*6-15)+10);
    scrollTo({top:mix(from,to,ease),behavior:'instant'});updateChapter();wake();
    if(t<1)transitionFrame=requestAnimationFrame(advance);
    else{
      transitionFrame=0;transitionTarget=null;
      if(pendingDirection){
        const next=clamp(nearestStop()+pendingDirection,0,points.length-1);pendingDirection=0;
        if(next!==nearestStop())moveToStop(next,true);
      }
    }
  }
  transitionFrame=requestAnimationFrame(advance);
}
function goTo(i){moveToStop(i+1)}

addEventListener('skillsintrostart',()=>{if(transitionFrame)cancelAnimationFrame(transitionFrame);transitionFrame=0;transitionTarget=null;pendingDirection=0;touchStartY=null});
addEventListener('wheel',event=>{
  if(!skillsLoader.done){event.preventDefault();return}
  if(dialog.open||inspecting||event.ctrlKey||Math.abs(event.deltaX)>Math.abs(event.deltaY)||!event.deltaY)return;
  event.preventDefault();
  const direction=Math.sign(event.deltaY);
  const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
  if(!acceptWheel(delta,performance.now()))return;
  if(transitionFrame){pendingDirection=direction;return}
  moveToStop(nearestStop()+direction);
},{passive:false});
let touchStartY=null;
addEventListener('touchstart',event=>{if(skillsLoader.done&&!dialog.open&&!inspecting)touchStartY=event.touches[0].clientY},{passive:true});
addEventListener('touchmove',event=>{if(touchStartY!==null&&!dialog.open)event.preventDefault()},{passive:false});
addEventListener('touchend',event=>{
  if(touchStartY===null)return;
  const distance=touchStartY-event.changedTouches[0].clientY;touchStartY=null;
  if(Math.abs(distance)>28){if(transitionFrame)pendingDirection=Math.sign(distance);else moveToStop(nearestStop()+Math.sign(distance))}
},{passive:true});
addEventListener('keydown',event=>{
  if(!skillsLoader.done)return;
  if(dialog.open||inspecting||/INPUT|TEXTAREA|SELECT/.test(event.target.tagName))return;
  const direction={ArrowDown:1,PageDown:1,ArrowUp:-1,PageUp:-1}[event.key];
  if(direction){event.preventDefault();if(transitionFrame)pendingDirection=direction;else moveToStop(nearestStop()+direction)}
});
function updateChapter(){
  const y=clamp(scrollY,0,maxScroll),intro=1-clamp(y/(innerHeight*.58));
  root.style.setProperty('--intro-opacity',intro);root.style.setProperty('--intro-y',-35*(1-intro)+'px');root.style.setProperty('--shade',1-intro);
  $('opening').inert=intro<.02;$('opening').setAttribute('aria-hidden',String(intro<.02));$('scroll-prompt').hidden=intro<.02;
  $('journey-progress').style.width=y/maxScroll*100+'%';
  let i=-1;if(y>points[1]*.42){i=0;for(let j=1;j<skills.length;j++)if(y>(points[j]+points[j+1])/2)i=j}
  if(i===active)return;active=i;
  const exploring=i>=0,s=skills[exploring?i:0];
  focus.hidden=!exploring;focus.classList.toggle('is-visible',exploring);document.body.classList.toggle('is-exploring',exploring);
  $('location-label').textContent=exploring?s.name.toUpperCase():'THE CRYSTAL PASSAGE';
  buttons.forEach((button,j)=>button.setAttribute('aria-current',String(j===i)));
  sprites.forEach((sprite,j)=>sprite.button.classList.toggle('is-current',j===Math.max(0,i)));
  root.style.setProperty('--caption-opacity',exploring?'1':'0');
  if(!exploring)return;
  $('focus-count').textContent='CHAPTER '+String(i+1).padStart(2,'0')+' / 06';$('focus-kicker').textContent=s.kicker;$('focus-title').textContent=s.name;$('focus-copy').textContent=s.copy;
  $('focus-tags').replaceChildren(...s.tags.map(text=>{const span=document.createElement('span');span.textContent=text;return span}));
}
function draw(now){
  raf=0;if(document.hidden)return;
  const dt=Math.min(.05,(now-lastTime)/1000||.033);lastTime=now;elapsed+=dt;
  const progress=clamp(scrollY/maxScroll),intro=clamp(scrollY/Math.max(1,points[1]));
  let segment=0;while(segment<points.length-2&&scrollY>points[segment+1])segment++;
  const local=clamp((scrollY-points[segment])/Math.max(1,points[segment+1]-points[segment]));
  const travel=segment===0?0:segment-1+local;
  const mobile=innerWidth<=700;
  const mainX=mobile?mix(.58,.52,intro):mix(.66,.69,intro);
  const mainY=mobile?mix(.56,.235,intro):.52;
  const mainHeight=innerHeight*(mobile?mix(.5,.33,intro):mix(.72,.83,intro));
  const parallax=0;
  sprites.forEach((sprite,i)=>{
    const distance=i-travel,future=Math.max(0,distance),past=Math.max(0,-distance);
    
    let height=mainHeight/(1+.95*future)*(1+1.45*past);
    let x=mainX-(mobile?.40:.39)*future/(1+.28*future)+past*.85;
    let y=mainY-(mobile?.025:.06)*future/(1+.4*future)+past*.08;
    let opacity=clamp(1-past*1.8)*(mobile?1-future*.15:1-future*.075);
    const drift=0;
    const button=sprite.button;
    button.hidden=opacity<.01;button.tabIndex=opacity>.2?0:-1;
    button.style.left=x*innerWidth+pointerX*9*parallax/(1+future)+'px';
    button.style.top=y*innerHeight+drift+pointerY*4*parallax/(1+future)+'px';
    button.style.height=height+'px';button.style.opacity=opacity;
    button.style.zIndex=String(100-Math.round(distance*10));
    button.style.setProperty('--sprite-scale',1);
    button.style.setProperty('--sprite-yaw',pointerX*2*parallax+'deg');
    button.style.setProperty('--sprite-blur',Math.min(1,Math.max(0,future-1)*.14)+'px');
  });
  root.style.setProperty('--bg-x',-pointerX*5*parallax+'px');root.style.setProperty('--bg-y',(-progress*22-pointerY*3*parallax)+'px');
  root.style.setProperty('--mist-x',pointerX*12*parallax+'px');root.style.setProperty('--mist-y',progress*14+'px');

}
function wake(){if(!raf)raf=requestAnimationFrame(draw)}
function openSkill(i){
  if(inspecting||dialog.open)return;selected=i;inspecting=true;
  $('dialog-image').src=sprites[i].image.src;$('dialog-number').textContent=String(i+1).padStart(2,'0');
  const s=skills[i];$('dialog-kicker').textContent='CHAPTER '+String(i+1).padStart(2,'0')+' / '+s.kicker;$('dialog-title').textContent=s.name;$('dialog-description').textContent=s.copy;
  $('dialog-tags').replaceChildren(...s.more.map(text=>{const li=document.createElement('li');li.textContent=text;return li}));
  $('dialog-project').textContent=s.project;$('dialog-proof').textContent=s.proof;$('dialog-link').href=s.link;
  $('dialog-link').firstChild.textContent=s.link==='resume.html'?'Read my résumé ':'Explore my projects ';
  $('next-gate').firstChild.textContent=i===5?'Return to the first chapter ':'Continue to the next chapter ';
  document.body.style.overflow='hidden';wake();entryTimer=setTimeout(()=>{entryTimer=0;dialog.showModal()},motion?260:0);
}
$('open-gate').addEventListener('click',()=>{if(active>=0)openSkill(active)});
$('close-dialog').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{inspecting=false;hoverIndex=-1;document.body.style.overflow='';measure()});
dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close()}});
$('next-gate').addEventListener('click',()=>{dialog.close();goTo((selected+1)%skills.length)});
addEventListener('keydown',event=>{if(event.key==='Escape'&&inspecting&&!dialog.open){clearTimeout(entryTimer);entryTimer=0;inspecting=false;document.body.style.overflow='';wake()}});
addEventListener('scroll',()=>{updateChapter();wake()},{passive:true});addEventListener('resize',measure);
document.addEventListener('visibilitychange',()=>{lastTime=performance.now();if(!document.hidden)wake()});
reduced.addEventListener('change',()=>{motion=!reduced.matches;wake()});
addEventListener('pagehide',event=>{if(event.persisted)return;if(raf)cancelAnimationFrame(raf);if(entryTimer)clearTimeout(entryTimer)},{once:true});
addEventListener('pageshow',event=>{if(event.persisted){measure();wake()}});
measure();
const images=[...document.querySelectorAll('#landscape,#intro-rock-texture,.portal-sprite img')];
await skillsLoader.load(images);
root.dataset.skillsWorld='png';root.dataset.modelsLoaded='0';root.dataset.portalImages=String(sprites.length);wake();
