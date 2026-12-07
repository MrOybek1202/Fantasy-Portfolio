import * as T from 'three';

export function riverMotion(root,island){
  const water=root.getObjectByName('new_headwater_and_falls');
  const time={value:0};
  const riverBounds=new T.Vector2(Infinity,-Infinity);
  water?.traverse(part=>{
    if(!part.isMesh)return;
    const vertices=part.geometry.attributes.position;
    for(let i=0;i<vertices.count;i++){
      if(vertices.getY(i)>-.38){
        riverBounds.x=Math.min(riverBounds.x,vertices.getZ(i));
        riverBounds.y=Math.max(riverBounds.y,vertices.getZ(i));
      }
    }
  });
  const waterMaterial=new T.MeshStandardMaterial({
    color:0x419fa6,roughness:.32,metalness:.05,side:T.DoubleSide
  });
  waterMaterial.onBeforeCompile=shader=>{
    shader.uniforms.waterTime=time;
    shader.vertexShader='uniform float waterTime;varying vec3 waterPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      waterPoint=(modelMatrix*vec4(position,1.)).xyz;
      float surface=step(-.6,waterPoint.y);
      transformed.y+=surface*.018*sin(waterPoint.z*3.4-waterTime*2.4);`);
    shader.fragmentShader='uniform float waterTime;varying vec3 waterPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float surface=step(-.6,waterPoint.y);
      float flow=mix(-waterPoint.y+18.,waterPoint.z,surface);
      float streak=sin(waterPoint.x*39.+.8*sin(flow*1.9-waterTime*2.));
      float pulse=pow(max(0.,sin(flow*8.-waterTime*6.+sin(waterPoint.x*17.))),9.);
      float foam=pow(max(0.,streak),16.)*pulse;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.94,.93),foam*.55);
      diffuseColor.rgb*=.97+.03*sin(flow*4.-waterTime*3.);`);
  };
  water?.traverse(part=>{
    if(part.isMesh)part.material=Array.isArray(part.material)?
      part.material.map(()=>waterMaterial):waterMaterial;
  });
  // Locate the foot of the falls from the delivered mesh, independent of river length.
  const fallBase=new T.Vector3(),sample=new T.Vector3();
  let count=0;
  water?.traverse(part=>{
    if(!part.isMesh)return;
    const vertices=part.geometry.attributes.position;
    for(let i=0;i<vertices.count;i++){
      sample.fromBufferAttribute(vertices,i);
      part.localToWorld(sample);
      if(sample.y< -6){fallBase.add(sample);count++;}
    }
  });
  if(count)fallBase.multiplyScalar(1/count);
  if(count){
    water.traverse(part=>{if(part.isMesh)part.visible=false;});
    const lipZ=fallBase.z-.72,lipX=fallBase.x;
    const positions=[],uvs=[],indices=[];
    const riverRows=100,fallRows=72,rows=riverRows+fallRows,columns=28;
    const joinZ=lipZ-.35;
    const centerAt=z=>-2.4+1.65*Math.sin(-.21*z)-.052*z;
    for(let row=0;row<=rows;row++){
      const inRiver=row<=riverRows;
      const t=inRiver?0:(row-riverRows)/fallRows;
      const angle=Math.min(1,t/.17)*Math.PI/2;
      const y=inRiver?-.32:-.32-.65*(1-Math.cos(angle))-Math.max(0,t-.17)/.83*8.8;
      const z=inRiver?riverBounds.x+(joinZ-riverBounds.x)*row/riverRows:
        joinZ+.65*Math.sin(angle)+.18*t*t;
      const center=inRiver?centerAt(z):centerAt(joinZ)+(lipX-centerAt(joinZ))*t;
      for(let column=0;column<=columns;column++){
        const u=column/columns;
        positions.push(center+(u-.5)*(2.92-.20*t),y,z);
        uvs.push(u,row/rows);
        if(row&&column){
          const i=row*(columns+1)+column;
          indices.push(i-columns-2,i-columns-1,i,i-columns-2,i,i-1);
        }
      }
    }
    // Close the falling flow with a back, side faces, and a lower cap.
    const frontCount=positions.length/3,frontIndices=[...indices];
    for(let i=0;i<frontCount;i++){
      const row=Math.floor(i/(columns+1));
      const t=Math.max(0,(row-riverRows)/fallRows);
      const angle=Math.min(1,t/.17)*Math.PI/2;
      positions.push(positions[i*3],positions[i*3+1]-.70*Math.cos(angle),
        positions[i*3+2]-.28*Math.sin(angle));
      uvs.push(uvs[i*2],uvs[i*2+1]);
    }
    for(let i=0;i<frontIndices.length;i+=3)
      indices.push(frontIndices[i+2]+frontCount,frontIndices[i+1]+frontCount,frontIndices[i]+frontCount);
    function closeEdge(a,b){
      indices.push(a,a+frontCount,b+frontCount,a,b+frontCount,b);
    }
    for(let row=0;row<rows;row++){
      closeEdge(row*(columns+1),(row+1)*(columns+1));
      closeEdge((row+1)*(columns+1)+columns,row*(columns+1)+columns);
    }
    for(let column=0;column<columns;column++){
      closeEdge(column+1,column);
      closeEdge(rows*(columns+1)+column,rows*(columns+1)+column+1);
    }
    // Cut the projecting riverbed out of the outlet, underneath the falling volume.
    root.traverse(part=>{
      if(!part.isMesh)return;
      let parent=part,isBedrock=false;
      while(parent){if(parent.name==='new_river_island_bedrock')isBedrock=true;parent=parent.parent;}
      if(!isBedrock)return;
      for(const material of Array.isArray(part.material)?part.material:[part.material]){
        const previous=material.onBeforeCompile;
        material.onBeforeCompile=shader=>{
          previous(shader);
          shader.uniforms.outlet={value:new T.Vector2(lipX,lipZ)};
          shader.fragmentShader='uniform vec2 outlet;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
            if(abs(pathWorld.x-outlet.x)<1.62 && pathWorld.z>outlet.y-.65 && pathWorld.y<-.34)discard;`);
        };
      }
    });
    const sheet=new T.BufferGeometry();
    sheet.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    sheet.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    sheet.setIndex(indices);sheet.computeVertexNormals();
    const curtain=new T.Mesh(sheet,waterMaterial);
    curtain.name='Continuous_Waterfall';island.add(curtain);

    const cloud=new T.Group();
    cloud.name='Waterfall_Cloud_Bank';
    cloud.position.set(lipX,-9.1,lipZ+.55);
    const cloudMaterial=new T.MeshStandardMaterial({
      color:0xd7e7f1,roughness:1,flatShading:true
    });
    const puffGeometry=new T.IcosahedronGeometry(1,1);
    for(let i=0;i<19;i++){
      const angle=i*2.39996,radius=i===0?0:Math.sqrt(i/18)*3.5;
      const puff=new T.Mesh(puffGeometry,cloudMaterial);
      puff.position.set(Math.cos(angle)*radius,Math.sin(i*1.7)*.35,Math.sin(angle)*radius*.64);
      puff.scale.set(1.7+.35*Math.cos(i),.65+.2*Math.sin(i*.8),1.2+.2*Math.cos(i*2.));
      cloud.add(puff);
    }
    island.add(cloud);
  }
  function isWater(x,z,margin=0){
    const center=-2.4+1.65*Math.sin(-.21*z)-.052*z;
    return z>riverBounds.x+margin && z<riverBounds.y-margin
      && Math.abs(x-center)<1.40-margin;
  }
  const rippleMaterial=new T.MeshBasicMaterial({
    color:0xbbe8df,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide
  });
  rippleMaterial.onBeforeCompile=shader=>{
    shader.uniforms.riverBounds={value:riverBounds};
    shader.vertexShader='varying vec3 rippleWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nrippleWorld=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='uniform vec2 riverBounds;varying vec3 rippleWorld;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      float center=-2.4+1.65*sin(-.21*rippleWorld.z)-.052*rippleWorld.z;
      if(rippleWorld.z<riverBounds.x || rippleWorld.z>riverBounds.y || abs(rippleWorld.x-center)>1.40)discard;`);
  };
  const rings=Array.from({length:12},()=>{
    const mesh=new T.Mesh(new T.RingGeometry(.12,.17,32),rippleMaterial.clone());
    mesh.material.onBeforeCompile=rippleMaterial.onBeforeCompile;
    mesh.rotation.x=-Math.PI/2;mesh.visible=false;island.add(mesh);
    return {mesh,age:2};
  });
  const sprayPositions=new Float32Array(rings.length*6*3);
  const sprayGeometry=new T.BufferGeometry();
  sprayGeometry.setAttribute('position',new T.BufferAttribute(sprayPositions,3));
  const spray=new T.Points(sprayGeometry,new T.PointsMaterial({
    color:0xc8f2e6,size:.045,transparent:true,opacity:.8,depthWrite:false
  }));
  spray.frustumCulled=false;island.add(spray);
  let next=0,lastStep=-1,wasWet=false;
  const update=(clock,dt,position,wet,moving)=>{
    wet=wet&&isWater(position.x,position.z,.12);
    time.value=clock;
    if(wet && (!wasWet || moving && clock-lastStep>.28)){
      const ring=rings[next++%rings.length];ring.age=0;
      ring.mesh.position.set(position.x,-.255,position.z);
      ring.mesh.visible=true;lastStep=clock;
    }
    wasWet=wet;
    for(const [index,ring] of rings.entries()){
      ring.age+=dt;
      for(let drop=0;drop<6;drop++){
        const offset=(index*6+drop)*3,angle=drop*Math.PI/3;
        const age=ring.age,active=age<.5;
        sprayPositions[offset]=ring.mesh.position.x+Math.cos(angle)*age*.65;
        sprayPositions[offset+1]=active&&isWater(sprayPositions[offset],ring.mesh.position.z+Math.sin(angle)*age*.65)?-.25+1.7*age-3.4*age*age:-100;
        sprayPositions[offset+2]=ring.mesh.position.z+Math.sin(angle)*age*.65;
      }
      ring.mesh.visible=ring.age<1.1;
      if(ring.mesh.visible){
        ring.mesh.scale.setScalar(1+ring.age*6);
        ring.mesh.material.opacity=.6*(1-ring.age/1.1);
      }
    }
    sprayGeometry.attributes.position.needsUpdate=true;
    spray.visible=wasWet||rings.some(ring=>ring.age<.5);
  };
  update.isWater=isWater;
  update.outlet=count?new T.Vector2(fallBase.x,fallBase.z-.72):null;
  return update;
}
