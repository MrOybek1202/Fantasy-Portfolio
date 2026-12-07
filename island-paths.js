import * as T from 'three';

export function islandPaths(land){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#000';ctx.fillRect(0,0,1024,1024);
  ctx.strokeStyle='#fff';ctx.fillStyle='#fff';ctx.lineCap=ctx.lineJoin='round';
  const bridge=-2.4+1.65*Math.sin(-.42)-.104;
  const routes=[
    {width:1.65,points:[[10,-2.22],[10,-3.38],[9,-5.6],[6,-6.8],[3.2,-5.6],[bridge+4.39,-2]]},
    {width:1.55,points:[[bridge-4.39,-2],[-10,-3],[-12,-.4],[-14.4,3.4],[-14.6,6.5]]},
    {width:1.2,points:[[-10,-3],[-11.8,-5.8],[-13,-8.2]]},
    {width:1.5,points:[[6,-6.8],[6.6,-10],[9.6,-12.5]]},
    {width:1.2,points:[[8.6,-5.7],[12.25,-5.8],[15.65,-5]]},
    {width:1.1,points:[[6,-6.8],[5.12,-8.52]]}
  ];
  for(const route of routes){
    const curve=new T.CatmullRomCurve3(route.points.map(([x,y])=>new T.Vector3(x,0,-y)));
    ctx.lineWidth=route.width/64*1024;ctx.beginPath();
    curve.getPoints(180).forEach((p,i)=>ctx[i?'lineTo':'moveTo']((p.x+32)/64*1024,(p.z+32)/64*1024));
    ctx.stroke();
  }
  for(const x of [bridge-4.39,bridge+4.39]){
    ctx.beginPath();ctx.ellipse((x+32)/64*1024,34/64*1024,1.25/64*1024,1.5/64*1024,0,0,Math.PI*2);ctx.fill();
  }
  // Widen smoothly into the full stair frontage.
  ctx.beginPath();
  for(const [i,[x,z]] of [[0,[9.2,3.45]],[1,[8.1,2.22]],[2,[11.9,2.22]],[3,[10.8,3.45]]]){
    ctx[i?'lineTo':'moveTo']((x+32)/64*1024,(z+32)/64*1024);
  }
  ctx.closePath();ctx.fill();
  const mask=new T.CanvasTexture(canvas);
  mask.flipY=false;
  land.traverse(node=>{
    if(/^new_gravel_walk/.test(node.name)){node.visible=false;node.userData.ignoreFloor=true;}
    if(node.name==='new_spring_arch_bridge'&&node.isMesh){
      // The bridge is a solid walkable surface, but its exposed end faces should
      // sit below the approach terrain at both river banks.
      const position=node.geometry.attributes.position;
      if(position){
        node.geometry=node.geometry.clone();
        const p=node.geometry.attributes.position;
        const bounds=new T.Box3().setFromBufferAttribute(p,new T.Vector3());
        for(let i=0;i<p.count;i++){
          const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
          if(Math.abs(x-bounds.min.x)<.035||Math.abs(x-bounds.max.x)<.035)p.setY(i,y-.48);
        }
        p.needsUpdate=true;node.geometry.computeVertexNormals();node.geometry.computeBoundingSphere();
      }
    }
    if(!node.isMesh)return;
    let parent=node,onTerrain=false;
    while(parent){if(parent.name==='new_river_island_bedrock')onTerrain=true;parent=parent.parent;}
    if(!onTerrain)return;
    const edit=source=>{
      const material=source.clone();
      material.onBeforeCompile=shader=>{
        shader.uniforms.pathMask={value:mask};
        shader.vertexShader='varying vec3 pathWorld;varying vec3 pathNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
          pathWorld=(modelMatrix*vec4(position,1.)).xyz;
          pathNormal=normalize(mat3(modelMatrix)*normal);`);
        shader.fragmentShader='uniform sampler2D pathMask;varying vec3 pathWorld;varying vec3 pathNormal;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          float path=texture2D(pathMask,(pathWorld.xz+32.)/64.).r*smoothstep(.5,.85,pathNormal.y);
          float grain=fract(sin(dot(floor(pathWorld.xz*75.),vec2(12.9,78.2)))*43758.5);
          vec3 gravel=vec3(.40,.30,.18)*(.88+.24*grain);
          diffuseColor.rgb=mix(diffuseColor.rgb,gravel,path);`);
      };
      return material;
    };
    node.material=Array.isArray(node.material)?node.material.map(edit):edit(node.material);
  });
}
