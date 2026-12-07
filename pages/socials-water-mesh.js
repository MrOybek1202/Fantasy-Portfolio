/* Closed smooth water volume; the surface has no extruded pixel-edge strips. */
window.buildSocialWaterMesh = function(mask,profile) {
  'use strict';
  const size=mask.width, pixels=mask.data, factor=size/240, unit=100*factor;
  const inside=new Uint8Array(size*size);
  for(let i=0;i<inside.length;i++)inside[i]=pixels[i*4+3]>100?1:0;
  function distance(seedInside){
    const out=new Float32Array(inside.length);
    for(let i=0;i<out.length;i++)out[i]=inside[i]===seedInside?1000:0;
    for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
      const i=y*size+x;if(out[i])out[i]=Math.min(out[i],out[i-1]+1,out[i-size]+1,out[i-size-1]+1.414214,out[i-size+1]+1.414214);
    }
    for(let y=size-2;y>0;y--)for(let x=size-2;x>0;x--){
      const i=y*size+x;if(out[i])out[i]=Math.min(out[i],out[i+1]+1,out[i+size]+1,out[i+size-1]+1.414214,out[i+size+1]+1.414214);
    }
    return out;
  }
  const positive=distance(1),negative=distance(0),signed=new Float32Array(inside.length);
  for(let i=0;i<signed.length;i++)signed[i]=(positive[i]-negative[i])/unit;
  const grid=151,spacing=2.4/(grid-1),field=new Float32Array(grid*grid);
  // A small symmetric blur removes raster stair steps without changing thin stems.
  for(let y=0;y<grid;y++)for(let x=0;x<grid;x++){
    const px=Math.round(x*(size-1)/(grid-1)),py=Math.round(y*(size-1)/(grid-1));let total=0,weight=0;
    for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
      const w=(4-Math.abs(dx))*(4-Math.abs(dy));
      total+=signed[Math.max(0,Math.min(size-1,py+dy))*size+Math.max(0,Math.min(size-1,px+dx))]*w;weight+=w;
    }
    field[y*grid+x]=total/weight;
  }
  const gx=new Float32Array(field.length),gy=new Float32Array(field.length);
  for(let y=1;y<grid-1;y++)for(let x=1;x<grid-1;x++){
    const i=y*grid+x;gx[i]=-(field[i+1]-field[i-1])/(spacing*2);gy[i]=(field[i+grid]-field[i-grid])/(spacing*2);
  }
  const data=[],indices=[],edgeVertices=new Map(),tetrahedra=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
  const offsets=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
  const {half,dome}=profile;
  const layers=32,halfDepth=half+dome+.045,depthStep=halfDepth*2/layers;
  // Rounded extrusion: fixed physical thickness rather than depth from silhouette width.
  function volume(d,z,worldY){
    let bodyHalf=half;
    if(profile.kind==='github'){
      const t=Math.max(-1,Math.min(1,(worldY-.37)/.69));
      const headHalf=.075+.145*Math.sqrt(Math.max(0,1-t*t));
      const blend=Math.max(0,Math.min(1,(worldY+.28)/.20));
      const smooth=blend*blend*(3-2*blend);bodyHalf=half*(1-smooth)+headHalf*smooth;
    }
    const rounding=bodyHalf*.78;
    const thickness=bodyHalf+dome*(1.-Math.exp(-Math.max(0,d)/.18));
    const qx=-d+rounding,qz=Math.abs(z)-thickness+rounding;
    return -(Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-rounding);
  }
  function intersection(a,b){
    const stride=grid*grid*(layers+1),key=Math.min(a[7],b[7])*stride+Math.max(a[7],b[7]);
    if(edgeVertices.has(key))return edgeVertices.get(key);
    const t=a[6]/(a[6]-b[6]),out=[];
    for(let i=0;i<6;i++)out[i]=a[i]+(b[i]-a[i])*t;
    const length=Math.hypot(out[3],out[4],out[5])||1;
    out[3]/=length;out[4]/=length;out[5]/=length;const index=data.length/6;data.push(...out);edgeVertices.set(key,index);return index;
  }
  function fillSlice(slice,z){
    for(let y=1;y<grid-1;y++){
      const worldY=1.2-y*spacing;
      for(let x=1;x<grid-1;x++){
        const i=y*grid+x;
        slice[i]=volume(field[i],z,worldY);
      }
    }
  }
  let lower=new Float64Array(field.length),upper=new Float64Array(field.length);
  fillSlice(lower,-halfDepth);
  for(let layer=0;layer<layers;layer++){
    const z0=-halfDepth+layer*depthStep,z1=z0+depthStep;
    fillSlice(upper,z1);
    for(let y=1;y<grid-2;y++)for(let x=1;x<grid-2;x++){
      const ids=[y*grid+x,y*grid+x+1,(y+1)*grid+x+1,(y+1)*grid+x];
      let minimum=Infinity,maximum=-Infinity;
      for(const i of ids){minimum=Math.min(minimum,lower[i],upper[i]);maximum=Math.max(maximum,lower[i],upper[i]);}
      if(minimum>0||maximum<0)continue;
      const vertices=offsets.map(([dx,dy,dz])=>{
        const i=(y+dy)*grid+x+dx,z=dz?z1:z0;
        const epsilon=.0005,d=field[i],worldY=1.2-(y+dy)*spacing,worldX=(x+dx)*spacing-1.2;
        const derivative=(volume(d+epsilon,z,worldY)-volume(d-epsilon,z,worldY))/(2*epsilon),nz=-(volume(d,z+epsilon,worldY)-volume(d,z-epsilon,worldY))/(2*epsilon);
        const ny=gy[i]*derivative-(volume(d,z,worldY+epsilon)-volume(d,z,worldY-epsilon))/(2*epsilon);
        const nx=gx[i]*derivative;
        return [worldX,worldY,z,nx,ny,nz,(dz?upper:lower)[i],(layer+dz)*grid*grid+i];
      });
      for(const tetra of tetrahedra){
        const a=[],b=[];for(const index of tetra)(vertices[index][6]>=0?a:b).push(vertices[index]);
        if(a.length===0||b.length===0)continue;
        if(a.length===1||b.length===1){
          const single=a.length===1?a[0]:b[0],other=a.length===1?b:a;
          indices.push(intersection(single,other[0]),intersection(single,other[1]),intersection(single,other[2]));
        }else{
          const p00=intersection(a[0],b[0]),p01=intersection(a[0],b[1]),p10=intersection(a[1],b[0]),p11=intersection(a[1],b[1]);
          indices.push(p00,p01,p10,p01,p11,p10);
        }
      }
    }
    [lower,upper]=[upper,lower];
  }
  let minZ=Infinity,maxZ=-Infinity;for(let i=2;i<data.length;i+=6){minZ=Math.min(minZ,data[i]);maxZ=Math.max(maxZ,data[i]);}
  return {depthRange:[minZ,maxZ],vertices:new Float32Array(data),indices:data.length/6>65535?new Uint32Array(indices):new Uint16Array(indices)};
};
