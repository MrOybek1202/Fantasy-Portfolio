// Static triangle contacts for a vertical character cylinder. Floors and small
// risers remain walkable; walls are clipped to the body's actual height band.
function clipHeight(points,height,above){
  const result=[];
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    const insideA=above?a.y>=height:a.y<=height,insideB=above?b.y>=height:b.y<=height;
    if(insideA)result.push(a);
    if(insideA!==insideB){const t=(height-a.y)/(b.y-a.y);result.push({x:a.x+(b.x-a.x)*t,y:height,z:a.z+(b.z-a.z)*t});}
  }
  return result;
}
function segmentDistanceSquared(x,z,a,b){
  const dx=b.x-a.x,dz=b.z-a.z,den=dx*dx+dz*dz;
  const t=den?Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/den)):0;
  return (x-a.x-t*dx)**2+(z-a.z-t*dz)**2;
}
export function wallBlocksCylinder(triangle,x,y,z,radius,height,stepHeight=.5){
  let polygon=clipHeight(triangle,y+stepHeight,true);
  if(polygon.length<2)return false;
  polygon=clipHeight(polygon,y+height-.06,false);
  if(polygon.length<2)return false;
  let positive=false,negative=false,area=0;
  for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length];
    if(segmentDistanceSquared(x,z,a,b)<radius*radius)return true;
    const cross=(b.x-a.x)*(z-a.z)-(b.z-a.z)*(x-a.x);
    positive ||= cross>1e-8;negative ||= cross< -1e-8;
    area+=a.x*b.z-b.x*a.z;
  }
  return Math.abs(area)>1e-8&&!(positive&&negative);
}
export function wallCollision(T,meshes,cellSize=2){
  const cells=new Map(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  let triangleCount=0;
  for(const mesh of meshes){
    mesh.updateWorldMatrix(true,false);
    const vertices=mesh.geometry.attributes.position,indices=mesh.geometry.index;
    if(!vertices)continue;
    const count=indices?indices.count:vertices.count;
    for(let i=0;i<count;i+=3){
      a.fromBufferAttribute(vertices,indices?indices.getX(i):i).applyMatrix4(mesh.matrixWorld);
      b.fromBufferAttribute(vertices,indices?indices.getX(i+1):i+1).applyMatrix4(mesh.matrixWorld);
      c.fromBufferAttribute(vertices,indices?indices.getX(i+2):i+2).applyMatrix4(mesh.matrixWorld);
      const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=c.x-a.x,vy=c.y-a.y,vz=c.z-a.z;
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      const length=Math.hypot(nx,ny,nz);
      // Sloped roofs, bridge decks and undersides must not become invisible
      // side walls; only near-vertical faces block horizontal movement.
      if(length<1e-9||Math.abs(ny)/length>.6)continue;
      const triangle=[{x:a.x,y:a.y,z:a.z},{x:b.x,y:b.y,z:b.z},{x:c.x,y:c.y,z:c.z}];
      triangleCount++;
      for(let ix=Math.floor(Math.min(a.x,b.x,c.x)/cellSize);ix<=Math.floor(Math.max(a.x,b.x,c.x)/cellSize);ix++){
        for(let iz=Math.floor(Math.min(a.z,b.z,c.z)/cellSize);iz<=Math.floor(Math.max(a.z,b.z,c.z)/cellSize);iz++){
          const key=ix+','+iz;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(triangle);
        }
      }
    }
  }
  return {
    triangleCount,
    blocked(x,y,z,radius,height){
      const tested=new Set();
      for(let ix=Math.floor((x-radius)/cellSize);ix<=Math.floor((x+radius)/cellSize);ix++){
        for(let iz=Math.floor((z-radius)/cellSize);iz<=Math.floor((z+radius)/cellSize);iz++){
          for(const triangle of cells.get(ix+','+iz)||[]){
            if(tested.has(triangle))continue;tested.add(triangle);
            if(wallBlocksCylinder(triangle,x,y,z,radius,height))return true;
          }
        }
      }
      return false;
    }
  };
}
