export function artDirection(T) {
  const clock={value:0}, moving=[];
  const stone=new T.MeshStandardMaterial({color:0x655f68,roughness:.89});
  const rib=new T.MeshStandardMaterial({color:0x99909a,roughness:.78});
  const brass=new T.MeshStandardMaterial({color:0xa88448,metalness:.43,roughness:.48});
  function finish(material,kind) {
    const m=material.clone();
    m.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 surfacePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsurfacePoint=(modelMatrix*vec4(position,1.)).xyz;');
      shader.fragmentShader='varying vec3 surfacePoint;\nfloat grain(vec3 p){vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);vec4 n=dot(i,vec3(1.,57.,113.))+vec4(0.,57.,113.,170.);vec4 a=mix(fract(sin(n)*43758.54),fract(sin(n+1.)*43758.54),f.x);return mix(mix(a.x,a.y,f.y),mix(a.z,a.w,f.y),f.z);}\n'+shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n'+(kind==='ground'?
        'float meadowTone=grain(surfacePoint*.48);diffuseColor.rgb*=mix(vec3(.63,.76,.76),vec3(1.18,1.11,.91),meadowTone)*(.88+.2*grain(surfacePoint*6.));':
        kind==='wood'?'diffuseColor.rgb*=.76+.32*grain(surfacePoint*vec3(6.,1.,15.));':
        'diffuseColor.rgb*=.77+.21*grain(surfacePoint*2.5)+.15*grain(surfacePoint*24.);'));
    };
    m.customProgramCacheKey=()=>kind;
    return m;
  }
  function surfaces(root){
    const cache=new Map();
    root.traverse(o=>{if(!o.isMesh)return;
      const edit=m=>{
        if(cache.has(m))return cache.get(m);
        const n=m.name,kind=/Foliage|Earth_Path|Moss_and_Slate/.test(n)?'ground':/Walnut|Wood|Bark/.test(n)?'wood':/Limestone|Sandstone|Slate|Floor_|Castle_Edge|Red_Tile/.test(n)?'stone':null;
        const result=kind?finish(m,kind):m;cache.set(m,result);return result;
      };
      o.material=Array.isArray(o.material)?o.material.map(edit):edit(o.material);
    });
  }
  function mesh(parent,geo,mat){const o=new T.Mesh(geo,mat);parent.add(o);return o;}
  function curve(parent,points,r,mat){
    return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),32,r,6,false),mat);
  }
  function hall(root){
    surfaces(root);
    // Four masonry vault bays share the same rise and spring line as the wall piers.
    const vaultMat=finish(stone,'stone');vaultMat.side=T.DoubleSide;
    function arch(x){return 7.12+3.1*Math.sqrt(Math.max(0,1-(x/12)**2))+.5*(1-Math.abs(x)/12);}
    const end=new T.Shape();end.moveTo(-12,6.98);end.lineTo(12,6.98);
    for(let i=32;i>=0;i--){const x=(i-16)*.75;end.lineTo(x,arch(x));}
    end.closePath();
    const gable=new T.ShapeGeometry(end);
    for(const z of [-9.98,9.98])mesh(root,gable,vaultMat).position.z=z;
    // Leaded rose with a brass tracery ring above the portal.
    const rosette=new T.Group();rosette.position.set(0,8.72,-9.92);root.add(rosette);
    const panes=[0x52667f,0x8b7186,0x688885].map(color=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.24}));
    mesh(rosette,new T.CircleGeometry(1.12,36),stone);
    for(let i=0;i<12;i++){
      const pane=mesh(rosette,new T.CircleGeometry(.98,5,i*Math.PI/6+.024,Math.PI/6-.048),panes[i%3]);pane.position.z=.04;
    }
    for(const radius of [.24,.99,1.12])mesh(rosette,new T.TorusGeometry(radius,.034,6,48),brass).position.z=.065;
    for(let bay=0;bay<4;bay++){
      const z=-10+bay*5,vertices=[],indices=[];
      for(let j=0;j<=8;j++)for(let i=0;i<=32;i++){
        const x=(i-16)*.75,t=j/8;vertices.push(x,arch(x)+.38*Math.sin(t*Math.PI)*(1-Math.abs(x)/12),z+t*5);
        if(i&&j){const k=j*33+i;indices.push(k-34,k-1,k,k-34,k,k-33);}
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();mesh(root,geo,vaultMat);
      for(const diagonal of [-1,0,1]){
        const pts=[];for(let i=0;i<=32;i++){const x=(i-16)*.75;pts.push(new T.Vector3(x,arch(x)-.07,z+(diagonal===0?0:2.5+diagonal*x*2.5/12)));}
        curve(root,pts,diagonal===0?.13:.075,rib);
      }
      const boss=mesh(root,new T.IcosahedronGeometry(.22,1),brass);boss.position.set(0,arch(0)-.1,z+2.5);
    }
    for(const [x,color] of [[-7,0xddc39a],[7,0x9dbbf2],[0,0xf1ce95]]){
      const light=new T.PointLight(color,1.35,13,1.4);light.position.set(x,4,x===0?1:-6);root.add(light);
    }
    // Folded overmantles give each costume a distinct fabric silhouette.
    for(const [i,x] of [5,7,9].entries()){
      const color=[0x24395d,0x623043,0x344f48][i],verts=[],idx=[],edge=[];
      for(let j=0;j<=10;j++)for(let k=0;k<=28;k++){
        const t=j/10,a=.74+k/28*(Math.PI*2-1.48),r=.26+t*(.21+.024*Math.cos(10*a));
        const h=1.79-t*(.95+i*.075)+.045*t*Math.sin(6*a);
        const v=new T.Vector3(x+r*Math.sin(a),h,-8.8+r*Math.cos(a));verts.push(v.x,v.y,v.z);if(j===10)edge.push(v);
        if(k&&j){const n=j*29+k;idx.push(n-30,n-1,n,n-30,n,n-29);}
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();
      mesh(root,g,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.94}));curve(root,edge,.012,brass);
    }
    const gem=root.getObjectByName('Skills_Crystal');if(gem)moving.push({gem,y:gem.position.y});
    const portal=root.getObjectByName('Projects_Portal_Surface');
    if(portal?.isMesh){portal.material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:clock},vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform float time;void main(){vec2 q=vec2(p.x/1.55,p.y-3.75);float r=length(q),a=atan(q.y,q.x);float wave=.5+.5*cos(r*14.-time*1.5+sin(a*3.+r*4.-time*.3));vec3 c=mix(vec3(.012,.055,.11),vec3(.05,.53,.59),pow(wave,4.)*.65)+vec3(.09,.34,.33)*smoothstep(1.,1.42,r);gl_FragColor=vec4(c,1.);}' });}
  }
  function island(root){
    surfaces(root);root.updateWorldMatrix(true,true);
    const pebbles=[],a=new T.Vector3(),b=new T.Vector3();
    // Read the authored path edges so the paving follows the actual bends and grades.
    root.traverse(o=>{
      if(!o.isMesh||!/^Earth_Footpath/i.test(o.name))return;
      const pos=o.geometry.attributes.position;
      if(!pos)return;
      for(let j=0;j+1<pos.count;j+=4){
        a.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld);
        b.fromBufferAttribute(pos,j+1).applyMatrix4(o.matrixWorld);
        const k=Math.sin(j*31.7)*.34+.5;
        pebbles.push(a.clone().lerp(b,k));
      }
    });
    const geo=new T.IcosahedronGeometry(1,0),mat=new T.MeshStandardMaterial({color:0xc0a78b,roughness:.94});
    const pavement=new T.InstancedMesh(geo,mat,pebbles.length),pose=new T.Object3D();
    pebbles.forEach((v,i)=>{pose.position.copy(v);pose.position.y+=.012;pose.scale.set(.11+.06*(i%3),.035,.09+.03*(i%4));pose.rotation.y=i*2.4;pose.updateMatrix();pavement.setMatrixAt(i,pose.matrix);});
    root.add(pavement);
  }
  function water(material){
    material.onBeforeCompile=s=>{s.uniforms.flowTime=clock;s.vertexShader='varying vec2 flow;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nflow=position.xy;');s.fragmentShader='varying vec2 flow;uniform float flowTime;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat ripple=sin(flow.y*11.+sin(flow.x*2.+flowTime)*1.6-flowTime*1.5);diffuseColor.rgb*=.85+.15*ripple;diffuseColor.rgb+=vec3(.035,.12,.13)*smoothstep(.91,1.,ripple);');};
  }
  return {hall,island,water,tick(t){clock.value=t;for(const {gem,y} of moving){gem.rotation.y=t*.32;gem.position.y=y+.07*Math.sin(t*1.6);}}};
}
