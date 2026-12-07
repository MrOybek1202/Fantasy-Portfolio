(() => {
 const TAU=Math.PI*2,PER_TURN=6,N=PER_TURN*PROJECTS.length,STEP=35,ANGLE=TAU/PER_TURN,TOTAL=N*STEP;
 const gallery=document.querySelector('#gallery'),space=document.querySelector('#space');
 const modal=document.querySelector('#project-dialog'),shell=modal.querySelector('.detail-shell'),indexDialog=document.querySelector('#index-dialog');
 const hover=document.querySelector('#hover-caption'),status=document.querySelector('#gallery-status');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const state={spin:.25,targetSpin:.25,scroll:-1.7,targetScroll:-1.7,auto:true,dragging:false,pauseUntil:0,selected:null,transition:false,landing:false,last:0,focused:false};
 const cards=[];let radius=480,frame=0,pointer=null,suppressClick=false,frameCount=0,renderer=null,sceneReady=false,hoverPoint=null;
 const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const mod=(n,m)=>(n%m+m)%m;
 function imageURL(project){return project.image||`../assets/projects/${project.art}.svg`}
 function cardMarkup(project){return `<img class="gallery-photo" src="${escapeHTML(imageURL(project))}" alt="" draggable="false">`}

 for(let i=0;i<N;i++){
  const project=PROJECTS[i%PROJECTS.length],el=document.createElement('button');el.type='button';el.className='project-window';el.dataset.slot=String(i);el.dataset.project=project.id;el.setAttribute('aria-label',`Open ${project.name}`);el.innerHTML=cardMarkup(project);space.append(el);
  const card={el,project,i,theta:0,y:0,front:false};cards.push(card);
  el.addEventListener('click',()=>{if(!suppressClick&&!state.dragging)openProject(card)});
  el.addEventListener('pointerenter',()=>showHover(card));el.addEventListener('pointerleave',()=>hover.classList.remove('visible'));
  el.addEventListener('focus',()=>showHover(card));el.addEventListener('blur',()=>hover.classList.remove('visible'));
  el.addEventListener('pointermove',event=>{const r=el.getBoundingClientRect();el.style.setProperty('--light-x',`${(event.clientX-r.left)/Math.max(r.width,1)*100}%`);el.style.setProperty('--light-y',`${(event.clientY-r.top)/Math.max(r.height,1)*100}%`)});
 }
 function resize(){renderer?.resize();radius=innerWidth<650?Math.max(280,innerWidth*.72):Math.min(560,Math.max(420,innerWidth*.36));space.style.transform=`translateZ(${-radius-95}px) rotateX(-4deg)`;renderCards()}
 function renderCards(dt=.016){for(const card of cards){
  const y=-(mod(Math.floor(card.i/PER_TURN)*PER_TURN*STEP-state.scroll*90+TOTAL/2,TOTAL)-TOTAL/2);
  const theta=card.i*ANGLE+Math.floor(card.i/PER_TURN)*.48+state.spin+state.scroll*.65,front=Math.cos(theta),depth=(front+1)*.5;
  card.theta=theta;card.y=y;card.turnHeight=PER_TURN*STEP;card.front=front>.08;
  if(!sceneReady)card.el.style.transform=`translate3d(${Math.sin(theta)*radius}px,${y}px,${Math.cos(theta)*radius}px) rotateY(${theta}rad) translate(-50%,-50%)`;
  if(!sceneReady){card.el.style.opacity=String(.18+depth*.82);card.el.style.filter=`brightness(${.58+depth*.42})`;}
  const interactive=front>.08&&Math.abs(y)<innerHeight*.72&&state.selected!==card;
  card.el.style.pointerEvents=interactive&&!sceneReady?'auto':'none';card.el.tabIndex=interactive?0:-1;
 }if(sceneReady){if(hoverPoint&&!pointer&&!modal.open&&!indexDialog.open){const picked=renderer.pick(hoverPoint.x,hoverPoint.y);if(picked!==renderer.hover){renderer.hover=picked;if(picked)showHover(picked);else hover.classList.remove('visible');}}renderer.draw(cards,{modalOpen:modal.open,selected:state.selected,dt});}}
 function tick(now){frame=0;if(document.hidden)return;const dt=Math.min((now-(state.last||now))/1000,.05);state.last=now;
  if(!state.landing){
   if(state.auto&&!pointer&&!state.focused&&(modal.open||now>state.pauseUntil)){state.targetSpin+=dt*.12;}
   const blend=1-Math.exp(-dt*9);state.spin+=(state.targetSpin-state.spin)*blend;state.scroll+=(state.targetScroll-state.scroll)*blend;
  }
  renderCards(dt);frameCount++;frame=requestAnimationFrame(tick);
 }
 function wake(){if(!frame){state.last=0;frame=requestAnimationFrame(tick)}}
 function manual(){state.pauseUntil=performance.now()+180;hover.classList.remove('visible')}
 gallery.addEventListener('pointerdown',event=>{if(pointer||event.button!==0||modal.open||indexDialog.open)return;state.focused=false;pointer={id:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX,lastY:event.clientY,distance:0};suppressClick=false;manual()});
 gallery.addEventListener('pointermove',event=>{if(sceneReady&&!pointer&&!modal.open&&!indexDialog.open){hoverPoint={x:event.clientX,y:event.clientY};const hit=renderer.pick(event.clientX,event.clientY);renderer.hover=hit;gallery.classList.toggle('over-photo',!!hit);if(hit)showHover(hit);else hover.classList.remove('visible');}if(!pointer||pointer.id!==event.pointerId)return;const tk=event.pointerType==='touch'?1.25:1,dx=(event.clientX-pointer.lastX)*tk,dy=(event.clientY-pointer.lastY)*tk;pointer.lastX=event.clientX;pointer.lastY=event.clientY;pointer.distance=Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y);
  if(state.dragging||pointer.distance>6){state.dragging=true;suppressClick=true;gallery.classList.add('dragging');if(!gallery.hasPointerCapture(event.pointerId))gallery.setPointerCapture(event.pointerId);state.targetSpin+=dx*.006-dy*.0015;state.targetScroll-=dy*.008;const _n=performance.now(),_t=Math.max(1,_n-(pointer.t||_n));pointer.vx=(pointer.vx||0)*.5+dx/_t*.5;pointer.vy=(pointer.vy||0)*.5+dy/_t*.5;pointer.t=_n;manual()}
 });
 function finishPointer(event){
  if(!pointer || (event.pointerId!=null && event.pointerId!==pointer.id))return;
 if(pointer.vx!==undefined&&state.dragging){state.targetSpin+=pointer.vx*40*.006-pointer.vy*40*.0015;state.targetScroll-=pointer.vy*40*.008}
  const id=pointer.id;
  const tapped=event.type==='pointerup'&&!state.dragging&&pointer.distance<6;
  pointer=null;
  state.dragging=false;
  if(gallery.hasPointerCapture(id))gallery.releasePointerCapture(id);
  gallery.classList.remove('dragging');
  manual();
  if(tapped&&sceneReady&&!modal.open&&!indexDialog.open){
   const hit=renderer.pick(event.clientX,event.clientY);
   if(hit)openProject(hit);
  }
  setTimeout(()=>suppressClick=false,50);
 }
 gallery.addEventListener('pointerleave',()=>{hoverPoint=null;if(renderer)renderer.hover=null;hover.classList.remove('visible');});
 window.addEventListener('pointerup',finishPointer);window.addEventListener('pointercancel',finishPointer);gallery.addEventListener('lostpointercapture',finishPointer);window.addEventListener('blur',finishPointer);
 gallery.addEventListener('wheel',event=>{if(modal.open||indexDialog.open)return;event.preventDefault();manual();const multiplier=event.deltaMode===1?18:event.deltaMode===2?innerHeight:1;state.targetScroll+=Math.max(-220,Math.min(220,event.deltaY*multiplier))*.008},{passive:false});
 gallery.addEventListener('focusin',event=>state.focused=!pointer&&event.target.matches(':focus-visible'));gallery.addEventListener('focusout',()=>state.focused=false);
 document.querySelector('#rotate-left').addEventListener('click',()=>rotate(-1));document.querySelector('#rotate-right').addEventListener('click',()=>rotate(1));
 function rotate(direction){manual();state.targetSpin+=direction*ANGLE}
 const motionButton=document.querySelector('#motion-toggle');motionButton.addEventListener('click',()=>{state.auto=!state.auto;motionButton.setAttribute('aria-pressed',String(state.auto));motionButton.setAttribute('aria-label',state.auto?'Pause automatic rotation':'Resume automatic rotation');document.querySelector('#play-icon').textContent=state.auto?'Ⅱ':'▶'});
 document.addEventListener('keydown',event=>{if(modal.open||indexDialog.open||event.altKey||event.ctrlKey||event.metaKey)return;if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();rotate(event.key==='ArrowLeft'?-1:1)}if(event.key==='PageDown'||event.key==='PageUp'){event.preventDefault();manual();state.targetScroll+=event.key==='PageDown'?2:-2}});
 function showHover(card){if(state.dragging||modal.open||indexDialog.open)return;document.querySelector('#hover-number').textContent=card.project.index;document.querySelector('#hover-name').textContent=card.project.name;hover.classList.add('visible')}
 function fillDetails(project){
  document.querySelector('#detail-title').textContent=project.name;document.querySelector('#detail-category').textContent=project.category;document.querySelector('#detail-overview').textContent=project.overview;document.querySelector('#detail-role').textContent=project.role;document.querySelector('#detail-number').textContent=project.index;
  document.querySelector('#detail-art').src=imageURL(project);
  document.querySelector('.detail-art-caption>span:last-child').textContent=project.imageCaption||'CONCEPT ARTWORK';
  document.querySelector('#detail-work').replaceChildren(...project.work.map(text=>{const li=document.createElement('li');li.textContent=text;return li}));
  document.querySelector('#detail-stack').replaceChildren(...project.stack.map(text=>{const span=document.createElement('span');span.textContent=text;return span}));
  const repo=project.repo?`https://github.com/MrOybek1202/${project.repo}`:null;
  for(const [id,suffix] of [['detail-source',''],['detail-readme','#readme']]){
   const link=document.getElementById(id);
   link.hidden=!repo;
   if(repo)link.href=repo+suffix;else link.removeAttribute('href');
  }
  const live=document.querySelector('#detail-live');live.hidden=!project.live;if(project.live)live.href=project.live;else live.removeAttribute('href');
 }
 function makeFlight(card,rect){const flight=document.createElement('div');flight.className='project-window flight';flight.setAttribute('aria-hidden','true');flight.innerHTML=cardMarkup(card.project);flight.style.width=rect.width+'px';flight.style.height=rect.height+'px';flight.style.opacity='1';modal.append(flight);return flight}
 function transformTo(rect,base){return `translate3d(${rect.left}px,${rect.top}px,0) scale(${rect.width/base.width},${rect.height/base.height})`}
 async function fly(card,from,to,duration,opening){
  if(sceneReady){await renderer.fly(card,opening?to:from,opening,duration);return;}
  const flight=makeFlight(card,from);const animation=flight.animate([{transform:transformTo(from,from),opacity:1},{transform:transformTo(to,from),opacity:1}],{duration,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'});try{await animation.finished}finally{flight.remove()}
 }

 async function openProject(card){
  if(state.transition||modal.open||indexDialog.open)return;state.transition=true;state.selected=card;hoverPoint=null;if(renderer)renderer.hover=null;hover.classList.remove('visible');
  const from=sceneReady?renderer.bounds(card):card.el.getBoundingClientRect();fillDetails(card.project);shell.classList.remove('closing');shell.classList.add('opening');modal.showModal();card.el.classList.add('reserved');
  await new Promise(requestAnimationFrame);const target=document.querySelector('#detail-visual').getBoundingClientRect();
  try{await fly(card,from,target,reduced.matches?240:1050,true)}finally{shell.classList.remove('opening');state.transition=false;document.querySelector('#close-project').focus({preventScroll:true});status.textContent=`${card.project.name} opened.`}
  if(!reduced.matches)modal.querySelector('.detail-body').animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'});
 }
 async function closeProject(){
  if(!modal.open||state.transition)return;state.transition=true;state.landing=true;const card=state.selected;
  state.targetSpin=state.spin;state.targetScroll=state.scroll;renderCards();
  const from=document.querySelector('#detail-visual').getBoundingClientRect(),to=sceneReady?renderer.bounds(card):card.el.getBoundingClientRect();shell.classList.add('closing');
  try{await fly(card,from,to,reduced.matches?240:900,false)}finally{modal.close();shell.classList.remove('closing');card.el.classList.remove('reserved');state.selected=null;state.transition=false;state.landing=false;state.pauseUntil=performance.now()+650;state.focused=false;document.querySelector('#open-index').focus({preventScroll:true});status.textContent=`${card.project.name} returned to its place in the gallery.`}
 }
 document.querySelector('#close-project').addEventListener('click',closeProject);modal.addEventListener('cancel',event=>{event.preventDefault();closeProject()});
 modal.addEventListener('click',event=>{if(event.target===modal){const r=shell.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeProject()}});
 const projectIndex=document.querySelector('#project-index');PROJECTS.forEach(project=>{const row=document.createElement('button');row.className='index-row';row.type='button';row.dataset.project=project.id;row.innerHTML=`<span>${project.index}</span><span><strong>${escapeHTML(project.name)}</strong><small>${escapeHTML(project.category)}</small></span><span aria-hidden="true">↗</span>`;row.addEventListener('click',()=>openFromIndex(project));projectIndex.append(row)});
 document.querySelector('#open-index').addEventListener('click',()=>{hover.classList.remove('visible');indexDialog.showModal()});document.querySelector('#close-index').addEventListener('click',()=>indexDialog.close());
 indexDialog.addEventListener('click',event=>{if(event.target===indexDialog){const r=indexDialog.querySelector('.index-shell').getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)indexDialog.close()}});
 async function openFromIndex(project){
  if(state.transition)return;indexDialog.close();manual();const card=cards.filter(c=>c.project===project).sort((a,b)=>Math.abs(a.y)-Math.abs(b.y))[0];
  const travel=-card.y/90;const angle=Math.atan2(Math.sin(card.theta),Math.cos(card.theta));state.targetScroll=state.scroll+travel;state.targetSpin=state.spin-angle-travel*.65;
  await new Promise(resolve=>setTimeout(resolve,reduced.matches?200:750));await openProject(card);
 }
 addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;pointer=null;state.dragging=false;gallery.classList.remove('dragging')}else wake()});
 resize();renderCards();wake();document.documentElement.classList.add('gallery-ready');
 try{renderer=new MonumentScene(gallery);renderer.init(cards).then(()=>{sceneReady=true;resize();renderCards();}).catch(error=>{console.warn('Gallery texture initialization failed',error);renderer.canvas.remove();renderer=null;});}catch(error){console.warn('Gallery renderer initialization failed',error);renderer=null;}

 window.monumentGallery={getPanels:()=>cards.map(c=>({id:c.project.id,slot:c.i,theta:c.theta,y:c.y,rect:c.rect,hidden:!!c.hidden})),getState:()=>({spin:state.spin,scroll:state.scroll,selected:state.selected?.i??null,auto:state.auto,frameCount,sceneReady,slots:cards.length,glows:cards.map(c=>c.glow||0),flight:state.selected?.flight?.progress??null}),openProject:id=>{const project=PROJECTS.find(p=>p.id===id);if(project)return openFromIndex(project)},closeProject};
})();
