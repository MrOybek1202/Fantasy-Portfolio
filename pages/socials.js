(async () => {
'use strict';
const params=new URLSearchParams(location.search);
const materials=window.socialMaterials;
const materialPosition=Math.max(0,materials.findIndex(item=>item.key===params.get('material')));
const material=materials[materialPosition];
const materialIndex=material.shader;
const featherMaterial=material.key==='feathers';
const featherStudy=featherMaterial&&params.get('study')==='feather';
document.body.dataset.material=material.key;
document.querySelector('.environment').style.backgroundImage='url("'+material.background+'")';
const featherImage=featherMaterial?new Image():null;
if(featherImage){
  featherImage.src='../assets/socials/white-feather.webp';
  await featherImage.decode().catch(()=>{});
}
const embedded=params.has('embed');
document.body.classList.toggle('is-embed',embedded);
document.documentElement.style.setProperty('--accent',material.accent);
document.title=material.name+' — Socials';
const panel=document.createElement('nav');panel.className='material-picker';panel.setAttribute('aria-label','Particle material');
panel.innerHTML='<a class="gallery-link" href="socials-materials.html">All materials ↗</a><strong>'+String(materialPosition+1).padStart(2,'0')+' / '+material.name+'</strong><div>'+materials.map((item,i)=>'<a href="?material='+item.key+'" '+(i===materialPosition?'aria-current="page"':'')+' title="'+item.name+'">'+String(i+1).padStart(2,'0')+'</a>').join('')+'</div><small>'+material.description+'</small>';
document.body.append(panel);
if(featherStudy)panel.querySelector('small').textContent='A single feather';

// Multi-view references supply distinct surface detail for front, side and top.
const waterPlates=[],waterSidePlates=[],waterTopPlates=[],waterSizes=[],waterExposures=[1,1,1];
const waterProfiles=[{kind:'telegram',half:.125,dome:0},{kind:'github',half:.22,dome:.035},{kind:'linkedin',half:.14,dome:.025}];
if(materialIndex===1){
 const definitions=[
  {key:'telegram',front:[0,0,.36,.5],side:[.76,0,.20,.5],top:[.36,.59,.30,.34]},
  {key:'github',front:[0,0,1/3,.53],side:[.76,0,.22,.53],top:[.36,.59,.30,.34]},
  {key:'linkedin',front:[0,0,.54,.58],side:[.05,.60,.16,.34],top:[.25,.63,.35,.28]}
 ];
 const references=await Promise.all(definitions.map(definition=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Water view reference could not load'));image.src='../assets/socials/water-reference-views-v2/'+definition.key+'.webp';})));
 function plateFrom(image,roi,fit){
  const scratch=document.createElement('canvas');scratch.width=Math.round(roi[2]*image.width);scratch.height=Math.round(roi[3]*image.height);
  const context=scratch.getContext('2d');context.drawImage(image,Math.round(roi[0]*image.width),Math.round(roi[1]*image.height),scratch.width,scratch.height,0,0,scratch.width,scratch.height);
  const data=context.getImageData(0,0,scratch.width,scratch.height);let minX=scratch.width,minY=scratch.height,maxX=0,maxY=0;
  for(let y=0;y<scratch.height;y++)for(let x=0;x<scratch.width;x++){
   const i=(y*scratch.width+x)*4;
   if(Math.max(data.data[i],data.data[i+1],data.data[i+2])<14)data.data[i+3]=0;
   if(data.data[i+3]>140){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
  }
  context.putImageData(data,0,0);
  const width=maxX-minX+1,height=maxY-minY+1;
  const plate=document.createElement('canvas');plate.width=plate.height=480;
  const ctx=plate.getContext('2d');
  if(fit){const scale=400/Math.max(width,height);ctx.drawImage(scratch,minX,minY,width,height,(480-width*scale)/2,(480-height*scale)/2,width*scale,height*scale);return {plate,width:width*scale/200,height:height*scale/200};}
  ctx.drawImage(scratch,minX,minY,width,height,0,0,480,480);return {plate};
 }
 for(let shape=0;shape<3;shape++){
  const definition=definitions[shape],reference=references[shape],front=plateFrom(reference,definition.front,true);
  waterPlates.push(front.plate);waterSidePlates.push(plateFrom(reference,definition.side,false).plate);waterTopPlates.push(plateFrom(reference,definition.top,false).plate);
  waterSizes.push([front.width,front.height,2*(waterProfiles[shape].half+waterProfiles[shape].dome)]);
 }
}
if(materialIndex===1){
 const means=waterPlates.map(plate=>{const data=plate.getContext('2d').getImageData(0,0,480,480).data;let sum=0,count=0;for(let i=0;i<data.length;i+=4)if(data[i+3]>100){sum+=data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722;count++;}return sum/Math.max(1,count);});
 waterExposures[0]=Math.max(.72,Math.min(.92,(means[1]+means[2])*.5/means[0]));
}
const canvas=document.getElementById('particles'), trigger=document.getElementById('morph'), open=document.getElementById('open'), status=document.getElementById('status'), motion=document.getElementById('motion');
const profiles=[['Telegram','https://t.me/koment_1202'],['GitHub','https://github.com/MrOybek1202'],['LinkedIn','https://www.linkedin.com/in/oybek-karimjonov-9017382a2/']];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
let sourceShape=null;let updateWaterOrbit=()=>{},resetWaterOrbit=()=>{};
let current=0, paused=false, motionOverride=false, frame=0, elapsed=0, previous=0, transition=null, pending=false, rotation={x:0,y:0};
const motionAllowed=()=>!reduced.matches||motionOverride;
if(!gl){trigger.textContent='Next platform →';trigger.style.color='#bfffff';let drag=null,suppressClick=false;
trigger.addEventListener('click',()=>{
if(suppressClick){suppressClick=false;return;}current=(current+1)%3;updateLink();});motion.hidden=true;return;}
function shader(type,source){const item=gl.createShader(type);gl.shaderSource(item,source);gl.compileShader(item);if(!gl.getShaderParameter(item,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(item));return item;}
const vert=`
precision highp float;
attribute vec3 aFrom;attribute vec3 aTo;attribute vec4 aRandom;attribute float aKind;
uniform float uIdleDrops;uniform float uSolid;uniform mediump float uMaterial;uniform float uProgress;uniform float uTime;uniform float uAspect;uniform float uScale;uniform float uDpr;uniform float uReflection;uniform vec2 uPointer;

varying float vAlpha;varying float vSeed;varying float vBurst;varying vec2 vDirection;
float ease(float x){return x*x*(3.0-2.0*x);}
void main(){
float p=clamp(uProgress,0.0,1.0);
float delay=aRandom.w*.16;
float gather=clamp((p-.45-delay)/(.51-delay),0.,1.);
float assemble=gather*gather*(3.-2.*gather);
float outwardTime=clamp((p-.0666667)/.3333333,0.,1.);
// Acceleration carries the expanding shell through the camera, then reverses.
float expansion=pow(outwardTime,2.1)*pow(1.-gather,2.2);
float burst=sin(clamp(expansion,0.,1.)*1.5707963);
float azimuth=aRandom.x*6.2831853;
float polar=1.-2.*aRandom.y;
vec3 direction=vec3(cos(azimuth)*sqrt(1.-polar*polar),sin(azimuth)*sqrt(1.-polar*polar),polar);
float radius=expansion*(12.5+aRandom.z*7.);
if(uMaterial>6.5&&uMaterial<7.5)radius=expansion*(6.+aRandom.z*8.);
// Leave a visible core of particles in frame while the outer spray passes the camera.
radius*=mix(.34,1.,smoothstep(.62,.97,aRandom.z));
float compression=1.-.20*sin(clamp(p/.0666667,0.,1.)*3.1415926);
vec3 origin=mix(aFrom*compression,aTo,assemble);
vec3 pos=origin*(1.-burst*.92)+direction*radius;
vec3 tang=normalize(vec3(-direction.y,direction.x,.35*direction.z)+vec3(.0001));
pos+=tang*radius*.55*sin(gather*3.1415926);
pos+=direction*.03*sin(gather*12.566)*(1.-gather)*step(.02,gather);
if(uMaterial<.5||uMaterial>8.5)pos.y-=expansion*expansion*.9;
if(uMaterial>2.5&&uMaterial<3.5){pos.xy+=vec2(sin(radius+azimuth),cos(radius*.8+azimuth))*.65*burst;pos.y+=expansion*.7;}
if(uMaterial>6.5&&uMaterial<7.5){pos.x+=sin(radius*1.8+aRandom.z*20.)*.5*burst;pos.y-=expansion*.6;}
if(uMaterial>3.5&&uMaterial<4.5)pos.y+=expansion*.55;
pos.xy+=vec2(sin(radius*.5+aRandom.z*6.),cos(radius*.4+aRandom.x*6.))*.10*burst;
pos+=vec3(sin(uTime*.9+aRandom.x*50.),cos(uTime*.7+aRandom.y*60.),0.)*.007*(1.-burst);
if(aKind>.5){
float drift=uTime*.10*(1.-burst);
pos.xz=mat2(cos(drift),-sin(drift),sin(drift),cos(drift))*pos.xz;
}
float dropLife=mod(uTime+aRandom.x*19.,19.);
if(uIdleDrops>.5){
 vec2 outward=normalize(aTo.xy+vec2(.0001));
 pos=aTo+vec3(outward*(.03+dropLife*.07),.05);
 pos.y-=dropLife*dropLife*.10;
}
float ry=((abs(uMaterial-1.)<.1?0.:sin(uTime*.22)*.10)+uPointer.x*.14+((uMaterial>8.5||uMaterial<.5)?.30:0.))*(1.-burst);
float rx=uPointer.y*.06*(1.-burst);
pos.xz=mat2(cos(ry),-sin(ry),sin(ry),cos(ry))*pos.xz;
pos.yz=mat2(cos(rx),-sin(rx),sin(rx),cos(rx))*pos.yz;
float distanceToCamera=4.0-pos.z;
float depth=4.0/max(.18,distanceToCamera);
vec2 screen=pos.xy*depth*uScale;
screen.y+=.08;
if(uReflection>.5){screen.y=-.66-(screen.y+.66)*.26;screen.x+=sin(pos.y*38.+uTime*1.3)*.012;}
gl_Position=vec4(screen.x/uAspect,screen.y,0.,1.);
float bead=2.8+pow(aRandom.w,6.)*7.;
if(abs(uMaterial-1.)<.1)bead=4.2+pow(aRandom.w,5.)*10.;
if(uMaterial<.5)bead=1.5+aRandom.w*2.;
if(uMaterial>2.5&&uMaterial<3.5)bead=12.+aRandom.w*22.;
if(uMaterial>4.5&&uMaterial<5.5)bead=4.+aRandom.w*8.;
if(uMaterial>6.5&&uMaterial<7.5)bead=16.+aRandom.w*22.;
if(uMaterial>7.5&&uMaterial<8.5)bead=8.+aRandom.w*18.;
if(uMaterial>8.5)bead=3.+aRandom.w*8.;
// The sprite bounds describe the water body, with no luminous halo.
gl_PointSize=clamp(bead*depth,abs(uMaterial-1.)<.1?3.:2.,54.)*uDpr*(uReflection>.5?.70:1.);
float visibility=smoothstep(.15,.65,distanceToCamera);
vAlpha=(.55+.40*aRandom.w)*visibility*(uReflection>.5?.10*(1.-burst):1.);
if(abs(uMaterial-1.)<.1)vAlpha=(.85+aRandom.w*.15)*visibility*(uReflection>.5?.10*(1.-burst):1.);
vAlpha*=1.-uSolid;
if(uIdleDrops>.5){vAlpha*=smoothstep(0.,.18,dropLife)*(1.-smoothstep(.65,1.1,dropLife));gl_PointSize=min(gl_PointSize,3.5*uDpr);}
if(distanceToCamera<=.15){gl_Position=vec4(3.,3.,0.,1.);gl_PointSize=1.;}
vSeed=aRandom.w;
vBurst=burst;
vDirection=normalize(direction.xy+vec2(.0001));
if(uMaterial>6.5&&uMaterial<7.5){
  float turn=burst*(uTime*(1.+aRandom.x*2.)+aRandom.z*6.28);
  vDirection=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*vDirection;
}

}`;
const frag=`
precision mediump float;
uniform mediump float uMaterial;uniform sampler2D uBackground;
uniform vec2 uResolution;uniform vec2 uImageSize;
varying float vAlpha;varying float vSeed;varying float vBurst;varying vec2 vDirection;
vec3 environment(vec2 uv){
float aspect=uResolution.x/uResolution.y;
float imageAspect=uImageSize.x/uImageSize.y;
vec2 cover=vec2(min(1.,aspect/imageAspect),min(1.,imageAspect/aspect));
if(aspect<.714&&abs(uMaterial-1.)>.1)cover=vec2(1.);
return texture2D(uBackground,(uv-.5)*cover/(abs(uMaterial-1.)<.1?1.:1.025)+.5).rgb;
}
void main(){
vec2 local=gl_PointCoord*2.-1.;
vec2 p=vec2(dot(local,vec2(-vDirection.y,vDirection.x)),dot(local,vDirection));
if(abs(uMaterial-1.)>.1){
float r=length(p);vec3 color=vec3(1.);float alpha=1.;
if(uMaterial<.5){
float shape=max(abs(p.x)*.95,abs(p.y)*1.12)+abs(p.x+p.y)*.18;
alpha=1.-smoothstep(.70,.95,shape);
color=mix(vec3(.40,.22,.085),vec3(.96,.77,.43),vSeed)*(.75+.25*(1.-p.y));
}else if(uMaterial<2.5){
alpha=exp(-r*r*6.)+.75*exp(-r*r*55.);
color=mix(vec3(.48,.39,1.),vec3(.78,.95,1.),vSeed);
}else if(uMaterial<3.5){
float noise=sin(p.x*11.+vSeed*20.)*sin(p.y*9.-vSeed*17.);
alpha=exp(-r*r*3.8)*(.28+noise*.08);
color=mix(vec3(.23,.28,.35),vec3(.76,.81,.85),vSeed);
}else if(uMaterial<4.5){
float rr=length(p*vec2(3.2,.85));
alpha=exp(-rr*rr*3.5)+exp(-rr*rr*25.);
color=mix(vec3(1.,.13,.012),vec3(1.,.85,.25),vSeed);
}else if(uMaterial<5.5){
float facet=abs(p.x)*1.65+abs(p.y)*.92;
alpha=1.-smoothstep(.78,.94,facet);
float plane=step(0.,p.x)*.23+step(0.,p.y)*.20;
color=mix(vec3(.19,.13,.46),vec3(.72,.86,1.),plane+vSeed*.34);
color+=pow(max(0.,1.-abs(p.x)*18.),5.)*.45;
}else if(uMaterial<6.5){
if(r>1.)discard;
float z=sqrt(max(0.,1.-r*r));
vec3 n=vec3(p,z);
float bands=.5+.5*sin((n.y*.8+n.z)*13.);
color=mix(vec3(.035,.055,.07),vec3(.81,.88,.94),smoothstep(.28,.78,bands));
color+=pow(max(0.,dot(n,normalize(vec3(-.4,.6,1.)))),65.);
alpha=1.-smoothstep(.88,1.,r);
}else if(uMaterial<7.5){
float t=clamp((p.y+.85)/1.70,0.,1.);
float shaft=p.x-.20*t*t+.06;
float width=(.22+.13*vSeed)*pow(sin(t*3.14159),.63)*(1.2-.46*t);
float barb=.5+.5*sin(66.*(t+.55*abs(shaft)));
alpha=(1.-smoothstep(max(.0,width-.034),width+.028,abs(shaft)))*smoothstep(0.,.14,t)*(1.-smoothstep(.88,1.,t));
float rachis=1.-smoothstep(.012,.047,abs(shaft));
color=mix(vec3(.57,.53,.57),vec3(1.,.97,.94),.42+.37*barb+.15*rachis);
}else if(uMaterial<8.5){
float curve=p.x+.17*sin(p.y*3.+vSeed*6.);
alpha=exp(-curve*curve*320.)*(1.-smoothstep(.55,1.,abs(p.y)));
color=mix(vec3(.16,1.,.69),vec3(.49,.66,1.),vSeed);
}else{
float facet=max(abs(p.x)*.86+abs(p.y)*.44,abs(p.y)*.95+abs(p.x)*.27);
alpha=1.-smoothstep(.76,.90,facet);
float face=.38+step(p.x*.6,p.y)*.28+step(0.,p.x)*.16;
color=mix(vec3(.19,.22,.18),vec3(.60,.62,.51),face+vSeed*.16);
}
if(r>1.)discard;
gl_FragColor=vec4(color,clamp(alpha*vAlpha,0.,1.));return;
}
// Surface tension keeps airborne droplets rounded; stretch only slightly in flight.
p.x*=1.16+vBurst*.10;
p.y*=1.06;
p.x*=1.-.10*p.y*vBurst;
float r2=dot(p,p);if(r2>1.)discard;
float z=sqrt(max(0.,1.-r2));
vec3 normal=normalize(vec3(p,z));
float fresnel=.02037+.97963*pow(1.-z,5.);
vec2 uv=gl_FragCoord.xy/uResolution;
vec3 behind=pow(environment(uv+normal.xy*(.018+.022*vSeed)*z),vec3(2.2));
vec3 reflectedRay=reflect(vec3(0.,0.,-1.),normal);
vec2 card=reflectedRay.xy/max(.12,reflectedRay.z);
float leftWindow=1.-smoothstep(.78,1.,max(abs((card.x+.75)/.26),abs((card.y-.65)/.80)));
float rightWindow=1.-smoothstep(.76,1.,max(abs((card.x-.85)/.12),abs((card.y-.25)/.65)));
vec3 studio=vec3(.08,.16,.21)+vec3(32.,35.,38.)*leftWindow+vec3(22.,28.,32.)*rightWindow;
studio+=pow(environment(vec2(.5)+reflectedRay.xy*.8),vec3(2.2));
vec3 water=pow(clamp(behind*vec3(.90,.98,1.)*(1.-fresnel)+studio*fresnel,0.,1.),vec3(1./2.2));
float edge=1.-smoothstep(.87,1.,sqrt(r2));
float glint=pow(max(0.,dot(normal,normalize(vec3(-.45,.55,1.)))),28.);
water=mix(water,vec3(.38,.72,.81),.28)+glint*vec3(.08,.10,.11);
water*=1.-smoothstep(.65,.98,sqrt(r2))*.55;
float alpha=(.94+fresnel*.06)*edge*vAlpha;

gl_FragColor=vec4(water,alpha);
}
`;
const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vert));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));gl.useProgram(program);
const uniforms=Object.fromEntries(['uIdleDrops','uSolid','uMaterial','uProgress','uTime','uAspect','uScale','uDpr','uReflection','uPointer','uBackground','uResolution','uImageSize'].map(name=>[name,gl.getUniformLocation(program,name)]));
const backdropTexture=gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D,backdropTexture);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([3,26,31,255]));
let backdropSize=[1586,992];
const backdropImage=new Image();
backdropImage.onload=()=>{
gl.bindTexture(gl.TEXTURE_2D,backdropTexture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,backdropImage);
backdropSize=[backdropImage.width,backdropImage.height];draw();
};
backdropImage.src=material.background;
const n=featherMaterial?(embedded?320:innerWidth<650?520:950):embedded?3600:(innerWidth<650?6000:12000);
const haloCount=featherMaterial?0:embedded?250:650;
let seed=1202;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
const shapeMasks=[];
function pointsFor(shape){
const c=document.createElement('canvas');const maskFactor=materialIndex===1?2:1;c.width=c.height=240*maskFactor;const x=c.getContext('2d');x.scale(maskFactor,maskFactor);x.fillStyle='white';
if(shape===0)x.fill(new Path2D(materialIndex===8
  ?'M31 133 L81 140 L208 53 Z M72 135 L78 187 L208 53 Z M104 159 L171 180 L208 53 Z'
  :'M25 109 L211 38 L174 201 L114 155 L85 181 L78 132 Z'));
if(shape===1){x.fill(new Path2D('M63 78 L59 36 Q82 40 100 59 Q120 54 140 59 Q158 40 181 36 L176 79 C207 125 179 163 145 166 Q156 177 153 210 L129 210 L129 183 L112 183 L112 210 L88 210 L88 185 C55 196 43 172 35 158 Q26 146 20 148 C37 135 47 155 56 163 Q70 174 91 162 C50 157 31 115 63 78 Z'));}
if(shape===2){
  if(material.key==='threads'){
    x.fill(new Path2D('M58 32 A17 17 0 1 1 58 66 A17 17 0 1 1 58 32 Z M44 93 Q44 82 55 82 H62 Q73 82 73 93 V190 Q73 200 63 200 H54 Q44 200 44 190 Z M96 93 Q96 82 107 82 H114 Q124 82 124 93 V98 C146 71 202 76 202 128 V190 Q202 200 192 200 H183 Q173 200 173 190 V132 C173 103 124 107 124 138 V190 Q124 200 114 200 H106 Q96 200 96 190 Z'));
  }else{
    x.beginPath();x.arc(58,49,15,0,Math.PI*2);x.fill();x.fillRect(44,82,29,118);x.fillRect(96,82,28,118);
    x.fill(new Path2D('M123 103 C144 68 202 76 202 128 L202 200 L173 200 L173 132 C173 103 124 106 124 138 Z'));
  }
}
if(materialIndex===1){x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.clearRect(0,0,c.width,c.height);x.drawImage(waterPlates[shape],0,0,c.width,c.height);}
const pixels=x.getImageData(0,0,c.width,c.height).data;if(materialIndex===1){
 // Opening removes hairline bridges to isolated reference-image droplets.
 const count=c.width*c.height,binary=new Uint8Array(count),eroded=new Uint8Array(count),opened=new Uint8Array(count);
 const kernel=[];for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++)if(dx*dx+dy*dy<=9)kernel.push([dx,dy]);
 for(let i=0;i<count;i++)binary[i]=pixels[i*4+3]>160?1:0;
 for(let y=3;y<c.height-3;y++)for(let px=3;px<c.width-3;px++){
  const index=y*c.width+px;if(!binary[index])continue;
  eroded[index]=kernel.every(([dx,dy])=>binary[(y+dy)*c.width+px+dx])?1:0;
 }
 for(let y=3;y<c.height-3;y++)for(let px=3;px<c.width-3;px++)if(eroded[y*c.width+px])for(const [dx,dy]of kernel)opened[(y+dy)*c.width+px+dx]=1;
 for(let i=0;i<count;i++)pixels[i*4+3]=opened[i]?255:0;
 const seen=new Uint8Array(c.width*c.height),components=[];
 for(let start=0;start<seen.length;start++)if(!seen[start]&&pixels[start*4+3]>100){
  const component=[start];seen[start]=1;
  for(let head=0;head<component.length;head++){
   const index=component[head],px=index%c.width,py=Math.floor(index/c.width);
   for(let yy=Math.max(0,py-1);yy<=Math.min(c.height-1,py+1);yy++)for(let xx=Math.max(0,px-1);xx<=Math.min(c.width-1,px+1);xx++){
    const next=yy*c.width+xx;if(!seen[next]&&pixels[next*4+3]>100){seen[next]=1;component.push(next);}
   }
  }components.push(component);
 }
 components.sort((a,b)=>b.length-a.length);
 for(const component of components.slice(shape===2?3:1))for(const index of component)pixels[index*4+3]=0;
 // Transparency inside a water photograph is not a hole in the water volume.
 const exterior=new Uint8Array(count),queue=new Int32Array(count);let head=0,tail=0;
 const seed=index=>{if(!exterior[index]&&pixels[index*4+3]===0){exterior[index]=1;queue[tail++]=index;}};
 for(let px=0;px<c.width;px++){seed(px);seed((c.height-1)*c.width+px);}
 for(let yy=0;yy<c.height;yy++){seed(yy*c.width);seed(yy*c.width+c.width-1);}
 while(head<tail){const index=queue[head++],px=index%c.width,yy=Math.floor(index/c.width);if(px>0)seed(index-1);if(px<c.width-1)seed(index+1);if(yy>0)seed(index-c.width);if(yy<c.height-1)seed(index+c.width);}
 for(let index=0;index<count;index++)if(!exterior[index])pixels[index*4+3]=255;

}
shapeMasks[shape]={data:pixels,width:c.width};const out=[];for(let y=0;y<c.height;y+=2*maskFactor)for(let z=0;z<c.width;z+=2*maskFactor)if(pixels[(y*c.width+z)*4+3]>100)out.push([(z/maskFactor-120)/100,(120-y/maskFactor)/100]);return out;
}
const samples=[0,1,2].map(pointsFor), randoms=new Float32Array(n*4), kinds=new Float32Array(n),sphere=new Float32Array(n*3),forms=samples.map(()=>new Float32Array(n*3));
for(let i=0;i<n;i++){
const z=1-2*rand(),angle=rand()*Math.PI*2,r=Math.sqrt(1-z*z);sphere.set([Math.cos(angle)*r*1.25,z*1.25,Math.sin(angle)*r*1.25],i*3);
randoms.set([rand(),rand(),rand(),rand()],i*4);
kinds[i]=i<haloCount?1:0;
let halo;
if(i<haloCount){
const t=i/haloCount*Math.PI*2*24, band=Math.floor(i/(haloCount/24)), tilt=band*2.39996;
const x=Math.cos(t)*1.48,y=Math.sin(t)*1.48;
halo=[x*Math.cos(tilt)+.045*Math.sin(t*7),y,x*Math.sin(tilt)];
}
for(let j=0;j<3;j++){
// A modest halo gives the solid form space and preserves individual droplets.
if(halo){forms[j].set(halo,i*3);}
else{const point=samples[j][Math.floor(rand()*samples[j].length)],px=point[0],py=point[1];
const surface=Math.sqrt(Math.max(0,1-Math.min(1,px*px+py*py)))*.32;
forms[j].set([px+(rand()-.5)*.022,py+(rand()-.5)*.022,(rand()>.5?1:-1)*surface+(rand()-.5)*.10],i*3);}
}
}
const solid=window.createSocialSolid(gl,shapeMasks,{water:materialIndex===1,threads:materialIndex===8,feathers:featherMaterial,featherStudy,featherImage:featherImage?.naturalWidth?featherImage:null,plates:waterPlates,sidePlates:waterSidePlates,topPlates:waterTopPlates,sizes:waterSizes,profiles:waterProfiles,exposures:waterExposures});
window.socialsDiagnostics={material:material.key,geometry:solid.stats,particleBufferBytes:n*11*4,particleCount:n,waterExposure:waterExposures.slice()};
const attributes=[];
function attribute(name,data,size){const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);const loc=gl.getAttribLocation(program,name);attributes.push({buffer,loc,size});gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0);return buffer;}
const fromBuffer=attribute('aFrom',sphere,3),toBuffer=attribute('aTo',forms[0],3);attribute('aRandom',randoms,4);attribute('aKind',kinds,1);
function upload(buffer,data){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);}
function updateLink(){
  if(featherStudy){
    open.href='?material=feathers';open.textContent='Back to the feathers';
    trigger.setAttribute('aria-label','Rotate the feather');
    status.textContent='Single feather study';
    return;
  }
  open.href=profiles[current][1];open.innerHTML='Open '+profiles[current][0]+' <span aria-hidden="true">↗</span>';
  trigger.setAttribute('aria-label','Current platform: '+profiles[current][0]+'. Activate to explode particles and assemble '+profiles[(current+1)%3][0]);
  status.textContent=profiles[current][0]+'. Click the figure to change platform.';
}
updateLink();
gl.enable(gl.BLEND);gl.clearColor(0,0,0,0);
let dpr=1;
function resize(){
dpr=Math.min(devicePixelRatio||1,embedded?1:1.5);canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);
gl.viewport(0,0,canvas.width,canvas.height);draw();}
function draw(){
gl.useProgram(program);
gl.uniform1f(uniforms.uMaterial,featherMaterial?7:materialIndex);
for(const {buffer,loc,size}of attributes){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0);}
gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clear(gl.COLOR_BUFFER_BIT);
const progress=transition?Math.min(1,(elapsed-transition.start)/transition.duration):1;
const aspect=innerWidth/innerHeight;
const scale=featherStudy?Math.min(.64,.86*aspect):Math.min(.49,.59*aspect);
gl.uniform1f(uniforms.uTime,elapsed);gl.uniform1f(uniforms.uAspect,aspect);
gl.uniform1f(uniforms.uScale,scale);gl.uniform1f(uniforms.uDpr,dpr);gl.uniform2f(uniforms.uPointer,rotation.x,rotation.y);
gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,backdropTexture);
gl.uniform1i(uniforms.uBackground,0);
gl.uniform2f(uniforms.uResolution,canvas.width,canvas.height);
gl.uniform2f(uniforms.uImageSize,...backdropSize);
gl.uniform1f(uniforms.uProgress,progress);
const energy=transition?Math.exp(-Math.pow((progress-.135)/.065,2))*.7+Math.exp(-Math.pow((progress-.86)/.065,2))*.5:0;
document.querySelector('.light').style.opacity=String(energy);
const sprayShade=materialIndex===1&&transition?Math.sin(Math.PI*Math.max(0,Math.min(1,(progress-.10)/.80)))*.22:0;document.body.style.setProperty('--spray-shade',sprayShade.toFixed(3));
document.body.dataset.phase=progress<.0666667?'compression':progress<.40?'explosion':progress<.45?'suspension':progress<.96?'assembly':'settled';
const clamp=value=>Math.max(0,Math.min(1,value));
const smooth=(lo,hi,value)=>{const t=clamp((value-lo)/(hi-lo));return t*t*(3-2*t);};
const gather=clamp((progress-.45)/.51);
const expansion=Math.pow(clamp((progress-.0666667)/.3333333),2.1)*Math.pow(1-gather,2.2);
const meshShape=progress<.45?sourceShape:current;
const integrity=meshShape===null?0:1-smooth(.015,.18,expansion);
solid.draw(meshShape,integrity,{time:elapsed,aspect,scale,pointer:rotation,material:featherMaterial?7:materialIndex,resolution:[canvas.width,canvas.height],imageSize:backdropSize});
gl.useProgram(program);
for(const {buffer,loc,size}of attributes){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0);}
gl.uniform1f(uniforms.uSolid,integrity);
gl.uniform1f(uniforms.uIdleDrops,0);
if(integrity<.999){
gl.uniform1f(uniforms.uReflection,0);
gl.drawArrays(gl.POINTS,0,n);
if(materialIndex!==1&&!featherMaterial){gl.uniform1f(uniforms.uReflection,1);gl.drawArrays(gl.POINTS,0,n);}

}else if(materialIndex===1){
 gl.uniform1f(uniforms.uIdleDrops,1);gl.uniform1f(uniforms.uSolid,0);gl.uniform1f(uniforms.uReflection,0);gl.drawArrays(gl.POINTS,0,4);gl.uniform1f(uniforms.uIdleDrops,0);
}
}
function change(){
if(transition){pending=true;return;}
sourceShape=current;
const next=(current+1)%3;
upload(fromBuffer,forms[current]);upload(toBuffer,forms[next]);current=next;
transition={start:elapsed,duration:reduced.matches?1.80:2.80};open.style.opacity='.35';trigger.setAttribute('aria-busy','true');document.body.classList.add('is-morphing');
if(paused){paused=false;syncMotion();}
start();
}
function finish(){transition=null;resetWaterOrbit();trigger.removeAttribute('aria-busy');document.body.classList.remove('is-morphing');open.style.opacity='1';updateLink();if(pending){pending=false;change();}}
function tick(now){
 frame=0;if(document.hidden||paused)return;
 const delta=Math.max(0,(now-(previous||now))/1000);
 const dt=transition?Math.min(delta,.055):delta;
 previous=now;elapsed+=dt;updateWaterOrbit(dt);
 if(transition&&elapsed-transition.start>=transition.duration)finish();
 draw();
 if(transition||motionAllowed())frame=requestAnimationFrame(tick);
}
function start(){if(!frame&&!paused&&!document.hidden){previous=0;frame=requestAnimationFrame(tick);}}
let drag=null,suppressClick=false;
trigger.addEventListener('click',()=>{
if(suppressClick){suppressClick=false;return;}
if(featherStudy)return;
change();
});
open.addEventListener('click',event=>{if(transition)event.preventDefault();});
if(materialIndex===1||materialIndex===8){
 const orbit={yaw:0,pitch:0,vx:0,vy:0};let lastPointer=null;
 const apply=()=>{rotation={x:orbit.yaw/.14,y:orbit.pitch/.06};};
 resetWaterOrbit=()=>{orbit.yaw=0;orbit.pitch=0;orbit.vx=0;orbit.vy=0;lastPointer=null;apply();};
 updateWaterOrbit=dt=>{
  dt=Math.min(dt,.05);
  if(transition){if((elapsed-transition.start)/transition.duration>.32){orbit.yaw*=Math.exp(-dt*14);orbit.pitch*=Math.exp(-dt*14);}orbit.vx=orbit.vy=0;}
  else{orbit.yaw+=orbit.vx*dt;orbit.pitch+=orbit.vy*dt;orbit.vx*=Math.exp(-dt*1.45);orbit.vy*=Math.exp(-dt*1.45);}
  apply();
 };
 const repaint=()=>{apply();if(paused||!frame)draw();};
 const spin=(dx,dy,dt=.016)=>{const k=.006;orbit.yaw+=dx*k;orbit.pitch+=dy*k;orbit.vx=Math.max(-9,Math.min(9,dx*k/Math.max(.008,dt)));orbit.vy=Math.max(-9,Math.min(9,dy*k/Math.max(.008,dt)));repaint();};
 window.socialsDiagnostics.getPose=()=>({...orbit});
 const reset=document.createElement('button');reset.id='reset-view';reset.type='button';reset.textContent='↺';reset.title='Reset view';reset.setAttribute('aria-label','Reset view');document.querySelector('main').append(reset);
 const hint=document.createElement('span');hint.className='orbit-hint';
 hint.textContent=featherStudy?'Drag to rotate the feather':'Drag to rotate · Click for the next symbol';
 document.querySelector('main').append(hint);
 trigger.classList.add('orbit-control');
 trigger.addEventListener('pointerdown',event=>{
  if(event.button!==0||!event.isPrimary||transition)return;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};lastPointer={x:event.clientX,y:event.clientY,t:event.timeStamp};trigger.setPointerCapture(event.pointerId);
 });
 trigger.addEventListener('pointermove',event=>{
  if(transition)return;
  const next={x:event.clientX,y:event.clientY,t:event.timeStamp};
  if(lastPointer){const dx=next.x-lastPointer.x,dy=next.y-lastPointer.y;
   if(drag&&Math.hypot(next.x-drag.x,next.y-drag.y)>4)drag.moved=true;
   if(dx||dy)spin(dx,dy,(next.t-lastPointer.t)/1000);
  }
  lastPointer=next;
 });
 trigger.addEventListener('pointerleave',()=>{lastPointer=null;});
 trigger.addEventListener('wheel',event=>{
  if(transition||event.ctrlKey)return;event.preventDefault();
  const unit=event.deltaMode===1?16:event.deltaMode===2?innerHeight:1;
  spin(event.deltaX*unit,event.deltaY*unit);
 },{passive:false});
 const release=event=>{if(!drag||event.pointerId!==drag.id)return;suppressClick=event.type==='pointerup'&&drag.moved;drag=null;lastPointer=null;if(trigger.hasPointerCapture(event.pointerId))trigger.releasePointerCapture(event.pointerId);setTimeout(()=>{suppressClick=false;},0);};
 trigger.addEventListener('pointerup',release);trigger.addEventListener('pointercancel',release);trigger.addEventListener('lostpointercapture',()=>{drag=null;});
 reset.addEventListener('click',()=>{resetWaterOrbit();repaint();});
 trigger.addEventListener('keydown',event=>{
  const directions={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,-20],ArrowDown:[0,20]};
  if(event.key==='Home'){event.preventDefault();resetWaterOrbit();repaint();}
  if(directions[event.key]){event.preventDefault();spin(...directions[event.key]);}
 });
}else{
 trigger.addEventListener('pointermove',e=>{rotation.x=e.clientX/innerWidth-.5;rotation.y=.5-e.clientY/innerHeight;});
 trigger.addEventListener('pointerleave',()=>{rotation={x:0,y:0};});
}
function syncMotion(){document.body.classList.toggle('is-paused',paused);motion.textContent=paused?'▷':'Ⅱ';motion.setAttribute('aria-label',paused?'Resume animation':'Pause animation');motion.setAttribute('aria-pressed',String(paused));}
motion.addEventListener('click',()=>{paused=!paused;syncMotion();if(paused){cancelAnimationFrame(frame);frame=0;}else{motionOverride=true;start();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else start();});
reduced.addEventListener('change',()=>{cancelAnimationFrame(frame);frame=0;motionOverride=false;paused=reduced.matches;if(transition){elapsed=transition.start+transition.duration;finish();}syncMotion();draw();start();});
addEventListener('resize',resize);
if(!featherStudy){
  const duration=reduced.matches?1.70:2.45;
  transition={start:-duration*.45,duration};
}else if(reduced.matches){paused=true;syncMotion();}
// Optional still views use exactly the live transition, for comparing its phases.
const capture=new URLSearchParams(location.search).get('capture');
if(!featherStudy&&(capture==='burst'||capture==='assembly'||(capture!==null&&Number.isFinite(Number(capture))))){
sourceShape=0;upload(fromBuffer,forms[0]);upload(toBuffer,forms[1]);current=1;updateLink();
transition={start:0,duration:2.4};elapsed=2.4*(capture==='burst'?.40:capture==='assembly'?.76:Math.max(0,Math.min(1,Number(capture))));paused=true;motionOverride=true;
document.querySelector('.environment').style.animation='none';
document.body.classList.add('is-paused');motion.textContent='▷';motion.setAttribute('aria-label','Resume animation');motion.setAttribute('aria-pressed','true');
}
resize();start();document.body.dataset.ready='true';
})();
