import * as T from 'three';

// Carved surfaces share a limestone palette. Grain is sampled in sculpture space.
export function createVeiledKeeper() {
  const statue = new T.Group();
  const stone = new T.MeshStandardMaterial({color:0xb9aa90, roughness:.94, side:T.DoubleSide});
  stone.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 cutPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncutPoint=position;');
    shader.fragmentShader = 'varying vec3 cutPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float grain=fract(sin(dot(floor(cutPoint*180.),vec3(17.1,79.3,29.7)))*32751.17);
      float vein=sin(dot(cutPoint,vec3(5.,9.,-3.))+2.4*sin(cutPoint.y*3.1+cutPoint.z*4.));
      diffuseColor.rgb *= .91+.10*grain+.07*vein-.09*exp(-abs(vein)*16.);`);
  };
  const base = new T.MeshStandardMaterial({color:0x776b58,roughness:.93});
  const hollow = new T.MeshStandardMaterial({color:0x211e1b,roughness:1});
  function add(geometry,material) {
    const mesh=new T.Mesh(geometry,material);
    mesh.castShadow=mesh.receiveShadow=true;
    statue.add(mesh);
    return mesh;
  }
  function skin(fn, rows=56, columns=96) {
    const coords=[], indices=[];
    for(let j=0;j<=rows;j++) for(let i=0;i<=columns;i++) {
      coords.push(...fn(i/columns,j/rows));
      if(i && j){
        const k=j*(columns+1)+i;
        indices.push(k-columns-2,k-columns-1,k,k-columns-2,k,k-1);
      }
    }
    const shape=new T.BufferGeometry();
    shape.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    shape.setIndex(indices);shape.computeVertexNormals();return add(shape,stone);
  }
  const tau=Math.PI*2;
  function turned(profile,material) {
    return add(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),96),material);
  }
  turned([[0,.02],[1.63,.02],[1.63,.15],[1.54,.19],[1.52,.29],[1.37,.34],[1.32,.45],[1.32,.87],[1.42,.93],[1.51,.98],[1.53,1.11],[1.46,1.16],[0,1.16]],base);
  for(let i=0;i<32;i++) {
    const angle=tau*i/32;
    const leaf=add(new T.SphereGeometry(1,10,8),base);
    leaf.scale.set(.065,.19,.055);leaf.position.set(1.33*Math.sin(angle),.67,1.33*Math.cos(angle));leaf.rotation.set(0,angle,.42,'YXZ');
  }
  // Lower robe narrows at the waist and flares at the hem and shoulders.
  skin((u,t)=>{
    const a=tau*u, y=1.16+t*3.81;
    const width=.57+.33*(1-t)**3+.19*Math.exp(-((t-.87)**2)/.021);
    const fold=.078*Math.cos(13*a+1.7*t)+.042*Math.cos(8*a-3.1*t);
    return [(.07*t)+(width+fold)*Math.sin(a),y+.05*(1-t)**5*Math.cos(7*a),(.63*width+fold)*Math.cos(a)];
  });
  // A full-length pleated mantle gathers at one shoulder and opens near the hem.
  skin((u,t)=>{
    const a=(u-.5)*3.6;
    const hem=1.17+.10*u+.12*u*u;
    const y=hem+(4.93-hem)*t;
    const pleatAngle=14*a+1.8*t*t+.4*Math.sin(3*a+t);
    const depth=.048*Math.cos(pleatAngle)+.012*Math.cos(2*pleatAngle);
    const width=.90-.24*Math.sin(Math.PI*t)+.035*t;
    return [.055*t+(width+depth)*Math.sin(a),y,
      (.64*width+.075+depth)*Math.cos(a)+.065];
  });
  for(const side of [-1,1]){
    skin((u,t)=>{
      const a=tau*u, r=.23+.095*(1-t)+.035*Math.cos(8*a+t);
      return [side*(.69+.27*(1-t))+r*Math.sin(a),2.64+2.03*t+.15*(1-t)*Math.cos(a),.08+.23*(1-t)+r*Math.cos(a)];
    });
    const hand=add(new T.SphereGeometry(1,18,22),stone);
    hand.scale.set(.13,.32,.10);hand.position.set(side*.96,2.54,.33);
  }
  // The hood wraps around a recessed, unlit face opening, closing over the crown.
  skin((u,t)=>{
    const gap=.08+.70*Math.exp(-((t-.64)**2)/.039)+.26*(1-t);
    const a=gap+(tau-2*gap)*u;
    const cap=Math.sqrt(Math.max(.00005,1-Math.max(0,(t-.78)/.22)**2));
    const w=(.43+.56*(1-t)**2)*cap;
    const crease=(.035*Math.cos(12*a+t)+.025*Math.cos(7*a-1.5*t))*cap;
    return [.055+(w+crease)*Math.sin(a),3.66+2.43*t-.52*(1-t)**3*Math.cos(a),(.48+.04*(1-t)+crease)*cap*Math.cos(a)+.06];
  });
  const recess=add(new T.SphereGeometry(1,40,32),hollow);
  recess.scale.set(.34,.65,.27);recess.position.set(.055,5.13,.10);
  statue.name='About_Platform_Keeper';return statue;
}
