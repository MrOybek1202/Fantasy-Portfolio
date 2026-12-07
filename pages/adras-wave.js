(() => {
 const host=document.querySelector('.adras-wave'),image=host.querySelector('img');
 const canvas=document.createElement('canvas');const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false});
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 if(!gl)return;
 const vs='attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
 const fs=`precision highp float;
uniform sampler2D photo;uniform vec2 size;uniform float imageAspect,phase,strength,narrow;uniform vec3 paperColor;
const float TAU=6.2831853;
float clothAxis(float y){
 if(y<.3)return .829+.056*smoothstep(0.,.3,y);
 return .885-.785*pow(clamp((y-.3)/.7,0.,1.),1.4);
}
void main(){
  vec2 uv=gl_FragCoord.xy/size; uv.y=1.-uv.y;
  vec2 ip=vec2(uv.x*imageAspect,uv.y);
  // ось шарфа: от левого нижнего конца к правому верхнему
  vec2 A=vec2(.08*imageAspect,.92), B=vec2(.98*imageAspect,.05);
  vec2 d=B-A; float len=length(d); vec2 dir=d/len; vec2 nrm=vec2(-dir.y,dir.x);
  float s=dot(ip-A,dir)/len;
  float w=.45+.55*pow(abs(2.*s-1.),1.2); // свободные концы колышутся сильнее узла
  float p1=TAU*(2.2*s)-1.*phase;
  float p2=TAU*(4.3*s+.9*dot(ip-A,nrm))-2.*phase+1.7;
  float p3=TAU*(3.1*s)-1.*phase+2.4;
  float p4=TAU*(2.*dot(ip,vec2(.7,.7)))-3.*phase+.4;
  float sweep=.017*sin(p1-.45)*smoothstep(.12,.72,s);
  vec2 disp=nrm*(.035*sin(p1)+.011*sin(p2)+.006*sin(p4)+sweep)+dir*(.012*sin(p3));
  disp*=w*strength;
  vec2 moving=uv+vec2(disp.x/imageAspect,disp.y);
  float route=(moving.y-.12)/.88;
  if(route<0.||route>1.){gl_FragColor=vec4(paperColor,1.);return;}
  float sourceY=.045+route*.90;
  float targetX=1.18-1.07*route+.045*sin(route*TAU)-narrow*(.19*(1.-route)+.04);
  vec2 suv=vec2(clothAxis(sourceY)+(moving.x-targetX)/1.05,sourceY);
  if(any(lessThan(suv,vec2(0.)))||any(greaterThan(suv,vec2(1.)))){gl_FragColor=vec4(paperColor,1.);return;}
  vec2 lookup=suv;lookup.x=1.-lookup.x;
  vec4 texel=texture2D(photo,lookup);vec3 c=mix(paperColor,texel.rgb,texel.a);
  float shade=(.052*cos(p1)+.030*cos(p2)+.012*cos(p4))*w*strength;
  float mask=smoothstep(.015,.15,distance(c,paperColor));
  vec3 col=mix(paperColor,clamp(c*(1.+shade),0.,1.),mask);
  gl_FragColor=vec4(col,1.);
}`;
 function compile(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Cloth shader failed');return s;}
 let program;try{program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;}catch{return;}
 gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
 const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 const phase=gl.getUniformLocation(program,'phase'),size=gl.getUniformLocation(program,'size');
 const aspect=gl.getUniformLocation(program,'imageAspect');
 const strength=gl.getUniformLocation(program,'strength');
 const narrow=gl.getUniformLocation(program,'narrow');
 gl.uniform3f(gl.getUniformLocation(program,'paperColor'),236/255,233/255,225/255);
 let ready=false,visible=true,frame=0,last=0,clock=0,previous=0,manual=false;
 function render(seconds){
  const box=host.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,1.5);
  const w=Math.round(box.width*ratio),h=Math.round(box.height*ratio);
  if(!w||!h)return;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
  gl.uniform2f(size,w,h);
  gl.uniform1f(strength,motion.matches?.85:1.73);
  gl.uniform1f(narrow,1-Math.min(1,Math.max(0,(box.width-470)/280)));
  const cycle=((seconds%12)+12)%12;
  gl.uniform1f(phase,cycle/12*Math.PI*2);
  gl.drawArrays(gl.TRIANGLES,0,6);
 }
 function tick(now){
  frame=0;if(!ready||!visible||document.hidden||manual)return;
  if(now-last>=33){if(previous)clock+=Math.min((now-previous)/1000,.25)*(motion.matches?.60:1);previous=now;last=now;render(clock)}
  frame=requestAnimationFrame(tick);
 }
 function start(){previous=0;if(!frame&&ready&&visible&&!document.hidden&&!manual)frame=requestAnimationFrame(tick)}
 function load(){if(ready||!image.naturalWidth)return;gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.uniform1f(aspect,image.naturalWidth/image.naturalHeight);ready=true;host.append(canvas);render(clock);host.classList.add('ready');start();}
 image.addEventListener('load',load);if(image.complete)load();
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)start();else{cancelAnimationFrame(frame);frame=0;previous=0}}).observe(host);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;previous=0}else start()});
 new ResizeObserver(()=>{if(ready)render(clock)}).observe(host);
 // Deterministic preview/export hook: t=0 and t=12 are exactly the same frame.
 window.adrasStudy={renderAt(seconds){manual=true;cancelAnimationFrame(frame);frame=0;render(seconds)},play(){manual=false;start()},duration:12};
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();cancelAnimationFrame(frame);ready=false;host.classList.remove('ready')});
})();
