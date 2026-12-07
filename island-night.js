import * as T from 'three';

function lightPoints(positions, fireflies) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: {time: {value: 0}, flies: {value: Number(fireflies)}},
    vertexShader: `uniform float time, flies;
      varying float brightness;
      void main(){
        float seed=dot(position,vec3(1.7,2.9,3.3));
        vec3 p=position+flies*vec3(.7*sin(time*.65+seed),.3*cos(time*.9+seed),.6*cos(time*.57+seed));
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=mix(2.6,clamp(86./max(1.,-view.z),3.,16.),flies);
        brightness=.65+.35*sin(time*(.8+.3*cos(seed))+seed);
      }`,
    fragmentShader: `uniform float flies; varying float brightness;
      void main(){float d=length(gl_PointCoord-.5)*2.;
        float glow=exp(-5.*d*d)*(1.-smoothstep(.7,1.,d));
        gl_FragColor=vec4(mix(vec3(.72,.82,1.),vec3(1.,.89,.32),flies),brightness*glow);
      }`
  });
  return new T.Points(geometry,material);
}

export function islandNight(land,scene){
  const effects=new T.Group(), insects=[], sky=[], glass=new Map();
  const campfire=land.getObjectByName('new_campfire_site');
  const fireMaterials=new Map();
  campfire?.traverse(node=>{
    if(!node.isMesh)return;
    for(const material of Array.isArray(node.material)?node.material:[node.material]){
      if(material.emissive)fireMaterials.set(material,material.emissiveIntensity);
    }
  });
  const flames=[];
  campfire?.traverse(node=>{
    if(!node.isMesh)return;
    const materials=Array.isArray(node.material)?node.material:[node.material];
    if(materials.some(material=>material.name==='Fire_Ember'))flames.push(node);
  });
  const fireLights=[];
  if(campfire)campfire.traverse(node=>{if(node.isLight)fireLights.push(node);});
  land.traverse(node=>{
    if(!node.name.startsWith('new_new_lantern_site'))return;
    const bulb=node.localToWorld(new T.Vector3(.67,1.67,0));
    const light=new T.PointLight(0xffb44e,1.9,7);
    light.position.copy(bulb);effects.add(light);
    node.traverse(part=>{
      if(part.material?.name?.includes('Honey') && !glass.has(part.material))
        glass.set(part.material,part.material.emissiveIntensity);
    });
    for(let i=0;i<18;i++)insects.push(bulb.x+(Math.random()-.5)*6,bulb.y-.9+Math.random()*1.3,bulb.z+(Math.random()-.5)*6);
  });
  for(let i=0;i<380;i++){
    const y=.05+.94*Math.random(),angle=Math.random()*2*Math.PI,r=Math.sqrt(1-y*y);
    sky.push(82*r*Math.sin(angle),82*y,82*r*Math.cos(angle));
  }
  const flies=lightPoints(insects,true),stars=lightPoints(sky,false);
  effects.add(flies,stars);effects.visible=false;scene.add(effects);
  return (enabled,time,camera)=>{
    if(campfire){
      flames.forEach(mesh=>mesh.visible=enabled);
      for(const [material,day] of fireMaterials)material.emissiveIntensity=enabled?Math.max(day,1.8):0;
      fireLights.forEach(light=>light.visible=enabled);
    }
    if(enabled!==effects.visible){
      effects.visible=enabled;
      for(const [material,day] of glass)material.emissiveIntensity=enabled?3:day;
    }
    if(enabled){
      stars.position.copy(camera.position);
      stars.material.uniforms.time.value=flies.material.uniforms.time.value=time;
    }
  };
}
