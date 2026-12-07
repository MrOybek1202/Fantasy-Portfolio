// A winter forest across the western side; the remaining island
// keeps its existing materials, terrain, navigation and lighting.
export function iceForest(T,land,island,sampleGround){
  const site=land.getObjectByName('new_woodland-portal_site');
  if(!site)throw new Error('Woodland portal site is missing');
  // Last bend of the actual islandPaths route, approaching the gate from +Z.
  const approach=new T.Vector3(-14.4,0,-3.4);
  site.rotation.y=Math.atan2(approach.x-site.position.x,approach.z-site.position.z);
  function mountGate({scene:model}){
    model.updateWorldMatrix(true,true);
    const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
    const scale=3.3/size.y;
    const normalized=new T.Group();normalized.name='Ice_Gate_Imported';
    model.scale.multiplyScalar(scale);
    model.position.set(-center.x*scale,-bounds.min.y*scale-.24/site.scale.y,-center.z*scale);
    normalized.add(model);
    model.traverse(node=>{
      if(!node.isMesh)return;
      node.castShadow=true;node.receiveShadow=true;
      for(const material of Array.isArray(node.material)?node.material:[node.material]){
        if(material.normalScale)material.normalScale.set(.7,.7);
        material.roughness=Math.max(.22,material.roughness);
        material.metalness=Math.min(.25,material.metalness);
      }
    });
    site.clear();
    site.add(normalized);
  }
  island.updateWorldMatrix(true);
  const gatePosition=site.getWorldPosition(new T.Vector3());
  // Blend a shallow snowbank into the uneven terrain to bury the black plinth.
  const vertices=[],indices=[],columns=40,rows=28;
  const cosine=Math.cos(site.rotation.y),sine=Math.sin(site.rotation.y);
  for(let row=0;row<=rows;row++)for(let column=0;column<=columns;column++){
    const u=(column/columns-.5)*5.2,v=(row/rows-.5)*3.8;
    const x=gatePosition.x+u*cosine+v*sine,z=gatePosition.z-u*sine+v*cosine;
    const terrain=sampleGround(x,z)??gatePosition.y;
    const radius=Math.hypot(u/2.6,v/1.9),weight=1-T.MathUtils.smoothstep(radius,.68,1);
    const crest=gatePosition.y+.12+.035*Math.cos(u*2.1)*Math.cos(v*2);
    vertices.push(x,terrain+.018+Math.max(0,crest-terrain)*weight,z);
    if(row&&column){const i=row*(columns+1)+column;indices.push(i-columns-2,i,i-columns-1,i-columns-2,i-1,i);}
  }
  const bankGeometry=new T.BufferGeometry();
  bankGeometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  bankGeometry.setIndex(indices);bankGeometry.computeVertexNormals();
  const drift=new T.Mesh(bankGeometry,new T.MeshStandardMaterial({color:0xdfeef8,roughness:.96}));
  drift.name='Ice_Gate_Snowbank';drift.receiveShadow=true;island.add(drift);
  const edited=new Set();
  // Snow follows the actual terrain and upward-facing branches. It has no extra
  // flat ground disc, and the noisy feathered boundary follows the glade.
  land.traverse(node=>{
    if(/^new_flower-clump_site/.test(node.name)&&node.position.x< -7&&node.position.z<5){node.visible=false;node.userData.winterBuried=true;}
    if(!node.isMesh)return;
    for(const material of Array.isArray(node.material)?node.material:[node.material]){
      if(edited.has(material))continue;edited.add(material);
      const previous=material.onBeforeCompile;
      const previousKey=material.customProgramCacheKey();
      material.onBeforeCompile=function(shader,renderer){
        previous.call(this,shader,renderer);
        shader.uniforms.winterCenter={value:new T.Vector2(gatePosition.x,gatePosition.z)};
        shader.uniforms.winterFoliage={value:/Fir needles|Fern fronds/i.test(material.name)?1:0};
        shader.vertexShader='varying vec3 winterPoint; varying vec3 winterNormal;\n'+shader.vertexShader;
        shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nwinterPoint=(modelMatrix*vec4(position,1.)).xyz;winterNormal=normalize(mat3(modelMatrix)*normal);');
        shader.fragmentShader='varying vec3 winterPoint; varying vec3 winterNormal; uniform vec2 winterCenter; uniform float winterFoliage;\n'+shader.fragmentShader;
        // Apply after the existing path shader has painted its gravel color.
        shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
          float snowGrain=sin(winterPoint.x*3.7+sin(winterPoint.z*2.1))*sin(winterPoint.z*4.3);
          float winter=(1.-smoothstep(-7.5,-3.2,winterPoint.x+snowGrain*.45))
            *(1.-smoothstep(4.5,9.,winterPoint.z+snowGrain*.45));
          float snowUp=smoothstep(-.12,.48,normalize(winterNormal).y);
          float snowCap=mix(snowUp,max(snowUp,.78),winterFoliage)*winter;
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.69,.86,1.06),winter*.45);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.91,.97)*(1.+snowGrain*.035),snowCap*.99);
          ${shader.fragmentShader.includes('float path=')?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.85,.93),path*winter*.18);':''}
          #include <roughnessmap_fragment>
          roughnessFactor=mix(roughnessFactor,.94,snowCap);`);
      };
      material.customProgramCacheKey=()=>previousKey+'-winter-forest-v2';
      material.needsUpdate=true;
    }
  });
  const glow=new T.PointLight(0x9ce6ff,2.1,10,1.5);
  glow.position.set(gatePosition.x,gatePosition.y+2.4,gatePosition.z+.8);
  island.add(glow);
  const positions=[],ground=[];
  // Sparse snowfall distributed across the whole western forest.
  for(let i=0;i<900;i++){
    const angle=i*2.399963,radius=Math.sqrt((i+.5)/900);
    const x=-14+Math.cos(angle)*radius*10,z=-6+Math.sin(angle)*radius*12;
    const level=sampleGround(x,z);
    if(level===null||x> -5.5||z>6.5)continue;
    positions.push(x,(i*.618034%1)*5.8,z);ground.push(level);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('floorLevel',new T.Float32BufferAttribute(ground,1));
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{time:{value:0}},
    vertexShader:`uniform float time;attribute float floorLevel;varying float snowAlpha;
      void main(){vec3 p=position;p.y=floorLevel+5.8-mod(position.y+time*.38,5.8);
      p.x+=.17*sin(time*.5+position.z);p.z+=.11*cos(time*.3+position.x);
      vec4 view=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*view;
      gl_PointSize=clamp(32./max(1.,-view.z),1.25,4.1);snowAlpha=.6;}`,
    fragmentShader:`varying float snowAlpha;void main(){float d=length(gl_PointCoord-.5)*2.;
      float a=(1.-smoothstep(.25,1.,d))*snowAlpha;gl_FragColor=vec4(.85,.94,1.,a);}`
  });
  const snow=new T.Points(geometry,material);snow.name='Winter_Glade_Snowfall';snow.frustumCulled=false;island.add(snow);
  // Keep foliage above ground; the snow layer is an atmospheric effect, not a ground decoration.
  land.traverse(node=>{
    if(!/^new_flower-clump_site/.test(node.name))return;
    const position=node.getWorldPosition(new T.Vector3()),ground=sampleGround(position.x,position.z);
    if(ground===null)return;
    const local=node.parent?.worldToLocal(new T.Vector3(position.x,ground,position.z))||new T.Vector3(position.x,ground,position.z);
    if(node.position.y<local.y-.08)node.position.y=local.y+.025;
  });
  return {site,drift,approach,mountGate,tick(time){material.uniforms.time.value=time;}};
}
