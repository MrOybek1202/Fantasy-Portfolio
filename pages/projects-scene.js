/* Dependency-free WebGL image gallery: curved planes, depth-tested stone, mesh transitions. */
class MonumentScene {
 constructor(host){
  this.host=host;this.canvas=document.createElement('canvas');this.canvas.className='monument-canvas';this.canvas.setAttribute('aria-hidden','true');
  const gl=this.gl=this.canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});if(!gl)throw Error('WebGL unavailable');
  this.textures=new Map();this.stone=null;this.cards=[];this.fade=1;this.hover=null;
  const vs=`precision highp float;attribute vec2 aUv;uniform vec2 uViewport;uniform float uRadius,uTheta,uY,uWidth,uHeight,uCamera,uFocal,uKind,uFlight,uOffset;uniform vec4 uTarget;varying vec2 vUv;varying float vDepth;
  void main(){vUv=aUv;vec3 p;if(uKind>.5){p=vec3((aUv.x-.5)*uWidth,(.5-aUv.y)*uHeight,0.);}else{float angle=uTheta+(aUv.x-.5)*uWidth/uRadius;p=vec3(sin(angle)*uRadius,(.5-aUv.y)*uHeight-(aUv.x-.5)*uWidth*.12,cos(angle)*uRadius);}
  float depth=uCamera-p.z;float near=80.;float far=5000.;vec4 clip=vec4(p.x*uFocal/(uViewport.x*.5),p.y*uFocal/(uViewport.y*.5),(far+near)/(far-near)*depth-2.*far*near/(far-near),depth);
  clip.y-=2.*uOffset*depth/uViewport.y;
  if(uFlight>0.){vec2 targetFlat=vec2((uTarget.x+aUv.x*uTarget.z)/uViewport.x*2.-1.,1.-(uTarget.y+aUv.y*uTarget.w)/uViewport.y*2.);float w=mix(depth,650.,uFlight);vec3 ndc=mix(clip.xyz/clip.w,vec3(targetFlat,-.8),uFlight);clip=vec4(ndc*w,w);}
  gl_Position=clip;vDepth=depth;}`;
  const fs=`precision highp float;varying vec2 vUv;varying float vDepth;uniform sampler2D uImage;uniform float uKind,uGlow,uBack,uFade;uniform vec2 uFocus,uCrop;
  void main(){vec2 outside=max(max(-vUv,vUv-1.),0.);float d=length(outside);if(d>0.){if(uKind>.5||uGlow<.001||d>.055)discard;gl_FragColor=vec4(.91,.79,.57,uGlow*.42*exp(-d*70.));return;}
  vec2 uv=(vUv-.5)*uCrop+.5;vec4 texel=texture2D(uImage,uv);if(texel.a<.12)discard;
  float depthShade=uKind>.5?1.:mix(1.,.50,smoothstep(1000.,2200.,vDepth));float gray=dot(texel.rgb,vec3(.2126,.7152,.0722));vec3 color=mix(vec3(gray),texel.rgb,uGlow)*depthShade;
  if(uKind<.5){float edge=min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y));float rim=1.-smoothstep(0.,.006,edge);float light=exp(-length((vUv-uFocus)*vec2(.8,1.2))*3.);color+=uGlow*(vec3(.15,.12,.065)*light+vec3(.45,.35,.18)*rim);}
  gl_FragColor=vec4(color*uFade,texel.a);}`;
  const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  const program=this.program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  this.u={};for(const name of ['Offset','Viewport','Radius','Theta','Y','Width','Height','Camera','Focal','Kind','Flight','Target','Image','Glow','Back','Fade','Focus','Crop'])this.u[name]=gl.getUniformLocation(program,'u'+name);
  const vertices=[];for(let i=0;i<64;i++){const x=-.055+i/64*1.11,n=-.055+(i+1)/64*1.11;vertices.push(x,-.055,n,-.055,x,1.055,x,1.055,n,-.055,n,1.055);}
  this.count=vertices.length/2;const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);const loc=gl.getAttribLocation(program,'aUv');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);host.prepend(this.canvas);this.resize();
  this.canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();document.documentElement.classList.remove('webgl-ready');this.lost=true;});
 }
 async load(url){if(this.textures.has(url))return this.textures.get(url);const image=new Image();image.src=url;await image.decode();let source=image;if(/\.svg(?:\?|$)/i.test(url)){source=document.createElement('canvas');source.width=1200;source.height=800;source.getContext('2d').drawImage(image,0,0,1200,800);}
 const gl=this.gl,texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);const result={texture,image,aspect:image.naturalWidth/image.naturalHeight};this.textures.set(url,result);return result;}
 async init(cards){this.cards=cards;const textureURL=card=>card.project.image||`../assets/projects/${card.project.art}.svg`;await Promise.all([...new Set(cards.map(textureURL))].map(url=>this.load(url)));for(const card of cards)card.texture=this.textures.get(textureURL(card));try{this.stone=await this.load('../assets/projects/monument-cutout.webp');const c=document.createElement('canvas');c.width=160;c.height=Math.round(160/this.stone.aspect);const x=c.getContext('2d');x.drawImage(this.stone.image,0,0,c.width,c.height);this.stone.mask={width:c.width,height:c.height,data:x.getImageData(0,0,c.width,c.height).data};}catch{this.stone=null;}document.documentElement.classList.toggle('webgl-stone-ready',!!this.stone);document.documentElement.classList.add('webgl-ready');}
 resize(){this.width=innerWidth;this.height=innerHeight;this.cardWidth=1.30*(innerWidth<650?Math.min(235,innerWidth*.58):Math.min(315,innerWidth*.29,innerHeight*.38));
  const baseRadius=innerWidth<650?Math.max(250,innerWidth*.68):Math.min(535,Math.max(390,innerWidth*.35));
  this.radius=Math.max(baseRadius,this.cardWidth/.78);
  this.camera=this.radius+(innerWidth<650?1400:1050);
  this.focal=innerWidth<650?Math.min(innerHeight*1.15,1000):Math.min(innerHeight*1.4,1320);
  const r=Math.min(devicePixelRatio||1,1.5);this.canvas.width=Math.round(this.width*r);this.canvas.height=Math.round(this.height*r);this.gl.viewport(0,0,this.canvas.width,this.canvas.height);}
 point(card,u,v){const angle=card.theta+(u-.5)*card.width/this.radius,x=Math.sin(angle)*this.radius,y=(.5-v)*card.height-(u-.5)*card.width*.12,z=Math.cos(angle)*this.radius,depth=this.camera-z;return{x:this.width/2+x*this.focal/depth,y:this.height/2+card.offset-y*this.focal/depth,depth};}
 geometry(card){const top=[],bottom=[];for(let i=0;i<=24;i++){top.push(this.point(card,i/24,0));bottom.push(this.point(card,i/24,1));}card.mesh={top,bottom};const points=[...top,...bottom],xs=points.map(p=>p.x),ys=points.map(p=>p.y);card.rect={left:Math.min(...xs),top:Math.min(...ys),right:Math.max(...xs),bottom:Math.max(...ys)};card.rect.width=card.rect.right-card.rect.left;card.rect.height=card.rect.bottom-card.rect.top;return card.rect;}
 bounds(card){return card.rect;}
 setCommon(){const gl=this.gl,u=this.u;gl.useProgram(this.program);gl.uniform2f(u.Viewport,this.width,this.height);gl.uniform1f(u.Radius,this.radius);gl.uniform1f(u.Camera,this.camera);gl.uniform1f(u.Focal,this.focal);gl.uniform1i(u.Image,0);}
 drawSurface(texture,{kind=0,offset=0,theta=0,y=0,width,height,glow=0,back=0,fade=1,flight=0,target={left:0,top:0,width:1,height:1},focus={u:.5,v:.5}}){const gl=this.gl,u=this.u;gl.bindTexture(gl.TEXTURE_2D,texture.texture);gl.uniform1f(u.Offset,offset);gl.uniform1f(u.Kind,kind);gl.uniform1f(u.Theta,theta);gl.uniform1f(u.Y,y);gl.uniform1f(u.Width,width);gl.uniform1f(u.Height,height);gl.uniform1f(u.Glow,glow);gl.uniform1f(u.Back,back);gl.uniform1f(u.Fade,fade);gl.uniform1f(u.Flight,flight);gl.uniform4f(u.Target,target.left,target.top,target.width,target.height);gl.uniform2f(u.Focus,focus.u,focus.v);const ratio=(width/height)*(1-flight)+(target.width/target.height)*flight;gl.uniform2f(u.Crop,Math.min(1,ratio/texture.aspect),Math.min(1,texture.aspect/ratio));gl.drawArrays(gl.TRIANGLES,0,this.count);}
 draw(cards,{modalOpen=false,selected=null,dt=.016}={}){if(this.lost)return;const gl=this.gl;gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);this.setCommon();this.fade+=( (modalOpen?.30:1)-this.fade)*Math.min(1,dt*7);
  if(this.stone){const h=this.height*(this.width<650?.38:.46)*this.camera/this.focal,w=h*this.stone.aspect;this.stoneWorld={width:w,height:h};this.drawSurface(this.stone,{kind:1,width:w,height:h,fade:this.fade});}
  this.layoutCards(cards);
  for(const card of cards){card.glow=(card.glow||0)+(((this.hover===card&&!modalOpen)?1:0)-(card.glow||0))*Math.min(1,dt*10);if(!card.texture||card.hidden)continue;this.drawSurface(card.texture,{offset:card.offset,theta:card.theta,y:card.y,width:card.width,height:card.height,glow:card.glow,back:Math.cos(card.theta)<0?1:0,fade:card===selected&&card.flight?1:this.fade,flight:card.flight?.progress||0,target:card.flight?.target,focus:card.focus});}
 }
 layoutCards(cards) {
  const frontScale = this.focal / (this.camera - this.radius);
  const layoutHeight = this.cardWidth / 1.95;
  const imageHeight = layoutHeight * frontScale;
  const orbitRise = imageHeight * .60 + 4;
  const turnPitch = 2 * orbitRise + imageHeight * 1.12 + 5;
  for (const card of cards) {
   card.width = this.cardWidth;
   card.height = layoutHeight * 1.25;
   // Project the orbit centre independently of the curved photograph.
   // Its height depends only on this card's angle and scroll position.
   card.offset = -card.y / card.turnHeight * turnPitch + Math.tanh(8 * (Math.cos(card.theta) - this.radius / this.camera)) * orbitRise;
   this.geometry(card);
  }
 }
 stoneAt(x,y){if(!this.stone?.mask||!this.stoneWorld)return false;const scale=this.focal/this.camera,w=this.stoneWorld.width*scale,h=this.stoneWorld.height*scale;const u=(x-(this.width-w)/2)/w,v=(y-(this.height-h)/2)/h;if(u<0||u>1||v<0||v>1)return false;const m=this.stone.mask;return m.data[(Math.min(m.height-1,Math.floor(v*m.height))*m.width+Math.min(m.width-1,Math.floor(u*m.width)))*4+3]>60;}
 pick(x,y){let best=null;const stone=this.stoneAt(x,y);function bary(p,a,b,c){const den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(Math.abs(den)<.01)return null;const aa=((b.y-c.y)*(p.x-c.x)+(c.x-b.x)*(p.y-c.y))/den,bb=((c.y-a.y)*(p.x-c.x)+(a.x-c.x)*(p.y-c.y))/den,cc=1-aa-bb;return aa>=0&&bb>=0&&cc>=0?[aa,bb,cc]:null;}
  for(const card of this.cards){if(card.hidden||!card.mesh)continue;const r=card.rect;if(x<r.left||x>r.right||y<r.top||y>r.bottom)continue;for(let i=0;i<24;i++){const a=card.mesh.top[i],b=card.mesh.top[i+1],c=card.mesh.bottom[i],d=card.mesh.bottom[i+1];for(const tri of [[a,b,c],[b,d,c]]){const weights=bary({x,y},...tri);if(!weights)continue;const depth=tri.reduce((sum,p,j)=>sum+p.depth*weights[j],0);if(stone&&depth>this.camera-2)continue;if(!best||depth<best.depth)best={card,depth,u:(i+.5)/24,v:(y-r.top)/r.height};}}}if(best){best.card.focus={u:best.u,v:best.v};return best.card;}return null;}
 async fly(card,target,opening,duration){card.hidden=false;card.flight={target,progress:opening?0:1};const start=performance.now();await new Promise(resolve=>{const frame=now=>{const t=Math.min(1,(now-start)/duration),p=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;card.flight.progress=opening?p:1-p;if(t<1)requestAnimationFrame(frame);else resolve();};requestAnimationFrame(frame);});card.flight=null;card.hidden=opening;}
}
