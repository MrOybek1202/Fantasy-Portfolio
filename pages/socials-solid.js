/* Look-dev knobs. Defaults are the shipped look; open the page with ?tune=1 to adjust them live. */
const TUNE=window.PF_TUNE=window.PF_TUNE||{w:[.35,2.6,1.8,.6],t:[.12,.62]};
/* Continuous bevelled logo surfaces. Particle masks and meshes share coordinates. */
window.createSocialSolid = function(gl, masks, options) {
  'use strict';
  options=options||{};
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  const derivatives=gl.getExtension('OES_standard_derivatives');
  const vertex = `
  precision highp float;
  attribute vec3 aPosition; attribute vec3 aNormal;attribute vec2 aFeatherUv;
  varying vec2 vFeatherUv;
  uniform float uMaterial;uniform float uTime; uniform float uAspect; uniform float uScale;
  uniform vec2 uPointer; uniform float uReflection;uniform float uShape;
  varying vec3 vNormal; varying vec3 vPosition;varying vec3 vWorldPosition;varying vec3 vLocalNormal;
  void main(){
    vec3 p=aPosition,n=aNormal;vLocalNormal=aNormal;vFeatherUv=aFeatherUv;
    if(uMaterial>8.5){
      float chips=sin(p.x*38.+sin(p.y*31.))*sin(p.y*42.+p.x*17.);
      p+=n*chips*.0015;
    }
    if(abs(uMaterial-1.)<.1){
      float wave=sin(p.x*15.+p.y*7.+uTime*.9)*sin(p.y*12.-uTime*.7);
      p+=n*wave*.004;
      n=normalize(n+vec3(sin(p.x*15.+uTime*.9),cos(p.y*12.-uTime*.7),0.)*.018);
    }
    float ry=sin(uTime*.22)*.10+uPointer.x*.14;
    if(abs(uMaterial-1.)<.1)ry=uPointer.x*.14;
    if(uMaterial>8.5||uMaterial<.5)ry+=.30;
    float rx=uPointer.y*.06;
    if(uShape<.5&&abs(uMaterial-8.)<.1){ry+=.19;rx-=.07;}
    mat2 y=mat2(cos(ry),-sin(ry),sin(ry),cos(ry));
    mat2 x=mat2(cos(rx),-sin(rx),sin(rx),cos(rx));
    p.xz=y*p.xz;n.xz=y*n.xz;p.yz=x*p.yz;n.yz=x*n.yz;
    float depth=4./(4.-p.z);
    vec2 screen=p.xy*depth*uScale;screen.y+=.08;
    if(uReflection>.5){screen.y=-.66-(screen.y+.66)*.26;screen.x+=sin(p.y*38.+uTime*1.3)*.012;}
    gl_Position=vec4(screen.x/uAspect,screen.y,-p.z*.1,1.);
    vPosition=aPosition;vNormal=n;vWorldPosition=p;
  }`;
  const fragment = `
  ${derivatives?'#extension GL_OES_standard_derivatives : enable':''}
  precision highp float;
  varying vec2 vFeatherUv;
  uniform sampler2D uFeatherPhoto;
  uniform float uHasFeatherPhoto;
  uniform vec4 uTuneW,uTuneT;uniform float uMaterial;uniform float uIntegrity;uniform float uTime;uniform float uReflection;uniform float uShape;
  uniform sampler2D uBackground;uniform sampler2D uPhoto;uniform sampler2D uSidePhoto;uniform sampler2D uTopPhoto;uniform vec3 uWaterSize;uniform vec2 uWaterDepth;uniform float uWaterExposure;uniform vec2 uResolution;uniform vec2 uImageSize;
  varying vec3 vNormal;varying vec3 vPosition;varying vec3 vWorldPosition;varying vec3 vLocalNormal;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  vec3 waterNoise(vec2 p){
    vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),du=6.*f*(1.-f);
    float a=hash(i),b=hash(i+vec2(1.,0.)),c=hash(i+vec2(0.,1.)),d=hash(i+1.);
    return vec3(mix(mix(a,b,u.x),mix(c,d,u.x),u.y),du.x*mix(b-a,d-c,u.y),du.y*mix(c-a,d-b,u.x));
  }
  vec3 environment(vec2 uv){
    float ar=uResolution.x/uResolution.y,im=uImageSize.x/uImageSize.y;
    vec2 cover=vec2(min(1.,ar/im),min(1.,im/ar));
    return texture2D(uBackground,(uv-.5)*cover/(abs(uMaterial-1.)<.1?1.:1.025)+.5).rgb;
  }
  float fbm(vec2 p){return noise(p)*.55+noise(p*2.07)*.27+noise(p*4.17)*.12+noise(p*8.29)*.06;}
  vec3 linearColor(vec3 c){return pow(max(c,vec3(0.)),vec3(2.2));}
  vec3 displayColor(vec3 c){
    c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
    return pow(clamp(c,0.,1.),vec3(1./2.2));
  }
  vec3 reliefNormal(vec3 n,float height){
    #ifdef GL_OES_standard_derivatives
    vec3 dx=dFdx(vWorldPosition),dy=dFdy(vWorldPosition);
    vec3 r1=cross(dy,n),r2=cross(n,dx);
    float det=dot(dx,r1);
    return normalize(abs(det)*n-sign(det)*(dFdx(height)*r1+dFdy(height)*r2));
    #else
    return n;
    #endif
  }
  vec3 stoneLight(vec3 n,vec3 v,vec3 l,vec3 radiance,vec3 albedo,float rough){
    vec3 h=normalize(v+l);float nv=max(.001,dot(n,v)),nl=max(0.,dot(n,l));
    float nh=max(0.,dot(n,h)),vh=max(0.,dot(v,h));
    float a=rough*rough,a2=a*a;
    float denominator=nh*nh*(a2-1.)+1.;
    float distribution=a2/(3.14159265*denominator*denominator);
    float k=(rough+1.)*(rough+1.)/8.;
    float geometry=(nv/(nv*(1.-k)+k))*(nl/(nl*(1.-k)+k));
    vec3 fresnel=vec3(.04)+vec3(.96)*pow(1.-vh,5.);
    vec3 specular=distribution*geometry*fresnel/max(.001,4.*nv*max(.001,nl));
    return ((1.-fresnel)*albedo/3.14159265+specular)*radiance*nl;
  }
  void main(){
    vec2 p=vPosition.xy;
    float patches=noise(p*26.);
    float dissolve=smoothstep(patches-.08,patches+.08,uIntegrity*1.24-.12);
    if(dissolve<.01)discard;
    vec3 n=normalize(vNormal),light=normalize(vec3(-.5,.7,1.));
    float diffuse=max(0.,dot(n,light));float fresnel=pow(1.-max(0.,n.z),3.);
    float grain=hash(floor(p*490.)),rock=noise(p*15.);
    vec2 uv=gl_FragCoord.xy/uResolution;
    vec3 reflected=environment(uv+n.xy*.23);
    vec3 color;float alpha=1.;
    if(uMaterial<.5){
      vec2 uvSand=vPosition.xy+vPosition.z*vec2(.37,.51);
      float coarse=noise(uvSand*92.);
      float fine=noise(uvSand*220.);
      float variation=fbm(uvSand*12.);
      float pores=pow(1.-coarse,5.);
      float height=coarse*.0026+fine*.0008-pores*.003;
      vec3 sandNormal=reliefNormal(n,height);
      vec3 view=normalize(vec3(0.,0.,4.)-vWorldPosition);
      vec3 base=mix(vec3(.32,.17,.06),vec3(.68,.43,.20),.30+variation*.48+coarse*.20);
      base=mix(base,vec3(.91,.82,.60),smoothstep(.76,.91,fine)*.28);
      vec3 albedo=linearColor(base);
      vec3 lit=stoneLight(sandNormal,view,normalize(vec3(-.75,.65,.8)),vec3(4.7,3.9,2.9),albedo,.88);
      lit+=stoneLight(sandNormal,view,normalize(vec3(.7,.35,.6)),vec3(.55,.68,.95),albedo,.88);
      color=displayColor((lit+albedo*vec3(.24,.22,.20))*(1.-pores*.35));
    }else if(uMaterial<1.5){
      float waveHeight=sin(p.x*19.+p.y*8.+uTime*.9)*sin(p.y*17.-uTime*.8)*.004*uTuneW.y;
      waveHeight+=sin(p.x*43.-p.y*31.+uTime*.6)*.0009*uTuneW.y;
      waveHeight+=sin(p.x*11.+p.y*13.-uTime*.5)*sin(p.y*9.+uTime*.35)*.0035*uTuneW.y;
      n=reliefNormal(n,waveHeight);
      vec3 view=normalize(vec3(0.,0.,4.)-vWorldPosition);
      float nv=max(.001,dot(n,view));
      float waterFresnel=.02037+.97963*pow(1.-nv,5.);
      vec3 ray=refract(-view,n,1./1.333);
      float thickness=max(.12,abs(vPosition.z)*2.0);
      vec2 bend=(ray.xy/max(.15,-ray.z)+view.xy/max(.15,view.z))*thickness*.85;
      bend.x/=uResolution.x/uResolution.y;
      vec3 transmission=linearColor(environment(uv+bend));
      transmission*=exp(-vec3(.16,.045,.025)*thickness*uTuneW.z);
      vec3 reflectedRay=reflect(-view,n);
      vec3 studio=mix(vec3(.012,.020,.028),vec3(.22,.32,.39),clamp(reflectedRay.y*.6+.5,0.,1.));
      // Broad sky windows and narrow reflected light sources, outside the frame.
      vec2 card=reflectedRay.xy/max(.12,reflectedRay.z);
      float leftWindow=1.-smoothstep(.40,1.,max(abs((card.x+.75)/.26),abs((card.y-.65)/.80)));
      float rightWindow=1.-smoothstep(.35,1.,max(abs((card.x-.85)/.12),abs((card.y-.25)/.65)));
      float ceiling=1.-smoothstep(.40,1.,max(abs(card.x/.85),abs((card.y-1.6)/.12)));
      studio+=(vec3(32.,35.,38.)*leftWindow+vec3(22.,28.,32.)*rightWindow+vec3(38.,40.,42.)*ceiling)*uTuneW.x;
      studio+=linearColor(environment(vec2(.5)+reflectedRay.xy*.9))*2.;
      vec3 radiance=transmission*(1.-waterFresnel)+studio*waterFresnel;
      float cA=sin(p.x*31.+uTime*.7+sin(p.y*17.-uTime*.5)*1.6),cB=sin(p.y*29.-uTime*.6+sin(p.x*19.+uTime*.4)*1.4);
      radiance+=vec3(.22,.62,.82)*pow(max(0.,cA*cB),3.)*.16*(1.-waterFresnel)*smoothstep(.05,.3,thickness);
      // Tiny bubbles sit inside the body; they do not become a surface texture.
      vec2 bubbleUV=p*32.;vec2 cell=floor(bubbleUV);vec2 q=fract(bubbleUV)-.5;
      float bubbleSize=.035+hash(cell)*.055;
      float bubble=exp(-pow((length(q)-bubbleSize)*130.,2.))*step(.982,hash(cell+17.));
      radiance+=bubble*.18;
      color=pow(clamp(radiance,0.,1.),vec3(1./2.2));
      vec4 front=texture2D(uPhoto,vPosition.xy/2.4+.5);
      vec4 side=texture2D(uSidePhoto,vec2(vPosition.z/uWaterSize.z+.5,vPosition.y/uWaterSize.y+.5));
      vec4 top=texture2D(uTopPhoto,vec2(vPosition.x/uWaterSize.x+.5,-vPosition.z/uWaterSize.z+.5));
      // Texture projection follows the object surface, not the camera direction.
      vec3 weights=pow(abs(normalize(vLocalNormal)),vec3(4.));
      weights*=vec3(smoothstep(.001,.04,side.a),smoothstep(.001,.04,top.a),smoothstep(.001,.04,front.a));
      float weightSum=weights.x+weights.y+weights.z;
      vec3 photographicSurface=(side.rgb*weights.x+top.rgb*weights.y+front.rgb*weights.z)/max(.001,weightSum);
      color=mix(color,photographicSurface,uTuneW.w*smoothstep(.01,.25,weightSum));
      alpha=.99;
    }else if(uMaterial<2.5){
      color=mix(vec3(.14,.09,.42),vec3(.48,.66,1.),diffuse);
      color+=pow(grain,38.)*vec3(.8,.9,1.)*2.;
      color+=fresnel*vec3(.34,.24,.8);
    }else if(uMaterial<3.5){
      float cloud=noise(p*7.+vec2(uTime*.08,0.));
      color=mix(vec3(.18,.23,.29),vec3(.67,.73,.78),cloud)*(.65+.35*diffuse);
      alpha=.76+cloud*.16;
    }else if(uMaterial<4.5){
      float fissure=pow(1.-abs(noise(p*18.)-.5)*2.,22.);
      color=mix(vec3(.10,.025,.012),vec3(.48,.07,.008),diffuse);
      color+=fissure*vec3(1.8,.54,.035)+pow(grain,45.)*vec3(1.,.6,.13);
    }else if(uMaterial<5.5){
      float facet=hash(floor(p*13.));
      color=mix(vec3(.13,.07,.34),vec3(.49,.61,.89),diffuse)*(.65+facet*.65);
      color+=reflected*.32+pow(diffuse,70.)*.85+fresnel*vec3(.23,.36,.7);
    }else if(uMaterial<6.5){
      float band=smoothstep(.06,.94,.5+.5*sin(n.y*9.+n.x*5.+n.z*8.+p.y*2.));
      color=mix(vec3(.035,.05,.07),vec3(.73,.82,.9),band);
      color=mix(color,reflected, .36)+pow(diffuse,100.)*.9+fresnel*.28;
    }else if(uMaterial<7.5){
      float softLight=.74+.22*diffuse+.04*fresnel;
      float downGrain=noise(vPosition.xy*120.+vPosition.z*26.);
      color=vec3(.96,.94,.94)*(.88+.09*diffuse+.029*downGrain);
      if(vFeatherUv.y>=0.){
        float vane=abs(vFeatherUv.x),t=vFeatherUv.y;
        float shaft=exp(-vane*32.)*sin(t*3.14159);
        float barbPhase=(t+.48*vane)*118.;
        float barb=.5+.5*sin(barbPhase);
        ${derivatives?`barb=mix(barb,.5,smoothstep(1.1,4.,fwidth(barbPhase)));`:''}
        float overlap=smoothstep(.0,.65,t);
        vec3 down=mix(vec3(.84,.81,.84),vec3(1.,.99,.98),.47+.53*overlap);
        vec2 axis=vec2(1330.,864.);
        vec2 crossAxis=normalize(vec2(-axis.y,axis.x));
        float width=pow(max(0.,sin(t*3.14159)),.64);
        vec2 photoUv=(vec2(118.,68.)+axis*t+crossAxis*vFeatherUv.x*width*209.)/vec2(1536.,1024.);
        vec4 photo=texture2D(uFeatherPhoto,photoUv);
        float photoLuma=dot(photo.rgb,vec3(.2126,.7152,.0722));
        float photoWeight=uHasFeatherPhoto*smoothstep(.55,.94,photo.a);
        float fibers=mix(.93+.065*barb,.60+.40*photoLuma,photoWeight*.84);
        float edgeDown=smoothstep(.57,.98,vane)*(.024+.025*barb);
        color=down*(softLight+.045*(1.-vane)+edgeDown)*fibers+shaft*.032;
      }
    }else if(uMaterial<8.5){
      // Each coordinate is measured across the fibers, with a small second pass between bundles.
      vec3 q=vPosition;
      float flow,returning;
      if(uShape<.5){
        float run=max(.12,.88-q.x);
        float noseBlend=1.-smoothstep(.30,.76,q.x);
        float fan=atan(q.y-.67+.14*q.z*noseBlend,run);
        float sweep=run/(run+.32);
        flow=24.*(fan+sweep*.14*sin(3.2*q.x+2.4*fan)+.05*q.z*noseBlend);
        returning=flow+2.6*noseBlend*sin(2.3*q.x+4.*fan)+1.3;
      }else if(uShape<1.5){
        // The head sweeps diagonally across both faces. The tail follows its own curl.
        float head=q.y-.86*q.x+.61*q.z+.065*sin(2.6*q.x+1.9*q.z);
        float legTurn=1.-smoothstep(-.82,-.46,q.y);
        float tailTurn=(1.-smoothstep(-.70,-.34,q.x))*(1.-smoothstep(-.23,-.06,q.y));
        float leg=-.45-.78*q.x+.14*q.y+.40*q.z;
        float tail=q.y+.67*(q.x+.52)-.70*pow(q.x+.48,2.)+.38*q.z+.36;
        flow=20.*mix(mix(head,leg,legTurn),tail,tailTurn);
        returning=flow+2.8*sin(2.7*q.x+2.8*q.y-1.5*q.z);
      }else{
        // A continuous sweep crosses the upright and curls through the shoulder.
        float shoulderTurn=smoothstep(-.38,.32,q.x)*smoothstep(-.64,.15,q.y);
        flow=20.*(q.y-.97*q.x+.40*q.z+shoulderTurn*.14*sin(3.5*q.x+.75));
        returning=flow+2.7*sin(3.1*q.y-1.6*q.z);
      }
      float variation=noise(vec2(q.x*3.+q.z*.8,flow*.71));
      float bundleA=mix(noise(vec2(q.x*1.8,flow*.55)),noise(vec2(q.z*2.+q.x,flow*2.1)),.32);
      float bundleB=mix(noise(vec2(q.y*1.6,returning*.65)),noise(vec2(q.z*2.-q.y,returning*2.3)),.36);
      float over=uTuneT.x*smoothstep(.49,.74,bundleB)*smoothstep(.32,.65,1.-bundleA);
      float phaseA=flow*10.9*uTuneT.y+2.8*noise(vec2(q.x*2.5,flow*1.9));
      float phaseB=returning*11.6*uTuneT.y+3.1*noise(vec2(q.y*2.8,returning*2.1));
      float finePhaseA=phaseA*1.73+2.3*noise(vec2(q.x*2.9,flow*2.8));
      float finePhaseB=phaseB*1.69+2.5*noise(vec2(q.y*3.1,returning*2.6));
      float visibilityA=1.,visibilityB=1.;
      float fineVisibilityA=.35,fineVisibilityB=.35;
      ${derivatives?`
      visibilityA=1.-smoothstep(1.2,4.1,fwidth(phaseA));
      visibilityB=1.-smoothstep(1.2,4.1,fwidth(phaseB));
      fineVisibilityA=1.-smoothstep(.95,3.8,fwidth(finePhaseA));
      fineVisibilityB=1.-smoothstep(.95,3.8,fwidth(finePhaseB));
      `:''}
      float bundle=mix(bundleA,bundleB,over);
      // Vary the brightness of neighboring fibers without breaking their lengthwise flow.
      float fiberA=noise(vec2(q.x*.85+q.z*.35,phaseA/6.283));
      float fiberB=noise(vec2(q.y*.91-q.z*.35,phaseB/6.283));
      float strandA=pow(.5+.5*cos(phaseA),4.)*visibilityA*(.42+.58*fiberA);
      float strandB=pow(.5+.5*cos(phaseB),4.)*visibilityB*(.42+.58*fiberB);
      float strand=mix(strandA,strandB,over);
      float fineA=pow(.5+.5*cos(finePhaseA),5.)*fineVisibilityA;
      float fineB=pow(.5+.5*cos(finePhaseB),5.)*fineVisibilityB;
      float fineStrand=mix(fineA*(1.-.70*strandA),fineB*(1.-.70*strandB),over);
      float layerA=noise(vec2(q.x*1.7,phaseA*.21));
      float layerB=noise(vec2(q.y*1.8,phaseB*.21));
      float layer=mix(layerA,layerB,over);
      float tintA=noise(vec2(q.x*1.4+q.z*.4,phaseA*.35));
      float tintB=noise(vec2(q.y*1.5-q.z*.4,phaseB*.37));
      float silverThread=mix(mix(.52,tintA,visibilityA),mix(.52,tintB,visibilityB),over);
      vec3 view=normalize(vec3(0.,0.,4.)-vWorldPosition);
      float edge=pow(1.-abs(dot(n,view)),3.);
      vec3 halfLight=normalize(light+view);
      vec3 fiberNormal=reliefNormal(n,.00039*strand+.00016*fineStrand+.00024*layer);
      float sheen=pow(max(0.,dot(fiberNormal,halfLight)),12.);
      float fiberLight=max(0.,dot(fiberNormal,light));
      float glint=sheen;
      ${derivatives?`
      vec3 dx=dFdx(vWorldPosition),dy=dFdy(vWorldPosition);
      vec3 tangentA=dx*dFdy(phaseA)-dy*dFdx(phaseA);
      vec3 tangentB=dx*dFdy(phaseB)-dy*dFdx(phaseB);
      float alongA=dot(tangentA/max(length(tangentA),.00001),halfLight);
      float alongB=dot(tangentB/max(length(tangentB),.00001),halfLight);
      glint=mix(exp(-8.*alongA*alongA),exp(-8.*alongB*alongB),over);
      glint*=pow(max(0.,dot(fiberNormal,halfLight)),3.);
      `:''}
      vec3 blue=mix(vec3(.14,.28,.46),vec3(.31,.68,.94),variation);
      float side=smoothstep(.32,.90,abs(vLocalNormal.x));
      float silverShare=smoothstep(.16,.83,mix(.15*bundle+.85*silverThread,mix(.57,silverThread,.48),side));
      vec3 silver=mix(blue,vec3(.86,.92,.98),silverShare);
      float strandShadow=mix(pow(.5+.5*cos(phaseA+1.15),4.)*visibilityA,pow(.5+.5*cos(phaseB+1.15),4.)*visibilityB,over);
      color=silver*(.28+.39*diffuse+.14*fiberLight+.07*layer-.13*strandShadow);
      vec3 fiberHighlight=mix(vec3(.41,.70,.99),vec3(.87,.93,1.),silverShare);
      color+=fiberHighlight*(strand*(.09+.27*glint)+fineStrand*(.07+.17*glint)+.080*sheen*(.65+.35*bundle)+edge*.055);
    }else{
      vec2 stoneUV=vPosition.xy+vPosition.z*vec2(.31,.47);
      float strata=fbm(stoneUV*5.5);
      float aggregate=noise(stoneUV*87.);
      float mineral=noise(stoneUV*170.);
      float pits=pow(1.-noise(stoneUV*110.),8.);
      float relief=fbm(stoneUV*24.)*.004+aggregate*.0009-pits*.0023;
      n=reliefNormal(n,relief);
      vec3 view=normalize(vec3(0.,0.,4.)-vWorldPosition);
      vec3 base=mix(vec3(.27,.28,.26),vec3(.49,.47,.41),strata);
      base*=.84+aggregate*.24;
      base=mix(base,vec3(.64,.63,.58),smoothstep(.78,.9,mineral)*.35);
      vec3 albedo=linearColor(base);
      float roughness=clamp(.76+aggregate*.17,.65,.97);
      vec3 direct=stoneLight(n,view,normalize(vec3(-.8,.8,.6)),vec3(4.3,3.65,2.8),albedo,roughness);
      direct+=stoneLight(n,view,normalize(vec3(.6,.25,.8)),vec3(.65,.85,1.2),albedo,roughness);
      direct+=stoneLight(n,view,normalize(vec3(.15,-.4,-.8)),vec3(.45,.42,.33),albedo,roughness);
      float occlusion=.74+.26*noise(stoneUV*50.);
      vec3 ambient=albedo*vec3(.28,.34,.42)*occlusion;
      color=displayColor((direct+ambient)*(1.-pits*.55));
    }
    if(uShape<.5&&uMaterial>7.5&&uMaterial<8.5){
      float run=max(.12,.88-vPosition.x);
      float angle=(vPosition.y-.67)/run;
      float front=smoothstep(.15,.75,vLocalNormal.z);
      float occlusion=exp(-pow((angle+1.02)/.18,2.))*front;
      float contact=exp(-pow((angle+.93)/.075,2.))*front;
      color*=1.-.60*occlusion-.14*contact;
    }
    gl_FragColor=vec4(color,alpha*dissolve*(uReflection>.5?.12:1.));
  }`;
  const program=gl.createProgram();
  gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));
  gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const position=gl.getAttribLocation(program,'aPosition'),normal=gl.getAttribLocation(program,'aNormal');
  const featherUv=gl.getAttribLocation(program,'aFeatherUv');
  const uniforms=Object.fromEntries(['uTuneW','uTuneT','uTime','uAspect','uScale','uPointer','uReflection','uMaterial','uIntegrity','uBackground','uResolution','uImageSize','uPhoto','uSidePhoto','uTopPhoto','uWaterSize','uWaterDepth','uWaterExposure','uShape','uFeatherPhoto','uHasFeatherPhoto'].map(k=>[k,gl.getUniformLocation(program,k)]));
  const featherTexture=options.featherImage&&gl.createTexture();
  if(featherTexture){
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D,featherTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,options.featherImage);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
  }
  const makePhotoTexture=plate=>{
    const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,plate);
    gl.activeTexture(gl.TEXTURE0);return texture;
  };
  const photoTextures=(options.plates||[]).map(makePhotoTexture);
  const sideTextures=(options.sidePlates||[]).map(makePhotoTexture);
  const topTextures=(options.topPlates||[]).map(makePhotoTexture);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=v=>{const m=Math.hypot(...v)||1;return v.map(x=>x/m);};
  const nose=[.88,.67,.07];
  const planePanels=[
    [[-.94,-.13,.13],[-.40,-.26,.23],nose],
    [[-.49,-.15,.02],[-.43,-.68,.02],nose],
    [[-.17,-.39,.16],[.53,-.64,.11],nose]
  ];
  function foldedThreadPlane(){
    const vertices=[],indices=[];
    for(const [panel,corners] of planePanels.entries()){
      const [a,b,c]=corners;
      const normal=unit(cross(b.map((v,i)=>v-a[i]),c.map((v,i)=>v-a[i])));
      const center=a.map((v,i)=>(v+b[i]+c[i])/3);
      const perimeter=corners.flatMap((corner,index)=>{
        const radius=index===2?.025:index===0&&panel===0?.28:panel===2&&index===1?.24:.09;
        const before=corners[(index+2)%3],after=corners[(index+1)%3];
        return Array.from({length:7},(_,step)=>{
          const t=step/6;
          return corner.map((v,i)=>v+radius*((before[i]-v)*(1-t)**2+(after[i]-v)*t*t));
        });
      });
      const start=vertices.length/6,count=perimeter.length;
      const rings=[[.18,1],[.05,.93],[0,.72],[0,.29],[.07,.06],[.18,0]];
      for(const [inset,depth] of rings){
        perimeter.forEach(([x,y,front],index)=>{
          const before=perimeter[(index+count-1)%count],after=perimeter[(index+1)%count];
          const outward=unit([after[1]-before[1],before[0]-after[0],0]);
          const edgeWeight=Math.sin(Math.PI*depth);
          const face=depth>.5?normal:[0,0,-1];
          const n=unit(face.map((v,i)=>v*(1-.78*edgeWeight)+outward[i]*edgeWeight));
          const back=-.12+.155*Math.max(0,Math.min(1,(x-.62)/.26));
          vertices.push(x+(center[0]-x)*inset,y+(center[1]-y)*inset,back+(front-back)*depth,...n);
        });
      }
      const top=vertices.length/6,bottom=top+1;
      vertices.push(center[0],center[1],center[2]+(panel===1?.008:.045),...normal,center[0],center[1],-.12,0,0,-1);
      const rear=start+(rings.length-1)*count;
      for(let edge=0;edge<count;edge++){
        const next=(edge+1)%count;
        indices.push(top,start+edge,start+next,bottom,rear+next,rear+edge);
        for(let ring=0;ring<rings.length-1;ring++){
          const base=start+ring*count;
          indices.push(base+edge,base+count+edge,base+next,base+next,base+count+edge,base+count+next);
        }
      }
    }
    return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
  }
  function appendFeather(out,p,n,flow,length,radius,bend,lift){
    const across=unit(cross(n,flow)),along=unit(cross(across,n));
    const segments=10,sides=[-1,0,1];
    const point=(j,side)=>{
      const t=j/segments,u=t-.5;
      const taper=Math.pow(Math.sin(Math.PI*t),.46)*(1.07-.14*t);
      const x=side*radius*taper;
      const height=-.003+lift*t*t+(side===0?.009:0);
      const normal=unit(n.map((v,i)=>v+across[i]*side*.48-along[i]*t*.30));
      return [...p.map((v,i)=>v+along[i]*u*length+across[i]*(x+bend*u*u)+n[i]*height),...normal,side,t];
    };
    for(let j=0;j<segments;j++)for(let i=0;i<sides.length-1;i++){
      const a=point(j,sides[i]),b=point(j,sides[i+1]),c=point(j+1,sides[i]),d=point(j+1,sides[i+1]);
      out.push(...a,...b,...c,...b,...d,...c);
    }
  }
  function featherDetails(mesh, shape){
    const {vertices,indices}=mesh;
    const areas=new Float64Array(indices.length/3);
    let total=0,seed=31+shape;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const read=(i,start)=>Array.from(vertices.subarray(indices[i]*6+start,indices[i]*6+start+3));
    for(let i=0;i<areas.length;i++){
      const a=read(i*3,0),b=read(i*3+1,0),c=read(i*3+2,0);
      total+=Math.hypot(...cross(b.map((v,j)=>v-a[j]),c.map((v,j)=>v-a[j])));
      areas[i]=total;
    }
    const out=[], count=shape===0?3400:3800;
    for(let k=0;k<count;k++){
      const target=(k+rand())*total/count;
      let lo=0,hi=areas.length-1;
      while(lo<hi){const mid=(lo+hi)>>1;if(areas[mid]<target)lo=mid+1;else hi=mid;}
      const r=Math.sqrt(rand()),t=rand();
      const sample=start=>{
        const a=read(lo*3,start),b=read(lo*3+1,start),c=read(lo*3+2,start);
        return a.map((v,j)=>v*(1-r)+r*(b[j]*(1-t)+c[j]*t));
      };
      const p=sample(0),n=unit(sample(3));
      const flow=shape===0?[-.94,-.54,.14]:[.20+p[0]*.42,-1.,Math.sin(p[0]*4.)*.28];
      const length=.105+rand()*.12;
      const radius=length*(.24+rand()*.05);
      const bend=(rand()-.5)*.032;
      appendFeather(out,p,n,flow,length,radius,bend,.04);
    }
    return new Float32Array(out);
  }
  function featherStudy(){
    const rows=160,columns=20;
    const point=(u,t)=>{
      const featherLength=Math.max(0,(t-.08)/.92);
      const vane=Math.pow(Math.sin(Math.PI*featherLength),.64)*(.92+.25*t);
      const edge=Math.pow(Math.abs(u),6);
      const splits=t*151.+2.2*Math.sin(t*32.)+(u<0?2.1:0);
      const split=Math.pow(.5+.5*Math.cos(splits),10)*(.025+.077*Math.pow(.5+.5*Math.sin(t*59.+u),2));
      const width=Math.max(.013*(1-t),vane*(u<0?.33:.43)*(1-edge*split));
      const shaft=.31*(t*t-.30);
      const x=shaft+u*width,y=(t-.5)*2.13;
      const z=.16*t*t-.025+vane*(.044*Math.exp(-u*u*110.)-.114*u*u);
      return [x*.87+y*.49,y*.87-x*.49,z];
    };
    const vertices=[];
    const vertex=(i,j)=>{
      const u=2*j/columns-1,t=i/rows;
      const p=point(u,t);
      const a=point(u+.001,t),b=point(u,Math.min(1,t+.001)),c=point(u,Math.max(0,t-.001));
      const n=unit(cross(a.map((v,k)=>v-p[k]),b.map((v,k)=>v-c[k])));
      return [...p,...n,u,t];
    };
    for(let i=0;i<rows;i++)for(let j=0;j<columns;j++){
      const a=vertex(i,j),b=vertex(i,j+1),c=vertex(i+1,j),d=vertex(i+1,j+1);
      vertices.push(...a,...b,...c,...b,...d,...c);
    }
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    return {buffer,count:0,bytes:vertices.length*4,details:{buffer,count:vertices.length/8}};
  }
  const meshes=options.featherStudy?[featherStudy()]:masks.map((mask,shape)=>{
    if(options.water||options.threads){
      let profile=options.profiles[shape];
      if(options.threads&&shape===1)profile={...profile,half:.20,dome:.17};
      const generated=options.threads&&shape===0
        ?foldedThreadPlane()
        :window.buildSocialWaterMesh(mask,profile);
      const buffer=gl.createBuffer();
      let details;
      if(options.feathers){
        const detailVertices=featherDetails(generated,shape),detailBuffer=gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,detailBuffer);gl.bufferData(gl.ARRAY_BUFFER,detailVertices,gl.STATIC_DRAW);
        details={buffer:detailBuffer,count:detailVertices.length/8};
      }
      let {vertices,indices}=generated;
      if(indices instanceof Uint32Array&&!gl.getExtension('OES_element_index_uint')){
        const expanded=new Float32Array(indices.length*6);for(let i=0;i<indices.length;i++)expanded.set(vertices.subarray(indices[i]*6,indices[i]*6+6),i*6);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,expanded,gl.STATIC_DRAW);
        return {details,depthRange:generated.depthRange,buffer,count:expanded.length/6,bytes:expanded.byteLength};
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
      const indexBuffer=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
      return {details,depthRange:generated.depthRange,buffer,indexBuffer,indexType:indices instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,count:indices.length,bytes:vertices.byteLength+indices.byteLength};
    }
    const size=mask.width||240,pixels=mask.data||mask,factor=size/240,unit=100*factor,dist=new Float32Array(size*size),data=[];
    const occupied=(x,y)=>x>=0&&y>=0&&x<size&&y<size&&pixels[(y*size+x)*4+3]>100;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++)dist[y*size+x]=occupied(x,y)?1000:0;
    for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++)if(dist[y*size+x])dist[y*size+x]=Math.min(dist[y*size+x],dist[y*size+x-1]+1,dist[(y-1)*size+x]+1,dist[(y-1)*size+x-1]+1.414,dist[(y-1)*size+x+1]+1.414);
    for(let y=size-2;y>0;y--)for(let x=size-2;x>0;x--)if(dist[y*size+x])dist[y*size+x]=Math.min(dist[y*size+x],dist[y*size+x+1]+1,dist[(y+1)*size+x]+1,dist[(y+1)*size+x-1]+1.414,dist[(y+1)*size+x+1]+1.414);
    const rawHeight=(x,y)=>{
      const px=(x-size/2)/unit,py=(y-size/2)/unit;
      if(options.water){
        const distance=(dist[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]||0)/factor;
        // A smoothly inflated cross section, rather than a flat face and bevel.
        return .025+.47*Math.sqrt(1.-Math.exp(-distance/16.));
      }
      const bevel=Math.sin(Math.min(1,(dist[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]||0)/18)*Math.PI*.5);
      const dome=Math.sqrt(Math.max(0,1-Math.min(.99,px*px*.55+py*py*.55)));
      return .07+bevel*(.18+dome*.17);
    };
    const height=(x,y)=>(rawHeight(x,y)*4+rawHeight(x-2,y)+rawHeight(x+2,y)+rawHeight(x,y-2)+rawHeight(x,y+2))/8;
    function front(x,y){
      const sample=options.water?5*factor:3;
      const dx=(height(x+sample,y)-height(x-sample,y))*unit/(sample*2),dy=(height(x,y+sample)-height(x,y-sample))*unit/(sample*2);
      const length=Math.hypot(dx,dy,1);
      return [(x-size/2)/unit,(size/2-y)/unit,height(x,y),-dx/length,dy/length,1/length];
    }
    function wall(a,b,n){
      if(options.water){
        const bottomA=[a[0],a[1],-a[2],a[3],a[4],-a[5]],bottomB=[b[0],b[1],-b[2],b[3],b[4],-b[5]];
        data.push(...a,...bottomA,...b,...b,...bottomA,...bottomB);return;
      }
      const topA=[...a.slice(0,3),...n],topB=[...b.slice(0,3),...n];
      const bottomA=[a[0],a[1],-.20,...n],bottomB=[b[0],b[1],-.20,...n];
      data.push(...topA,...bottomA,...topB,...topB,...bottomA,...bottomB);
    }
    for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++)if(occupied(x,y)){
      const a=front(x,y),b=front(x+1,y),c=front(x,y+1),d=front(x+1,y+1);
      data.push(...a,...c,...b,...b,...c,...d);
      if(!occupied(x-1,y))wall(c,a,[-1,0,0]);
      if(!occupied(x+1,y))wall(b,d,[1,0,0]);
      if(!occupied(x,y-1))wall(a,b,[0,1,0]);
      if(!occupied(x,y+1))wall(d,c,[0,-1,0]);
    }
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    return {buffer,count:data.length/6,bytes:data.length*4};
  });
  return {
    stats:{meshBytes:meshes.reduce((sum,mesh)=>sum+mesh.bytes,0),triangles:meshes.map(mesh=>mesh.count/3),photoTextureBytes:[...(options.plates||[]),...(options.sidePlates||[]),...(options.topPlates||[])].reduce((sum,plate)=>sum+plate.width*plate.height*4,0)},
    draw(shape,integrity,state){
      if(shape===null||integrity<.001)return;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER,meshes[shape].buffer);
      gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,3,gl.FLOAT,false,24,0);
      gl.enableVertexAttribArray(normal);gl.vertexAttribPointer(normal,3,gl.FLOAT,false,24,12);
      gl.uniform1f(uniforms.uTime,state.time);gl.uniform1f(uniforms.uAspect,state.aspect);gl.uniform1f(uniforms.uScale,state.scale);
      gl.uniform2f(uniforms.uPointer,state.pointer.x,state.pointer.y);
      gl.uniform1f(uniforms.uMaterial,state.material);gl.uniform1f(uniforms.uIntegrity,integrity);gl.uniform1f(uniforms.uShape,shape);
      if(options.water){
        gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,photoTextures[shape]);
        gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,sideTextures[shape]);
        gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,topTextures[shape]);
        gl.activeTexture(gl.TEXTURE0);gl.uniform3f(uniforms.uWaterSize,...options.sizes[shape]);gl.uniform2f(uniforms.uWaterDepth,...meshes[shape].depthRange);gl.uniform1f(uniforms.uWaterExposure,options.exposures[shape]);
      }
      gl.uniform4f(uniforms.uTuneW,...TUNE.w);gl.uniform4f(uniforms.uTuneT,TUNE.t[0],TUNE.t[1],0,0);gl.uniform1i(uniforms.uSidePhoto,options.water?3:0);gl.uniform1i(uniforms.uTopPhoto,options.water?4:0);
      gl.uniform1i(uniforms.uPhoto,options.water?2:0);
      gl.uniform1i(uniforms.uBackground,0);gl.uniform2f(uniforms.uResolution,...state.resolution);gl.uniform2f(uniforms.uImageSize,...state.imageSize);
      gl.uniform1i(uniforms.uFeatherPhoto,featherTexture?5:0);
      gl.uniform1f(uniforms.uHasFeatherPhoto,featherTexture?1:0);
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clear(gl.DEPTH_BUFFER_BIT);
      const mesh=meshes[shape];
      const render=()=>{if(mesh.indexBuffer){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.indexBuffer);gl.drawElements(gl.TRIANGLES,mesh.count,mesh.indexType,0);}else gl.drawArrays(gl.TRIANGLES,0,mesh.count);};
      gl.disableVertexAttribArray(featherUv);gl.vertexAttrib2f(featherUv,0,-1);
      gl.uniform1f(uniforms.uReflection,0);render();
      if(mesh.details){
        gl.bindBuffer(gl.ARRAY_BUFFER,mesh.details.buffer);
        gl.vertexAttribPointer(position,3,gl.FLOAT,false,32,0);
        gl.vertexAttribPointer(normal,3,gl.FLOAT,false,32,12);
        gl.enableVertexAttribArray(featherUv);gl.vertexAttribPointer(featherUv,2,gl.FLOAT,false,32,24);
        gl.drawArrays(gl.TRIANGLES,0,mesh.details.count);
        gl.disableVertexAttribArray(featherUv);
        gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);
        gl.vertexAttribPointer(position,3,gl.FLOAT,false,24,0);
        gl.vertexAttribPointer(normal,3,gl.FLOAT,false,24,12);
      }
      if(!options.water&&!options.feathers&&!(shape===0&&options.threads)){gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1f(uniforms.uReflection,1);render();}
      gl.disable(gl.DEPTH_TEST);
      gl.disableVertexAttribArray(position);gl.disableVertexAttribArray(normal);
    }
  };
};

if(/[?&]tune=1/.test(location.search)){addEventListener('DOMContentLoaded',()=>{
  const box=document.createElement('div');box.style.cssText='position:fixed;left:8px;top:8px;z-index:99999;width:230px;padding:10px;border-radius:10px;background:#000c;color:#fff;font:12px system-ui;-webkit-user-select:auto;user-select:auto';
  const defs=[['water mirror',['w',0],0,1.5,.01],['water waves',['w',1],0,6,.05],['water depth tint',['w',2],0,4,.05],['water photo mix',['w',3],0,1,.01],['threads crossing',['t',0],0,.6,.01],['threads fineness',['t',1],.2,1.4,.01]];
  const out=document.createElement('div');out.style.cssText='margin-top:6px;opacity:.8;word-break:break-all';
  const show=()=>{out.textContent='w:['+TUNE.w.map(v=>+v.toFixed(2))+'] t:['+TUNE.t.map(v=>+v.toFixed(2))+']'};
  for(const [name,[k,i],lo,hi,st] of defs){const l=document.createElement('label');l.style.cssText='display:block;margin:4px 0';l.textContent=name+' ';const r=document.createElement('input');r.type='range';r.min=lo;r.max=hi;r.step=st;r.value=TUNE[k][i];r.style.cssText='width:100%';r.oninput=()=>{TUNE[k][i]=+r.value;show()};l.append(r);box.append(l)}
  box.append(out);show();document.body.append(box)});}
