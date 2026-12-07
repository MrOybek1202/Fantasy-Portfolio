(() => {
  const hitChecks = [];
  let pointerPosition = null;
  let hitFrame = 0;
  function queueHitCheck() {
    if (hitFrame) return;
    hitFrame = requestAnimationFrame(() => {
      hitFrame = 0;
      const hit = pointerPosition &&
        document.elementFromPoint(pointerPosition.x,pointerPosition.y);
      for (const check of hitChecks) check(pointerPosition,hit);
    });
  }
  const touchMode = matchMedia('(pointer:coarse)').matches;
  // Phones and tablets (touch, or a narrow window) get the lighter page; desktop keeps the full effect.
  const compact = matchMedia('(max-width:900px),(pointer:coarse)').matches;
  function trackPointer(event) {
    if (touchMode) return;
    pointerPosition = {x:event.clientX,y:event.clientY};
    queueHitCheck();
  }
  function clearPointer() {
    if (touchMode) return;
    pointerPosition = null;
    queueHitCheck();
  }
  addEventListener('pointermove',trackPointer,{passive:true});
  addEventListener('pointerover',trackPointer,{passive:true});
  addEventListener('pointerdown',trackPointer,{passive:true});
  addEventListener('wheel',trackPointer,{passive:true});
  addEventListener('scroll',queueHitCheck,{passive:true,capture:true});
  addEventListener('pointerout',event=>{if(!event.relatedTarget)clearPointer();},{passive:true});
  addEventListener('pointercancel',clearPointer,{passive:true});
  addEventListener('blur',clearPointer);

  if (touchMode) {
    // Phones have no hover: sweep a virtual pointer across the plate while it is in view,
    // and release it (effect fades out) as soon as the plate scrolls away.
    const drive = () => {
      pointerPosition = null;
      const h = innerHeight;
      for (const el of document.querySelectorAll('.about-relief,.mosaic-reveal')) {
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        const top = Math.max(r.top, 0), bottom = Math.min(r.bottom, h), seen = bottom - top;
        // The shader opens over the whole plate once most of it is on screen and closes when you scroll past.
        if (seen < Math.min(r.height, h) * .45) continue;
        pointerPosition = { x: r.left + r.width * .5, y: (top + bottom) / 2 };
        break;
      }
      queueHitCheck();
    };
    addEventListener('scroll', drive, { passive: true, capture: true });
    addEventListener('load', drive); addEventListener('resize', drive); setTimeout(drive, 700);
  }

  function install(plate) {
    const mosaic = plate.classList.contains('mosaic-reveal');
    if (!mosaic && compact) return; // on phones/tablets the relief stays a plain photo (shader removed on request)
    const surface = mosaic ? plate.closest('.about-work') : plate;
    const image = plate.querySelector('img');
    let canvas = plate.querySelector('canvas');
    if (!canvas) { canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden','true'); plate.append(canvas); }
    const motion = matchMedia('(prefers-reduced-motion: reduce)');

    function initialize() {
      const gl = canvas.getContext('webgl', {alpha:true, premultipliedAlpha:false});
      if (!gl || !image.naturalWidth) return;
      const vertex = `
        attribute vec2 position;
        varying vec2 screenUv;
        void main() {
          screenUv = position * .5 + .5;
          gl_Position = vec4(position, 0., 1.);
        }`;
      const fragment = `
        precision highp float;
        varying vec2 screenUv;
        uniform sampler2D platePhoto;
        uniform vec2 crop, photoSize, pointer;
        uniform float cropOff;
        uniform float aspect, strength, mosaicMode, sweep;

        vec2 grainSeed(vec2 cell) {
          return fract(sin(vec2(dot(cell,vec2(127.1,311.7)),dot(cell,vec2(269.5,183.3))))*43758.55);
        }
        float stoneGrain(vec2 p) {
          vec2 cell=floor(p), f=fract(p);
          f=f*f*(3.-2.*f);
          return mix(mix(grainSeed(cell).x,grainSeed(cell+vec2(1.,0.)).x,f.x),
            mix(grainSeed(cell+vec2(0.,1.)).x,grainSeed(cell+vec2(1.)).x,f.x),f.y);
        }

        float fissures(vec2 uv, float size) {
          vec2 p = uv * size;
          vec2 cell = floor(p), local = fract(p);
          float first = 8., second = 8.;
          for (int y=-1; y<=1; y++) for (int x=-1; x<=1; x++) {
            vec2 offset = vec2(float(x),float(y));
            vec2 v = offset + grainSeed(cell+offset) - local;
            float d = dot(v,v);
            if(d<first){second=first;first=d;}
            else if(d<second)second=d;
          }
          return 1.-smoothstep(.009,.044,second-first);
        }

        vec2 corner(float index) {
          float angle = index * .392699082;
          float radius = mix(.365, .247, mod(index, 2.));
          return vec2(sin(angle), -cos(angle)) * radius;
        }

        void main() {
          vec2 screen = vec2(screenUv.x, 1. - screenUv.y);
          float distanceToPointer = length((screen - pointer) * vec2(aspect, 1.));
          if (mosaicMode > .5) {
            float dp = distanceToPointer * mix(1., .04, sweep * strength);
            vec2 wallUv = vec2(.035 + .51*screen.x, .08 + .84*screen.y);
            vec3 wall = texture2D(platePhoto,wallUv).rgb;
            if (strength < .003 || dp > .29) {
              gl_FragColor=vec4(wall,1.);
              return;
            }
            vec2 uv=vec2(1.-crop.x+screen.x*crop.x,.5+(screen.y-.5)*crop.y);
            vec3 exposed=texture2D(platePhoto,uv).rgb;
            float edgeVariation=.022*sin(uv.x*87.+sin(uv.y*112.))+.012*sin(uv.y*163.+uv.x*109.);
            float peel=strength*(1.-smoothstep(.095,.244,dp+edgeVariation));
            float crack=fissures(vec2(screen.x*aspect,screen.y),19.);
            float broken=crack*smoothstep(.11,.65,grainSeed(floor(screen*vec2(aspect,1.)*18.)).x);
            float crackReveal=strength*(1.-smoothstep(.09,.275,dp));
            vec3 color=mix(wall,exposed,peel);
            color*=1.-broken*crackReveal*.25*(1.-peel*.56);
            gl_FragColor=vec4(color,1.);
            return;
          }
          float dp = distanceToPointer * mix(1., .04, sweep * strength);
          if (strength < .003 || dp > .28) discard;
          vec2 uv = vec2(screen.x * crop.x + cropOff, .5 + (screen.y - .5) * crop.y);
          vec2 p = (uv - vec2(.257, .485)) * vec2(photoSize.x / photoSize.y, 1.);
          float revealEdge=(stoneGrain(p*21.)-.5)*.052;
          float reveal = strength * (1. - smoothstep(.043, .255, dp+revealEdge));

          float edgeDistance = 10.;
          float inside = 1.;
          vec2 nearest = vec2(0.);
          for (int i = 0; i < 16; i++) {
            vec2 a = corner(float(i));
            vec2 b = corner(float(i + 1));
            vec2 edge = b - a;
            vec2 offset = p - a - edge * clamp(dot(p-a,edge)/dot(edge,edge),0.,1.);
            float distanceToEdge = length(offset);
            if (distanceToEdge < edgeDistance) {
              edgeDistance = distanceToEdge;
              nearest = offset;
            }
            if ((a.y > p.y) != (b.y > p.y)) {
              if (p.x < a.x + (b.x-a.x)*(p.y-a.y)/(b.y-a.y)) inside = -inside;
            }
          }
          float mask = 1. - smoothstep(.008,.025,edgeDistance*inside);
          if (mask < .002) discard;

          vec2 texel = 3. / photoSize;
          vec3 base = texture2D(platePhoto, uv).rgb;
          vec3 weights = vec3(.2126,.7152,.0722);
          float dx = dot(texture2D(platePhoto,uv+vec2(texel.x,0.)).rgb -
            texture2D(platePhoto,uv-vec2(texel.x,0.)).rgb, weights);
          float dy = dot(texture2D(platePhoto,uv+vec2(0.,texel.y)).rgb -
            texture2D(platePhoto,uv-vec2(0.,texel.y)).rgb, weights);
          float ringDistance = length(p) - .108;
          vec2 bevel = nearest * (25. * exp(-pow(edgeDistance/.022,2.)));
          bevel += p * (140. * ringDistance * exp(-pow(ringDistance/.016,2.)));
          vec3 normal = normalize(vec3(vec2(-dx,dy)*1.8 + vec2(bevel.x,-bevel.y)*.58,1.));
          vec3 reflected = reflect(normalize(vec3(p*.34,-1.)),normal);
          float softbox = exp(-pow((reflected.x+.36)/.32,2.)-pow((reflected.y-.39)/.64,2.));
          float strip = exp(-pow((reflected.x-.46)/.11,2.)-pow((reflected.y+.16)/.66,2.));
          float fill = smoothstep(-.65,.68,reflected.y);
          vec3 glaze = mix(vec3(.37,.53,.49),vec3(.64,.72,.64),fill);
          glaze *= mix(.81,1.07,dot(base,weights));
          float grain=stoneGrain(p*92.)*.56+stoneGrain(p*34.)*.44;
          float crackle=fissures(p,134.)*smoothstep(.13,.66,stoneGrain(p*41.));
          float chips=smoothstep(.63,.82,grain+.08*exp(-edgeDistance*43.));
          vec3 clay=vec3(.75,.69,.58);
          glaze=mix(glaze,clay,max(chips*.69,crackle*.33));
          vec3 highlight = vec3(.95,.89,.76) * (.11*softbox+.04*strip)*(1.-chips);
          gl_FragColor = vec4(clamp(glaze+highlight,0.,1.), reveal * mask * .89);
        }`;

      function compile(type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        return shader;
      }
      const program = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = compile(type, source);
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      const uniforms = Object.fromEntries(['crop','photoSize','pointer','aspect','strength','mosaicMode','sweep','cropOff']
        .map(name => [name, gl.getUniformLocation(program,name)]));
      const quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, 'position');
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform2f(uniforms.photoSize, image.naturalWidth, image.naturalHeight);
      gl.uniform1f(uniforms.mosaicMode, mosaic ? 1 : 0);
      gl.uniform1f(uniforms.sweep, touchMode ? 1 : 0);

      let frame = 0, opacity = 0, active = false, x = .25, y = .48, targetX = x, targetY = y;
      let cropX = 1, cropY = 1, cropOff = 0;
      let keyboardFocus = false;
      const render = () => {
        frame = 0;
        const ease = motion.matches ? 1 : .19;
        x += (targetX - x) * ease;
        y += (targetY - y) * ease;
        opacity += ((active ? 1 : 0) - opacity) * ease;
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (mosaic || opacity > .003) {
          gl.uniform2f(uniforms.pointer, x, y);
          gl.uniform1f(uniforms.strength, opacity);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        if (Math.abs(x-targetX)+Math.abs(y-targetY)+Math.abs(opacity-(active ? 1 : 0)) > .003) schedule();
      };
      function schedule() {
        if (!frame) frame = requestAnimationFrame(render);
      }
      function resize() {
        const {width,height} = plate.getBoundingClientRect();
        if (!width || !height) return;
        const dpr = Math.min(devicePixelRatio || 1, 1.5);
        canvas.width = Math.round(width*dpr);
        canvas.height = Math.round(height*dpr);
        gl.viewport(0,0,canvas.width,canvas.height);
        const aspect = width / height, imageAspect = image.naturalWidth / image.naturalHeight;
        cropX = Math.min(1,aspect/imageAspect);
        cropY = Math.min(1,imageAspect/aspect);
        gl.uniform2f(uniforms.crop,cropX,cropY);
        cropOff = mosaic ? 0 : Math.min(1 - cropX, Math.max(0, .257 - .5 * cropX));
        gl.uniform1f(uniforms.cropOff, cropOff);
        plate.style.setProperty('--relief-position', (cropX < 1 ? cropOff / (1 - cropX) * 100 : 0) + '%');
        gl.uniform1f(uniforms.aspect,aspect);
        schedule();
        queueHitCheck();
      }
      hitChecks.push((pointer,hit) => {
        if (pointer && hit && surface.contains(hit)) {
          const rect = plate.getBoundingClientRect();
          targetX = (pointer.x-rect.left)/rect.width;
          targetY = (pointer.y-rect.top)/rect.height;
          active = targetX>=0 && targetX<=1 && targetY>=0 && targetY<=1;
        } else {
          active = keyboardFocus;
          if (keyboardFocus) {
            targetX = mosaic ? .82 : (.257-cropOff)/cropX;
            targetY = .5+(.485-.5)/cropY;
          }
        }
        schedule();
      });
      plate.addEventListener('focus', () => {
        keyboardFocus = plate.matches(':focus-visible');
        queueHitCheck();
      });
      plate.addEventListener('blur', () => {keyboardFocus=false;queueHitCheck();});
      new ResizeObserver(resize).observe(plate);
      resize();
      plate.dataset.reliefReady = 'true';
    }

    const observer = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      image.decode().then(initialize).catch(error => console.warn('Relief preview unavailable', error));
    }, {rootMargin:'180px'});
    observer.observe(plate);
  }

  document.querySelectorAll('.about-relief,.mosaic-reveal').forEach(install);
})();
