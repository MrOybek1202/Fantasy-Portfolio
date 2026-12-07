const CFG={dir:"Artificial Intelligence Solutions & Applications",desc:"3D basketball. Your ball. Your style.",role:"FRONTEND & 3D · REACT / THREE.JS / GSAP"};
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const mobileStory=document.createElement('section');mobileStory.className='mobile-story';mobileStory.setAttribute('aria-label','Current chapter');mobileStory.innerHTML='<small></small><h2></h2><p></p>';document.body.append(mobileStory);
const chapterCopy=[['01 / ORIGIN','One step at a time.','From Shahrisabz, with curiosity. Every new skill starts with the next step.'],['02 / EDUCATION','Building what I study.','PDP University, Tashkent · 2026–present. Artificial Intelligence Solutions & Applications. AI Grant: 78/100.'],['03 / PROJECT WORK','From study to practice.','Slam Dunk Store — an interactive 3D basketball store with a custom ball configurator and scroll storytelling. React, Three.js and GSAP.'],['04 / WHAT’S NEXT','The next chapter.','More ideas to explore. More things to build. Discover my projects or read the story so far.']];
let activeChapter=-1;
const $=id=>document.getElementById(id),e={};document.querySelectorAll('#S [id]').forEach(n=>e[n.id]=n);
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=x=>x*x*(3-2*x),sg=(t,a,b)=>cl((t-a)/(b-a)),Q=(t,a,b)=>ss(sg(t,a,b)),mx=(a,b,k)=>a+(b-a)*k,
ob=x=>1+2.7*Math.pow(x-1,3)+1.7*Math.pow(x-1,2),rnd=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const tf=(el,x,y,r=0,s=1,sy=s)=>el.setAttribute('transform',`translate(${x} ${y}) rotate(${r}) scale(${s} ${sy})`),
tfc=(el,x,y,r,s)=>el.setAttribute('transform',`translate(${x} ${y}) rotate(${r}) scale(${s}) translate(-800 -450)`),
vs=(el,v)=>{el.style.display=v?'':'none'};
const stepCount=7;
const U=t=>stepCount*Q(t,3,6.8);
const roadStart=Gait.tread(stepCount);
const runDistance=t=>1250*Q(t,6.8,9.1);
e.dir.textContent=CFG.dir;e.dsc.textContent=CFG.desc;e.rol.textContent=CFG.role;
e.c2.append(e.studyRest,e.learningPose);
let stairEdge='',stairTops='',stairRisers='',stairNoses='';
for(let i=-14;i<=stepCount;i++){
  const [x,y]=Gait.tread(i);
  const left=x-59,right=x+59,depthX=155,depthY=-48;
  stairEdge+=(i===-14?'M':'V'+y+' L')+left+' '+y+' h118 ';
  stairTops+=`<path d="M${left} ${y}l${depthX} ${depthY}h118l${-depthX} ${-depthY}Z"/>`;
  if(i<stepCount)stairRisers+=`<path d="M${right} ${y}l${depthX} ${depthY}v-58l${-depthX} ${-depthY}Z"/>`;
  stairNoses+=`M${left} ${y}h118 `;
}
e.stairs.innerHTML='<g fill="#263d65">'+stairRisers+'</g><g fill="#dfd5bd" stroke="#c2b79f" stroke-width="1">'+stairTops+'</g><path d="'+stairEdge+'v1800 H-1600 Z" fill="url(#cityPrint)" stroke="#293d65" stroke-width="3"/><path d="'+stairNoses+'" fill="none" stroke="#faf2df" stroke-width="3"/>';
e.road.innerHTML='<path d="M0 0 H3400 V1900 H0 Z" fill="url(#cityPrint)"/><path d="M0 0 L155 -48 H3555 L3400 0Z" fill="#dfd5bd"/><path d="M0 0 H3400" fill="none" stroke="#faf2df" stroke-width="5"/><path d="M110 -22 H3500" stroke="#9f978b" stroke-width="3" stroke-dasharray="47 70"/>';
let h='';
for(let i=0;i<16;i++)h+=`<rect x="${i%2?1540:34}" y="${Math.floor(i/2)*70-70}" width="26" height="40" rx="6"/>`;
e.spr.innerHTML=h;h='';
for(let i=0;i<18;i++){const a=rnd(i)*1600,b=rnd(i+30)*900;h+=`<path d="M${a} ${b}L${a+rnd(i+5)*500-250} ${b+rnd(i+8)*500-250}" stroke="${i%2?'#fff':'#000'}" stroke-opacity=".25" stroke-width="3"/>`}
e.fold.innerHTML=h;h='';
{let a='',b='';for(let i=0;i<=18;i++){const t=i/18,x=1100-600*t+(i%2?9:-9),y=900*t;a+=(i?'L':'M')+x+' '+y;b+=(i?'L':'M')+(x+(i%2?-5:5))+' '+y}e.ez1.setAttribute('d',a);e.ez2.setAttribute('d',b)}
e.fold.style.opacity=0;

const svgNamespace='http://www.w3.org/2000/svg';
// Rotate the hand as a rigid cutout, with cuff overlap covering the wrist join.
function waveNode(tag,attributes,parent){
  const element=document.createElementNS(svgNamespace,tag);
  for(const [key,value] of Object.entries(attributes))element.setAttribute(key,value);
  parent.append(element);
  return element;
}
const waveDefs=document.querySelector('#S defs');
const waveBodyClip=waveNode('clipPath',{id:'wave-body-refined'},waveDefs);
waveNode('polygon',{points:'0,0 125,0 125,79 235,79 235,470 0,470'},waveBodyClip);
const waveHandClip=waveNode('clipPath',{id:'wave-hand-refined'},waveDefs);
waveNode('rect',{x:125,y:0,width:110,height:83},waveHandClip);
const wavePosition=waveNode('g',{transform:'translate(-117 -442)'},e.p9);
const waveAttributes={href:'../assets/experience/wave-hand-refined-v18.webp',width:235,height:470};
waveNode('image',{...waveAttributes,'clip-path':'url(#wave-body-refined)'},wavePosition);
const waveHand=waveNode('g',{},wavePosition);
waveNode('image',{...waveAttributes,'clip-path':'url(#wave-hand-refined)'},waveHand);
const dust=document.createElementNS(svgNamespace,'g');
e.cam.insertBefore(dust,e.hero);
const motes=Array.from({length:24},(_,i)=>{
  const mote=document.createElementNS(svgNamespace,'ellipse');
  mote.setAttribute('fill',['#bea784','#dfcdb1','#c6ad90'][i%3]);
  mote.setAttribute('rx',3+rnd(i+4)*12);mote.setAttribute('ry',2+rnd(i+7)*6);
  dust.append(mote);
  return mote;
});
function skidDust(t,x,y){
  const age=t-8.65;
  dust.style.display=age>=0&&age<1.1?'':'none';
  if(age<0||age>=1.1)return;
  motes.forEach((mote,i)=>{
    const delay=rnd(i+23)*.27,life=cl((age-delay)/.82);
    mote.setAttribute('cx',x+112-life*(60+170*rnd(i+3)));
    mote.setAttribute('cy',y-3-Math.sin(Math.PI*life)*(14+43*rnd(i+5)));
    mote.setAttribute('opacity',age<delay?0:.72*(1-life));
  });
}
function originShot(t){
  const u=U(t),[sx,sy]=Gait.tread(u),distance=runDistance(t);
  const travel=distance/1250,turn=Q(t,9.18,10.45);
  const x=sx+distance;
  const climbing=t<6.8,braking=t>=8.65,frontal=t>=9.89,waving=t>=10.52;
  Gait.render(u,climbing?1:0);
  Gait.run(x,sy,travel*4.5,!climbing&&!frontal,braking);
  skidDust(t,x,sy);
  e.hs.setAttribute('transform',`translate(${x} ${sy}) scale(1.29)`);
  e.p0.style.opacity=frontal&&!waving?1:0;
  e.p9.style.opacity=waving?1:0;
  waveHand.setAttribute('transform',`rotate(${7*Math.sin(4*Math.PI*sg(t,10.52,11.48))} 159 80)`);
  const follow=Q(t,3,5.1),screenX=mx(1070,670,follow)+130*turn;
  const zoom=.76+.26*follow;
  const projection=Math.cos(turn*1.13);
  e.cam.setAttribute('transform',`translate(${screenX} ${mx(715,735,turn)}) scale(${zoom}) translate(${-x} ${-sy})`);
  e.terrain.setAttribute('transform',`translate(${x} 0) scale(${projection} 1) translate(${-x} 0)`);
  e.road.setAttribute('transform',`translate(${roadStart[0]+59} ${roadStart[1]}) scale(${Q(t,6.35,6.94)} 1) skewX(${turn*35})`);
  tf(e.sun,1050-110*follow-270*travel-220*turn,330-40*turn);
  e.ttl.style.opacity=1-Q(t,3.1,4.4);
  e.hand.style.opacity=1-Q(t,3.15,4.5);
  e.hand.setAttribute('transform',`translate(0 ${-10*follow})`);
}
function R(t){const f=Math.floor(t*24);
const chapter=t<12?0:t<16.8?1:t<21.4?2:3;
if(chapter!==activeChapter){activeChapter=chapter;$('stage').dataset.chapter=String(chapter);const [label,title,copy]=chapterCopy[chapter];mobileStory.querySelector('small').textContent=label;mobileStory.querySelector('h2').textContent=title;mobileStory.querySelector('p').textContent=copy}
document.querySelectorAll('[data-time]').forEach((button,i)=>button.setAttribute('aria-current',String(i===chapter)));
e['education-detail'].style.opacity=Q(t,13.8,14.3)*(1-Q(t,15,15.5));
e.studyRest.style.opacity=Q(t,12.0,12.6)*(1-Q(t,13.2,13.8));
e.thinking.style.opacity=Q(t,17.3,18)*(1-Q(t,19.8,20.25));
e.leanPose.style.opacity=Q(t,21.6,22.1);
e.learningPose.style.opacity=Q(t,13.2,13.8)*(1-Q(t,15,15.6));
tf(e.learningPose,930,370+60*(1-Q(t,13.2,13.8)),0,1);
e.otherWork.style.opacity=Q(t,18.5,19.1)*(1-Q(t,20,20.5));
const cv=t<3.02;vs(e.countdownShell,cv);
$('stage').dataset.intro=String(t<2.8);
e.countdownBackdrop.style.opacity=1-Q(t,2,2.8);
vs(e.cdL,cv);vs(e.cdR,cv);
if(cv){const dx=800*Q(t,2,2.8),ph=(t%.6667)/.6667,n=t<.6667?3:t<1.3333?2:1,th=t>2?6.2831:Math.min(ph*6.2832,6.2831);
tf(e.cdL,-dx,0);tf(e.cdR,dx,0);e.num.textContent=n;tf(e.num,800,650,0,1+.12*Math.exp(-ph*9*(t<2?1:9)));
e.sec.setAttribute('d',`M800 450L800 150A300 300 0 ${th>3.1416?1:0} 1 ${800+300*Math.sin(th)} ${450-300*Math.cos(th)}Z`);
tf(e.cdj,(rnd(f)-.5)*7,(rnd(f+9)-.5)*7);e.cdj.style.opacity=.82+.18*rnd(f+3);e.cdb.style.opacity=(1-Q(t,0,.5))*.95;
for(let i=0;i<3;i++){const x=rnd(f*3+i)*1600;e['s'+i].setAttribute('d',rnd(f+i*7)>.4?`M${x} 0V900`:'')}
e.spr.setAttribute('transform',`translate(0 ${(t*320)%70})`)}
vs(e.mU,t<11.5);const cutv=t>=11.5&&t<13.1;vs(e.mL,cutv);vs(e.mR,cutv);vs(e.eL,cutv);vs(e.eR,cutv);
if(cutv){const d=1150*Q(t,11.5,12.9);tf(e.mL,-.83*d,-.55*d);tf(e.mR,.83*d,.55*d);tf(e.eL,-.83*d,-.55*d);tf(e.eR,.83*d,.55*d)}

originShot(t);
const c2=t>=11.4&&t<22.4;vs(e.c2,c2);e.c2.children[0].style.opacity=t<16.8?1:0;e.c2.children[1].style.opacity=t<16.8?1:0;[e.t1,e.t2,e.t3,e.t4,e.big].forEach(el=>vs(el,t<16.8));vs(e.pg,t<21.05);
if(c2){const en=(el,a,x,y)=>{const k=ob(sg(t,a,a+.55));el.style.opacity=cl(k*2);tf(el,x,y+90*(1-k),-2*(1-k))};
e.big.style.opacity=Q(t,11.6,12)*(1-Q(t,12.6,13));en(e.t1,13,110,300);en(e.t2,13.25,110,500);en(e.t3,13.55,110,625);en(e.t4,13.8,110,730);
const k=ob(sg(t,13.3,14.3));let px=1270,py=t<14.3?mx(-300,470,k):470,pr=t<14.3?mx(26,6,k):6+Math.sin(t*2)*.6;
const zk=Q(t,15,16.6);vs(e.ph,t>13.25);px=mx(px,800,zk);py=mx(py,450,zk);pr=mx(pr,0,Q(t,15,16.2));tfc(e.ph,px,py,pr,.27*Math.pow(1/.27,zk));
vs(e.card,t>16.9);const c=ob(sg(t,17,17.7)),it=(el,a,x,y)=>{const q=Q(t,a,a+.5);el.style.opacity=q;tf(el,x,y+30*(1-q))};
tf(e.card,mx(-500,560,c),500,-2.5);it(e.ct,17.3,-410,-200);it(e.pn,17.55,-410,-40);it(e.pd,18.3,-410,70);it(e.pr,19,-410,210);e.ul.setAttribute('width',640*Q(t,18,18.7));
const ck=sg(t,20,20.9);e.pg.setAttribute('filter',ck>0?'url(#cr)':'none');e.crd.setAttribute('scale',150*Q(t,20,20.9));
e.pg.setAttribute('transform',`translate(800 450) rotate(${-16*ck}) skewX(${7*ck}) scale(${1-.62*Q(t,20,20.9)}) translate(-800 -450)`);e.fold.style.opacity=.3*Q(t,20,20.5);e.tx.style.opacity=Q(t,20,20.55);e.pg.style.opacity=1-Q(t,20.75,21.0)}
vs(e.ball,t>20.7&&t<21.7);if(t>20.7){const fl=Math.pow(sg(t,21,21.55),2);tf(e.ball,mx(800,1780,fl),mx(450,-200,fl),540*fl,mx(1,.55,fl));e.ball.style.opacity=Q(t,20.75,21)}
const fv=t>=21.2;vs(e.c4,fv);
if(fv){e.cwc.setAttribute('r',2400*Q(t,21.25,22.3));const ln=(el,a,y)=>{const k=ob(sg(t,a,a+.6));el.style.opacity=cl(k*2);tf(el,800,y+160*(1-k))};ln(e.f1,21.75,400);ln(e.f2,22,640);ln(e.f3,22.55,780);tf(e.ring,1350,150,t*10)}

if(f!==R.f){R.f=f;grain(t)}
const nm=[[0,'A life in motion'],[2,'Shahrisabz · The beginning'],[3,'One step at a time'],[6.8,'The open road'],[9.1,'A new perspective'],[11.5,'Turning the page'],[13,'Tashkent · PDP University'],[15,'From study to practice'],[17,'Slam Dunk Store'],[20,'Making room for what’s next'],[21.5,'The next chapter']].filter(a=>t>=a[0]).pop();
$('tc').textContent=nm[1];$('rf').style.height=cl((t-2.8)/21.2)*100+'%';$('hn').style.opacity=scrollY<40?1:0}

const gc=$('gr').getContext('2d'),gi=gc.createImageData(320,180);
function grain(t){const d=gi.data;for(let i=0;i<d.length;i+=4){d[i]=d[i+1]=d[i+2]=Math.random()*255;d[i+3]=255}gc.putImageData(gi,0,0);$('gr').style.opacity=mx(.5,.12,Q(t,2.4,4))}

// Sound comes from the world's audio engine (assets/audio): the 3-2-1 intro starts with the countdown,
// and the paper crumples at t=20 (the page is balled up and thrown away).
const EV=[],ev=(t,fn)=>EV.push([t,fn]);
ev(20,()=>window.pfSfx&&pfSfx('page_experience_crumple',1));

// Input advances the story at 125% of the previous preview speed.
// No destination queue: unused scroll distance is discarded each frame.
const playbackSpeed=1.25/1.1;
const waveEnd=11.5,storyStart=2.8;
// Convert to a uniform clock so crossing the wave boundary stays smooth.
const scrollClock=t=>t<=waveEnd?t:(waveEnd+(t-waveEnd)/1.3);
const scrollTime=t=>t<=waveEnd?t:(waveEnd+(t-waveEnd)*1.3);
let prev=0,frame=0,pendingScroll=0,lastInput=0,lastFrame=0,goal=null;
let introDone=false,introElapsed=0,introLast=performance.now();let introSound=false;
const maxScroll=()=>Math.max(1,$('track').offsetHeight-innerHeight);
const storyScroll=()=>cl((prev-storyStart)/(24-storyStart))*maxScroll();
function syncScroll(){scrollTo({top:storyScroll(),behavior:'instant'})}
function renderTime(t){
  const before=prev;
  prev=cl(t,0,24);R(prev);
  EV.forEach(([at,play])=>{if(before<at&&prev>=at&&prev-before<.8)play()});
  syncScroll();
}
// Wheel / keyboard: queue a target and glide to it over many frames, like a finger drag does.
function glideBy(px){
  if(!px||document.hidden)return;
  if(!introDone){syncScroll();return}
  const base=goal===null?prev:goal;
  goal=cl(base+px/maxScroll()*(24-storyStart),storyStart,24);
  wake();
}
function requestScroll(delta){
  if(!delta||document.hidden)return;
  if(!introDone){syncScroll();return}
  const now=performance.now();
  // A fresh gesture starts its clock now, never using the elapsed idle time.
  if(now-lastInput>100)lastFrame=now;
  lastInput=now;pendingScroll+=delta;wake();
}
function fr(){
  frame=0;
  const now=performance.now(),dt=cl((now-lastFrame)/1000,0,.05);
  lastFrame=now;
  if(!introDone){
    if(!introSound&&!document.hidden){introSound=true;window.pfSfx&&pfSfx('page_experience_intro',1);}
    if(!document.hidden)introElapsed+=cl((now-introLast)/1000,0,.1);
    introLast=now;
    renderTime(Math.min(storyStart,introElapsed<3?introElapsed*2/3:2+(introElapsed-3)/1.1));
    introDone=prev>=storyStart;
    pendingScroll=0;
    if(!introDone&&!document.hidden)wake();
    return;
  }
  if(goal!==null){
    const sp=playbackSpeed*1.6,diff=scrollClock(goal)-scrollClock(prev);
    if(Math.abs(diff)<.003){renderTime(goal);goal=null;return}
    renderTime(cl(scrollTime(scrollClock(prev)+cl(diff,-sp*dt,sp*dt)),storyStart,24));
    wake();return;
  }
  const requested=pendingScroll/maxScroll()*(24-storyStart);
  pendingScroll=0;
  if(!document.hidden&&now-lastInput<=100){
    const clockDelta=scrollClock(cl(prev+requested,storyStart,24))-scrollClock(prev);
    renderTime(cl(scrollTime(scrollClock(prev)+cl(clockDelta,-playbackSpeed*dt,playbackSpeed*dt)),storyStart,24));
  }else syncScroll();
  // Only another input event can request another frame.
}
function wake(){if(!frame)frame=requestAnimationFrame(fr)}
addEventListener('wheel',event=>{
  if(event.ctrlKey)return;
  event.preventDefault();
  glideBy(event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1));
},{passive:false});
let touchY=null;
addEventListener('touchstart',event=>{goal=null;touchY=event.touches.length===1?event.touches[0].clientY:null},{passive:true});
addEventListener('touchmove',event=>{
  if(touchY===null||event.touches.length!==1)return;
  event.preventDefault();
  const y=event.touches[0].clientY;requestScroll(touchY-y);touchY=y;
},{passive:false});
addEventListener('touchend',()=>{touchY=null},{passive:true});
addEventListener('touchcancel',()=>{touchY=null},{passive:true});
addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||event.target.closest('input,textarea,select,[contenteditable]'))return;
  if(event.key===' '&&event.target.closest('button,a'))return;
  const delta={ArrowDown:100,ArrowUp:-100,PageDown:innerHeight,PageUp:-innerHeight,
    ' ':event.shiftKey?-innerHeight:innerHeight,Home:-maxScroll(),End:maxScroll()}[event.key];
  if(delta===undefined)return;
  event.preventDefault();glideBy(delta);
});
// Native scrollbar dragging also goes through the same speed limit.
addEventListener('scroll',()=>{
  const delta=scrollY-storyScroll();
  if(Math.abs(delta)>1)requestScroll(delta);
},{passive:true});
document.querySelectorAll('[data-time]').forEach(button=>button.addEventListener('click',()=>{
  if(!introDone)return;
  pendingScroll=0;goal=null;renderTime(Number(button.dataset.time));
}));
document.addEventListener('visibilitychange',()=>{pendingScroll=0;lastInput=0;lastFrame=introLast=performance.now();if(!document.hidden&&!introDone)wake()});
addEventListener('resize',()=>{R(prev);syncScroll()});
if('scrollRestoration' in history)history.scrollRestoration='manual';
R(0);syncScroll();wake();
