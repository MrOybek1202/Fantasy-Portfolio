export function surfaceGrid(T,meshes,cellSize=2){
  const cells=new Map();
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(const mesh of meshes){
    mesh.updateWorldMatrix(true,false);
    const vertices=mesh.geometry.attributes.position,indices=mesh.geometry.index;
    const count=indices?indices.count:vertices.count;
    for(let i=0;i<count;i+=3){
      a.fromBufferAttribute(vertices,indices?indices.getX(i):i).applyMatrix4(mesh.matrixWorld);
      b.fromBufferAttribute(vertices,indices?indices.getX(i+1):i+1).applyMatrix4(mesh.matrixWorld);
      c.fromBufferAttribute(vertices,indices?indices.getX(i+2):i+2).applyMatrix4(mesh.matrixWorld);
      const abx=b.x-a.x,aby=b.y-a.y,abz=b.z-a.z;
      const acx=c.x-a.x,acy=c.y-a.y,acz=c.z-a.z;
      const nx=aby*acz-abz*acy,ny=abz*acx-abx*acz,nz=abx*acy-aby*acx;
      if(ny/Math.hypot(nx,ny,nz)<.35)continue;
      const denominator=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);
      if(Math.abs(denominator)<1e-8)continue;
      const triangle={ax:a.x,ay:a.y,az:a.z,bx:b.x,by:b.y,bz:b.z,cx:c.x,cy:c.y,cz:c.z,denominator};
      for(let x=Math.floor(Math.min(a.x,b.x,c.x)/cellSize);x<=Math.floor(Math.max(a.x,b.x,c.x)/cellSize);x++){
        for(let z=Math.floor(Math.min(a.z,b.z,c.z)/cellSize);z<=Math.floor(Math.max(a.z,b.z,c.z)/cellSize);z++){
          const key=x+','+z;
          if(!cells.has(key))cells.set(key,[]);
          cells.get(key).push(triangle);
        }
      }
    }
  }
  return (x,z,reference=Infinity,maxStep=Infinity)=>{
    let best=null;
    for(const t of cells.get(Math.floor(x/cellSize)+','+Math.floor(z/cellSize))||[]){
      const u=((t.bz-t.cz)*(x-t.cx)+(t.cx-t.bx)*(z-t.cz))/t.denominator;
      const v=((t.cz-t.az)*(x-t.cx)+(t.ax-t.cx)*(z-t.cz))/t.denominator;
      if(u<-.0001||v<-.0001||u+v>1.0001)continue;
      const y=u*t.ay+v*t.by+(1-u-v)*t.cy;
      if(Math.abs(y-reference)>maxStep)continue;
      if(best===null||y>best)best=y;
    }
    return best;
  };
}
