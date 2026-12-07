import {sectionNavigation} from './section-navigation.js?v=v18';
import {islandPaths} from './island-paths.js?v=v18';
import {surfaceGrid} from './surface-grid.js?v=v18';
import {wallCollision} from './wall-collision.js?v=v18';
import {iceForest} from './ice-forest.js?v=v18';
import {riverMotion} from './river-motion.js?v=v18';
import {islandNight} from './island-night.js?v=v18';
import {createVeiledKeeper} from './veiled-keeper.js?v=v18';
import {artDirection} from './portfolio-art.js?v=v18';
export function portfolioWorld(T, GLTFLoader, {scene, camera, island, satellites, clouds, prompt, fade, blocked:uiBlocked, playing}) {
  const art=artDirection(T);
  let nightEnabled=false, updateNight, updateRiver, winter, loadWinter;
  let loadedResolve;const loadedPromise=new Promise(r=>{loadedResolve=r;});
  let winterPromise, winterRetryAt=0, satellitesStarted=false;
  const jumpDuration=1.05;
  const loader = new GLTFLoader();
  const wizard = new T.Group();
  const jumpVisual=new T.Group();wizard.add(jumpVisual);
  const terrainMeshes = [];
  const walkable = [];
  const keys = new Set();
  const actions = {};
  const target = new T.Vector3();
  const projected = new T.Vector3();
  const velocity = new T.Vector3();
  const pages=sectionNavigation(()=>{keys.clear();velocity.set(0,0,0);},{capture:rememberStation,restore:restoreStation});
  const blocked=()=>uiBlocked()||pages.active;
  let islandHeight, hallPlayerScale;
  let mixer, hall, hallPromise, active = 'Idle', zone = 'island', turning = 0;
  let busy = false, nearDoor = false, jumpTime = 0, socialOrb, waterCamera=false;
  let selected=null, pitch=.16, dragging=false;
  const roomScale=1.55, cameraMeshes=[], cameraRay=new T.Raycaster(), eye=new T.Vector3(), sight=new T.Vector3();
  let floorHeight,terrainHeight;
  const trees=[];
  const solids={hall:[],island:[]};
  const walls={hall:null,island:null};
  let savedReturn=null;
  try{savedReturn=JSON.parse(sessionStorage.getItem('portfolio-world-return-v1')||'null');}catch{}
  function rememberStation(station){
    savedReturn={station:station?.id,zone,position:wizard.position.toArray(),turning,pitch,night:nightEnabled};
    try{sessionStorage.setItem('portfolio-world-return-v1',JSON.stringify(savedReturn));}catch{}
  }
  async function restoreStation(origin,page){
    await loadedPromise;
    const station=lights.find(s=>s.id===(page||origin?.id||savedReturn?.station));
    if(!station)return;
    if(station.area!==zone)await door(true);
    placeAtStation(station);
  }
  function placeAtStation(station){
    const old=wizard.position.clone(),candidates=[];
    if(savedReturn?.station===station.id&&Array.isArray(savedReturn.position)&&savedReturn.position.every(Number.isFinite))candidates.push(savedReturn.position);
    const toward=station.id==='forest'&&winter?Math.atan2(winter.approach.z-station.z,winter.approach.x-station.x):Math.atan2(-station.z,-station.x);
    for(const distance of [2.3,2.8,1.8,3.4,4.2])for(let i=0;i<16;i++){
      const angle=toward+i*Math.PI/8;
      candidates.push([station.x+Math.cos(angle)*distance,0,station.z+Math.sin(angle)*distance]);
    }
    let placed=false;
    for(const [x,,z] of candidates){
      const y=zone==='hall'?(Math.abs(x)<2.25*roomScale&&z<-7.55*roomScale?Math.min(.96,(-z/roomScale-7.55)*.8):0):floorHeight(x,z);
      if(y===null)continue;
      wizard.position.set(x,y,z);
      if(ground(x,z)===null)continue;
      placed=true;break;
    }
    if(!placed)wizard.position.copy(old);
    turning=Math.atan2(wizard.position.x-station.x,wizard.position.z-station.z);
    pitch=.16;wizard.rotation.y=turning+Math.PI;
    keys.clear();velocity.set(0,0,0);jumpTime=0;jumpVisual.position.y=0;
    nearDoor=false;selected=null;updateCamera(0,true);
  }
  function collectSolids(root,area,pattern){
    root.updateWorldMatrix(true,true);
    root.traverse(o=>{
      if(!pattern.test(o.name))return;
      o.traverse(part=>{if(part.isMesh){part.userData.collisionZone=area;cameraMeshes.push(part);}});
      const box=new T.Box3().setFromObject(o);
      if(/forest_fir|layered-pine|broadleaf-tree/i.test(o.name)){
        const c=box.getCenter(new T.Vector3());box.min.x=c.x-.48;box.max.x=c.x+.48;box.min.z=c.z-.48;box.max.z=c.z+.48;
      }
      if(area==='island' && /rune.boulder/i.test(o.name)){
        const center=box.getCenter(new T.Vector3());
        const radius=Math.min(box.max.x-box.min.x,box.max.z-box.min.z)*.34+.25;
        box.min.x=center.x-radius;box.max.x=center.x+radius;
        box.min.z=center.z-radius;box.max.z=center.z+radius;
      }else box.expandByScalar(area==='hall'?.18:.06);solids[area].push(box);
    });
  }
  const pageStations = [
    ['island','enter','Enter the castle',10,3.68,-1.3],['hall','exit','Back to the island',0,0,8.85],
    ['island','resume','Résumé',-6,.8,12.8], ['island','forest','Ice gate',-17,.6,-1.8],
    ['island','telescope','Telescope',-12,.78,13.8], ['hall','about','About',0,0,2.8],
    ['hall','projects','Projects',0,.6,-7.5], ['hall','experience','Experience',8,0,3],
    ['hall','skills','Skills',-7,0,0], ['hall','contact','Contact',-6,0,5.3],
    ['hall','socials','Socials',6,0,5.3], ...['wizard','hood','traveler'].map((id,i)=>['hall',id,['The wizard','The hooded figure','The traveler'][i],5+i*2,0,-7.7])
  ];
  const caption=document.createElement('span');
  caption.className='station-caption';caption.hidden=true;document.body.append(caption);
  const lights = pageStations.map(([area,id,title,x,y,z])=>{
    const link = document.createElement('a');
    link.className='wisp'; link.href='pages/'+id+'.html?v=v18'; link.target='_self';
    link.title=title; link.setAttribute('aria-label',title); link.hidden=true; document.body.append(link);
    const portal=id==='enter'||id==='exit';
    if(portal){link.href='#';link.removeAttribute('target');}
    link.onclick=e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      if(portal){e.preventDefault();door();}
      else if(pages.open(link.href,lights.find(station=>station.link===link)))e.preventDefault();
    };
    const centers={resume:[5.12,8.52],forest:[-14.6,-7],telescope:[9.6,12.5],experience:[8.55,-3.98],skills:[-8,0],about:[0,2],projects:[0,-9],contact:[-6,4],socials:[6,4],enter:[10,-1.30],exit:[0,9.75]};
    const center=centers[id]||[x,-8.8],scale=area==='hall'?roomScale:1;
    link.dataset.label=title;
    return {area,id,title,x:center[0]*scale,y,z:center[1]*scale,link,ax:0,az:1,inside:false};
  });
  function prepare(root) {
    root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    return root;
  }
  function modelHeightInBindPose(root) {
    root.updateWorldMatrix(true, true);
    const bounds = new T.Box3();
    root.traverse(node => {
      if (!node.isMesh) return;
      node.geometry.computeBoundingBox();
      bounds.union(node.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld));
    });
    return bounds.getSize(new T.Vector3()).y;
  }
  function getHall() {
    if(!hallPromise) hallPromise=Promise.all([
      loader.loadAsync('assets/new_fantasy/new_castle_hall.glb'),
      loader.loadAsync('assets/castle-quality-v1/red-chair.glb')
    ]).then(([g,chairAsset])=>{
      hall=prepare(g.scene);scene.add(hall);hall.visible=false;
      hall.getObjectByName('bookshelf_entry').rotateY(Math.PI);
      const gallery=hall.getObjectByName('Experience_Low_gallery');if(gallery)gallery.position.z+=2.2; // moved away from the mannequins
      const experienceDisplay=hall.getObjectByName('Experience_Low_gallery');
      experienceDisplay.position.z-=8.4*roomScale;
      experienceDisplay.position.x-=.9*roomScale;
      const desk=hall.getObjectByName('writing-desk_archive');
      const chair=prepare(chairAsset.scene);
      chair.name='red-chair_archive';
      chair.position.copy(desk.position);
      desk.rotateY(Math.PI);
      chair.position.z-=1.7;
      chair.rotation.y=0;
      chair.scale.setScalar(1.1);
      hall.add(chair);
      const mannequin=hall.getObjectByName('Appearance_Display_0');
      const mannequinHeight = modelHeightInBindPose(mannequin);
      const standHeight=.24;
      hallPlayerScale = (mannequinHeight - standHeight) / islandHeight;
      const oldStatue=hall.getObjectByName('About_Platform');
      if(oldStatue)oldStatue.removeFromParent();
      hall.add(createVeiledKeeper());
      const windowLight=new T.DirectionalLight(0xffdda8,1.8);
      windowLight.position.set(-8,10,5);
      // Keep the indoor fill light soft; its directional shadow produced a
      // displaced, hard chandelier silhouette on the floor.
      windowLight.castShadow=false;
      Object.assign(windowLight.shadow.camera,{left:-8,right:8,top:9,bottom:-9,far:36});
      windowLight.shadow.camera.updateProjectionMatrix();
      windowLight.shadow.mapSize.set(1024,1024);
      windowLight.shadow.normalBias=.035;
      hall.add(windowLight);
      const stoneMaterials=new Set();
      hall.traverse(node=>{
        const m=node.material;
        if(m?.color && !m.userData.hallTint){m.userData.hallTint=true;m.color.multiplyScalar(.64);}
        if(!m || stoneMaterials.has(m) || !/Ashlar|limestone/i.test(m.name))return;
        stoneMaterials.add(m);
        m.onBeforeCompile=shader=>{
          shader.vertexShader='varying vec3 quarry;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nquarry=(modelMatrix*vec4(position,1.)).xyz;');
          shader.fragmentShader='varying vec3 quarry;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
            float bedding=sin(dot(quarry,vec3(2.4,4.1,.7))+1.8*sin(quarry.z*2.7+quarry.x));
            float mineral=sin(dot(quarry,vec3(9.2,6.4,12.5))+.7*sin(quarry.z*14.));
            diffuseColor.rgb*=.93+.052*bedding+.025*mineral-.075*exp(-abs(bedding)*23.);`);
        };
      });
      collectSolids(hall,'hall',/^(About_(Book|Platform)|Contact_Station|Socials_Station|Skills_Pedestal|Experience_Low|bookshelf|barrel|column|crystal-column|relic-console|writing-desk|red-chair|Appearance_Display|wizard-outfit|traveler-outfit|hooded-outfit)/i);
      const mortar = new T.Mesh(new T.BoxGeometry(36.1,.18,31.4),new T.MeshStandardMaterial({color:0x655f55}));
      mortar.position.y=-.25;
      hall.add(mortar);
      const warm = new T.PointLight(0xffcf91, 1.75, 23);
      warm.position.set(0, 10.6, 0);
      hall.add(warm);
      const skyFill = new T.HemisphereLight(0xe3efff, 0xb89a7f, .48);
      hall.add(skyFill);
      const meshes=[];hall.traverse(node=>{if(node.isMesh){node.userData.collisionZone='hall';node.castShadow=false;cameraMeshes.push(node);meshes.push(node);}});
      walls.hall=wallCollision(T,meshes);
    }).catch(e=>{hallPromise=null;throw e;});
    return hallPromise;
  }
  async function door(force=false) {
    if((!force&&!nearDoor)||busy||!playing()||blocked())return;
    busy=true;fade.style.opacity=1;keys.clear();velocity.set(0,0,0);
    try {
      await getHall();zone=zone==='hall'?'island':'hall';const inside=zone==='hall';
      wizard.scale.setScalar(inside?hallPlayerScale:1);
      hall.visible=inside;island.visible=!inside;
      satellites.forEach(s=>s.g.visible=!inside);clouds.forEach(c=>c.visible=!inside);
      wizard.position.set(inside?0:10,inside?0:3.68,inside?12:0);
      jumpTime=0;jumpVisual.position.y=0;
      turning=inside?0:Math.PI;wizard.rotation.y=turning+Math.PI;nearDoor=false;selected=null;
      updateCamera(0,true);
    } catch(e){console.error(e);prompt.textContent='The hall failed to load. Press E to try again.';}
    finally {fade.style.opacity=0;busy=false;}
  }
  addEventListener('keydown',e=>{keys.add(e.code);if(e.repeat)return;
    if(e.code.startsWith('Arrow')&&playing())e.preventDefault();
    if(e.code==='KeyE'&&selected&&playing()&&!blocked()&&!busy)selected.link.click();
    if(e.code==='Space'&&playing()&&!blocked()&&!busy&&mixer&&!jumpTime){window.PFAudio&&PFAudio.jump();e.preventDefault();jumpTime=jumpDuration;animate('Jump');actions.Jump.timeScale=actions.Jump.getClip().duration/jumpDuration;}
  });
  addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
  const canvas=document.querySelector('#c');
  canvas.tabIndex=-1;
  canvas.style.touchAction='none';
  let pointer=null, previousX=0, previousY=0;
  canvas.addEventListener('pointerdown',e=>{
    if(!playing()||blocked()||pointer!==null||![0,2].includes(e.button))return;
    pointer=e.pointerId;previousX=e.clientX;previousY=e.clientY;dragging=true;canvas.setPointerCapture(pointer);
  });
  function release(e){
    if(pointer===null||(e.pointerId!==undefined&&pointer!==e.pointerId))return;
    const id=pointer;pointer=null;dragging=false;
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,release);
  addEventListener('blur',release);
  canvas.addEventListener('pointermove',e=>{
    if(!dragging||e.pointerId!==pointer)return;
    
    const ks=e.pointerType==='touch'?2.2:1;turning-=(e.clientX-previousX)*.0045*ks;pitch=T.MathUtils.clamp(pitch+(e.clientY-previousY)*.0045*ks,-.12,1.22);
    previousX=e.clientX;previousY=e.clientY;
  });
  prompt.onclick=()=>selected?.link.click();
  function animate(name){if(active===name)return;actions[name].reset().play().crossFadeFrom(actions[active],.18,false);active=name;}
  function ground(x,z) {
    const outlet=updateRiver?.outlet;
    if(zone==='island' && outlet && Math.abs(x-outlet.x)<1.9 && z>outlet.y-.65)return null;
    const current=wizard.position;
    const height=(islandHeight||1.65)*wizard.scale.x;
    const radius=.36*wizard.scale.x;
    if(walls[zone]?.blocked(x,current.y,z,radius,height))return null;
    for(const box of solids[zone]){
      if(x+radius<=box.min.x||x-radius>=box.max.x||z+radius<=box.min.z||z-radius>=box.max.z
        ||current.y>=box.max.y||current.y+height<=box.min.y)continue;
      const wasInside=current.x>=box.min.x&&current.x<=box.max.x&&current.z>=box.min.z&&current.z<=box.max.z;
      if(wasInside){
        const oldDepth=Math.min(current.x-box.min.x,box.max.x-current.x,current.z-box.min.z,box.max.z-current.z);
        const newDepth=Math.min(x-box.min.x,box.max.x-x,z-box.min.z,box.max.z-z);
        // Allow a spawn overlap to recover toward the nearest edge only.
        if(newDepth<oldDepth-.002)continue;
      }
      return null;
    }
    if(zone==='hall')return Math.abs(x)<11.25*roomScale-radius&&z<9.6*roomScale-radius&&z>-9.3*roomScale+radius ? (Math.abs(x)<2.25*roomScale&&z<-7.55*roomScale?Math.min(.96,(-z/roomScale-7.55)*.8):0) : null;
    const y=floorHeight(x,z,current.y,.72);
    if(y===null||y< -1.5)return null;
    for(const [dx,dz] of [[.29,0],[-.29,0],[0,.29],[0,-.29]]){
      const support=floorHeight(x+dx,z+dz,y,.8);
      if(support===null||support< -1.5)return null;
    }
    return y;

  }
  let stepT=0;
  async function load(){
    const [land,person]=await Promise.all([loader.loadAsync('assets/new_river_island/new_river_island.glb?v=layout-2'),loader.loadAsync('assets/new-character-web.glb')]);
    let forestLamp=null,nearestLamp=Infinity;
    land.scene.traverse(node=>{
      if(!node.name.startsWith('new_new_lantern_site'))return;
      const distance=Math.hypot(node.position.x+14.6,node.position.z+7);
      if(distance<nearestLamp){forestLamp=node;nearestLamp=distance;}
    });
    if(forestLamp){forestLamp.position.x=-16.5;forestLamp.position.z=-3.8;}
    land.scene.traverse(node=>{
      if(node.name==='new_new_telescope_site')node.scale.multiplyScalar(.62);
      if(node.name.startsWith('new_new_lantern_site'))node.scale.y*=1.60;
      if(['new_resume_site','new_resume_manuscript'].includes(node.name)){
        node.scale.multiplyScalar(.68);
        node.scale.y*=1.40;
      }
      if(node.name==='new_spring_arch_bridge'){
        node.scale.z=1.7;
        node.position.z=2*(1-1.7);
      }
    });
    islandPaths(land.scene);
    island.add(prepare(land.scene));island.updateMatrixWorld(true);
    land.scene.traverse(o=>{if(!o.isMesh)return;let test=o;while(test){if(test.userData.ignoreFloor)return;test=test.parent;}let n=o;while(n){if(/new_river_island_bedrock|new_gravel_walk|new_spring_arch_bridge|new_castle_of_the_spring/i.test(n.name)){walkable.push(o);o.userData.collisionZone='island';cameraMeshes.push(o);break;}n=n.parent;}});
    land.scene.traverse(node=>{
      if(!node.isMesh)return;
      let parent=node;
      while(parent){
        if(parent.name==='new_river_island_bedrock'){
          terrainMeshes.push(node);
          node.userData.collisionZone='island';cameraMeshes.push(node);
          break;
        }
        parent=parent.parent;
      }
    });
    if(forestLamp){
      forestLamp.position.y=surfaceGrid(T,terrainMeshes)(forestLamp.position.x,forestLamp.position.z)??forestLamp.position.y;
      forestLamp.updateWorldMatrix(true,true);
    }
    const porch=new T.Group();
    const stone=new T.MeshStandardMaterial({color:0x938675,roughness:.9});
    const slate=new T.MeshStandardMaterial({color:0x563a3d,roughness:.82,side:T.DoubleSide});
    const roofGeometry=new T.BufferGeometry();
    roofGeometry.setAttribute('position',new T.Float32BufferAttribute([
      6.1,7.1,-.9,10,8.2,-.9,10,8.2,-3.4,
      6.1,7.1,-.9,10,8.2,-3.4,6.1,7.1,-3.4,
      10,8.2,-.9,13.9,7.1,-.9,13.9,7.1,-3.4,
      10,8.2,-.9,13.9,7.1,-3.4,10,8.2,-3.4
    ],3));
    roofGeometry.computeVertexNormals();
    const gableGeometry=new T.BufferGeometry();
    gableGeometry.setAttribute('position',new T.Float32BufferAttribute([
      6.1,7.02,-.9,13.9,7.02,-.9,10,8.2,-.9,
      13.9,7.02,-3.4,6.1,7.02,-3.4,10,8.2,-3.4
    ],3));
    gableGeometry.computeVertexNormals();
    const gableStone=stone.clone();gableStone.side=T.DoubleSide;
    porch.add(new T.Mesh(gableGeometry,gableStone));
    porch.add(new T.Mesh(roofGeometry,slate));
    const ceiling=new T.Mesh(new T.BoxGeometry(7.6,.20,2.5),stone);
    ceiling.position.set(10,7.02,-2.15);porch.add(ceiling);
    porch.traverse(part=>{if(part.isMesh){part.castShadow=false;part.receiveShadow=true;part.userData.collisionZone='island';cameraMeshes.push(part);}});
    island.add(porch);
    const sampleTerrain=surfaceGrid(T,terrainMeshes);
    const soilSource=terrainMeshes.flatMap(mesh=>Array.isArray(mesh.material)?mesh.material:[mesh.material])
      .find(material=>material.name.includes('Landscape'));
    if(soilSource){
      const positions=[],colors=[],indices=[];
      for(let row=0;row<=20;row++){
        const z=1.65+row/20*2.35;
        for(let column=0;column<=32;column++){
          const x=7.35+column/32*5.3,original=sampleTerrain(x,z)??2.2;
          const across=1-T.MathUtils.smoothstep(Math.abs(x-10),1.9,2.65);
          const along=1-T.MathUtils.smoothstep(z,2.22,4);
          const y=Math.max(original,original+(2.3377-original)*across*along);
          positions.push(x,y+.008,z);colors.push(.25,.31,.12);
          if(row&&column){
            const i=row*33+column;
            indices.push(i-34,i,i-33,i-34,i-1,i);
          }
        }
      }
      const fillGeometry=new T.BufferGeometry();
      fillGeometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      fillGeometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      fillGeometry.setIndex(indices);fillGeometry.computeVertexNormals();
      const fill=new T.Mesh(fillGeometry,soilSource);
      fill.name='Stair_Graded_Ground';fill.receiveShadow=true;
      island.add(fill);walkable.push(fill);terrainMeshes.push(fill);
    }
    floorHeight=surfaceGrid(T,walkable);
    terrainHeight=surfaceGrid(T,terrainMeshes);
    land.scene.traverse(node=>{
      if(!node.name.startsWith('new_new_forest_fir_site'))return;
      const materials=new Map();
      node.traverse(part=>{
        if(!part.isMesh)return;
        const copy=source=>{
          if(!materials.has(source)){
            const material=source.clone();material.transparent=true;
            materials.set(source,material);
          }
          return materials.get(source);
        };
        part.material=Array.isArray(part.material)?part.material.map(copy):copy(part.material);
      });
      trees.push({box:new T.Box3().setFromObject(node),materials:[...materials.values()],opacity:1});
    });
    winter=iceForest(T,land.scene,island,terrainHeight);
    walkable.push(winter.drift);
    floorHeight=surfaceGrid(T,walkable);
    updateNight=islandNight(land.scene,scene);
    updateRiver=riverMotion(land.scene,island);
    collectSolids(land.scene,'island',/^new_(?:new_(?:bench|lantern|forest_fir|telescope)|garden_seat|campfire|rune.boulder|resume)_site/i);
    collectSolids(land.scene,'island',/^new_garden_seat(?:\.\d+)?$/i);
    if(window.PFAudio){
      // Campfire: centre of its model. Waterfall: the river is one long north-south strip, so its centre lies in the
      // middle of the island; the fall itself is the strip's far (+Z) end, where the water drops off the edge.
      const fire=land.scene.getObjectByName('new_campfire_site');
      if(fire){const c=new T.Box3().setFromObject(fire).getCenter(new T.Vector3());PFAudio.source('fire',c.x,c.z,9,1);}
      const falls=land.scene.getObjectByName('new_headwater_and_falls');
      if(falls){const b=new T.Box3().setFromObject(falls),c=b.getCenter(new T.Vector3());PFAudio.source('river',c.x,b.max.z,11,.8);}
      // Snow underfoot: the same boundary as the winter shader in ice-forest.js
      const sm=(lo,hi,x)=>{const t=Math.min(1,Math.max(0,(x-lo)/(hi-lo)));return t*t*(3-2*t);};
      window.PF_SURFACES=[{surface:'snow',test:(x,z)=>{const g=Math.sin(x*3.7+Math.sin(z*2.1))*Math.sin(z*4.3);return (1-sm(-7.5,-3.2,x+g*.45))*(1-sm(4.5,9,z+g*.45))>.5;}}];
    }
    walls.island=wallCollision(T,walkable);
    loadWinter=()=>{
      if(!winterPromise){
        winterPromise=loader.loadAsync('assets/ice-forest/ice-gate.glb').then(asset=>{
          winter.mountGate(asset);
          collectSolids(winter.site,'island',/^new_woodland.portal_site$/i);
        }).catch(error=>{
          winterPromise=null;
          winterRetryAt=performance.now()+15000;
          console.warn('Ice gate could not load',error);
        });
      }
      return winterPromise;
    };
    // Castle walls already participate in triangle collision above. A broad
    // building-sized box here blocked the entire approach and made a false wall.
    const bridgeCenter=-2.4+1.65*Math.sin(-.42)-.104;
    land.scene.traverse(o=>{
      if(!o.isMesh)return;
      let n=o;
      while(n){if(/^new_castle_of_the_spring|^layered-pine|^broadleaf-tree/i.test(n.name)){cameraMeshes.push(o);break;}n=n.parent;}
      if(/Parchment/i.test(o.material?.name)){
        const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
        const ctx=canvas.getContext('2d');ctx.fillStyle='#e4cb9e';ctx.fillRect(0,0,256,256);ctx.strokeStyle='#654728';ctx.lineWidth=3;
        for(let row=0;row<7;row++)for(let col=0;col<9;col++){
          const x=19+col*25,y=30+row*31,k=(row*7+col*3)%5;
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+3,y-16);ctx.lineTo(x+12,y-8);ctx.lineTo(x+5,y-5);if(k%2)ctx.lineTo(x+13,y+1);ctx.stroke();
        }
        const tex=new T.CanvasTexture(canvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;
        o.material=o.material.clone();o.material.map=tex;o.material.needsUpdate=true;
      }
    });
    for(const station of lights){
      if(station.area==='island')station.y=floorHeight(station.x,station.z)??station.y;
      if(station.id==='resume')station.y+=.12;
    }
    const model=prepare(person.scene);model.scale.setScalar(1.32);jumpVisual.add(model);scene.add(wizard);wizard.position.set(8.6,2,5.7);wizard.position.y=ground(8.6,5.7)??2;wizard.rotation.y=Math.PI;
    islandHeight = modelHeightInBindPose(model);
    mixer=new T.AnimationMixer(model);
    person.animations.forEach(original=>{
      const clip=original.clone();
      if(clip.name==='Jump'){
        const root=clip.tracks.find(track=>track.name==='Hips.position');
        if(root){
          const rest=root.values[1];
          for(let i=1;i<root.values.length;i+=3)
            root.values[i]=rest+(root.values[i]-rest)*1.35;
        }
      }
      actions[clip.name]=mixer.clipAction(clip);
      if(clip.name==='Walk'){
        const wading=clip.clone();wading.name='Wade';
        const hips=wading.tracks.find(track=>track.name==='Hips.position');
        if(hips)for(let i=1;i<hips.values.length;i+=3)hips.values[i]=hips.values[1];
        actions.Wade=mixer.clipAction(wading);
      }
    });actions.Idle.play();actions.Jump.setLoop(T.LoopOnce,1);actions.Jump.clampWhenFinished=true;
    clouds.forEach(c=>{c.position.x*=1.8;c.position.z*=1.8;});
    const returning=new URLSearchParams(location.search).get('resume')==='1';
    const returnId=new URLSearchParams(location.search).get('station')||savedReturn?.station;
    const returnStation=returning&&lights.find(s=>s.id===returnId);
    if(returnStation?.area==='hall'||(!returnStation&&location.hash==='#hall')){
      await getHall();
      zone='hall'; wizard.scale.setScalar(hallPlayerScale); hall.visible=true; island.visible=false;
      satellites.forEach(s=>s.g.visible=false); clouds.forEach(c=>c.visible=false);
      wizard.position.set(0,0,12); wizard.rotation.y=Math.PI;
      updateCamera(0,true);
    }
    if(returnStation?.id==='forest')await loadWinter();
    if(returnStation){placeAtStation(returnStation);nightEnabled=!!savedReturn?.night;}
  }
  function loadSatellites(){
    satellitesStarted=true;
    const sites=[[-64,4,-38],[54,-4,40],[68,8,-48],[-52,-6,51]];
    sites.forEach(([x,y,z],index)=>{
      loader.loadAsync('assets/new_fantasy/new_satellite_'+(index+1)+'.glb').then(({scene:shelf})=>{
        shelf.position.set(x,y,z);
        shelf.rotation.y=index*.84;
        shelf.visible=zone==='island';
        scene.add(shelf);
        satellites.push({g:shelf,y,ph:index*1.6});
      }).catch(error=>console.warn('Distant island could not load',error));
    });
  }
  function keepCameraAboveIsland(position){
    // In the river, the terrain surface is intentionally above the character.
    // Clamping to that surface teleports the camera across the bridge each frame.
    if(wizard.position.y<-.3)return;
    const floor=terrainHeight(position.x,position.z);
    const minimum=Math.max(wizard.position.y+.5,.25,floor===null?-Infinity:floor+.65);
    position.y=Math.max(position.y,minimum);
  }
  function keepCameraInsideHall(position){
    position.x=T.MathUtils.clamp(position.x,-17.1,17.1);
    position.z=T.MathUtils.clamp(position.z,-14.6,14.6);
    position.y=T.MathUtils.clamp(position.y,wizard.position.y+1.9*wizard.scale.x+.6,15.4);
  }
  const COARSE=matchMedia('(pointer:coarse)').matches;
  function updateCamera(dt,snap=false){
    const p=wizard.position;
    const scale=wizard.scale.x;
    const distance=(COARSE?5.2:7.4)*scale, horizontal=Math.cos(pitch)*distance;
    target.set(p.x+Math.sin(turning)*horizontal,p.y+1.55*scale+Math.sin(pitch)*distance,p.z+Math.cos(turning)*horizontal);
    eye.set(p.x,p.y+1.55*scale,p.z);
    target.y=Math.max(p.y+.32*scale,target.y);
    
    if(zone==='island'){
      if(waterCamera ? p.y>-.15 : p.y<-.45)waterCamera=!waterCamera;
      if(waterCamera){
        // Keep the view above the nearby bank while the wizard is in the river.
        // Sampling at the wizard (not the orbit target) avoids camera jumps at the bridge.
        const bank=terrainHeight(p.x,p.z);
        target.y=Math.max(target.y,bank===null?p.y+1.8*scale:bank+1.15);
      }else keepCameraAboveIsland(target);
    }else keepCameraInsideHall(target);
    if(snap)camera.position.copy(target);
    else camera.position.lerp(target,1-Math.exp(-dt*(dragging?18:10)));
    if(zone==='island'){
      sight.subVectors(camera.position,eye);cameraRay.far=sight.length()+.35;
      cameraRay.set(eye,sight.normalize());const hit=cameraRay.intersectObjects(cameraMeshes,false).find(contact=>contact.object.userData.collisionZone===zone);
      if(hit)camera.position.copy(eye).addScaledVector(sight,Math.max(.15,hit.distance-.45));
      if(!waterCamera)keepCameraAboveIsland(camera.position);
      sight.subVectors(camera.position,eye);
      const length=sight.length();cameraRay.set(eye,sight.normalize());
      for(const tree of trees){
        const intersection=cameraRay.ray.intersectBox(tree.box,new T.Vector3());
        const obstructed=tree.box.containsPoint(camera.position)||(intersection && intersection.distanceTo(eye)<length);
        const opacity=obstructed?.14:1;
        tree.opacity+=(opacity-tree.opacity)*(snap?1:1-Math.exp(-dt*12));
        for(const material of tree.materials){
          material.opacity=tree.opacity;
          material.depthWrite=tree.opacity>.98;
        }
      }
    }
    if(zone==='hall'){
      sight.subVectors(camera.position,eye);cameraRay.far=sight.length()+.35;
      cameraRay.set(eye,sight.normalize());
      const hit=cameraRay.intersectObjects(cameraMeshes,false).find(contact=>contact.object.userData.collisionZone===zone);
      if(hit)camera.position.copy(eye).addScaledVector(sight,Math.max(.5,hit.distance-.45));
    }
    if(zone==='hall')keepCameraInsideHall(camera.position);
    camera.lookAt(p.x,p.y+(1.12+Math.max(0,-pitch)*5)*scale,p.z);camera.updateMatrixWorld();
  }
  function update(dt,time){
    if(pages.active)return;
    const p=wizard.position;
    if(zone==='island'){
      if(!satellitesStarted)loadSatellites();
      if(!winterPromise&&performance.now()>=winterRetryAt&&Math.hypot(p.x+14.6,p.z+7)<13)loadWinter();
    }
    art.tick(time);
    winter?.tick(time);
    updateNight(nightEnabled && zone==='island',time,camera);
    const free=!blocked()&&!busy;
    const downKey=(a,b)=>Number(keys.has(a)||keys.has(b));
    const dx=downKey('KeyD','ArrowRight')-downKey('KeyA','ArrowLeft');
    const dz=downKey('KeyS','ArrowDown')-downKey('KeyW','ArrowUp');
    const J=window.PF_JOY,jm=J&&J.on?Math.hypot(J.x,J.y):0,analog=jm>.1;
    const running=keys.has('ShiftLeft')||keys.has('ShiftRight')||(analog&&jm>.92);
    const speed=(running?6.8:3.7)*wizard.scale.x;
    let movingBackward=false;
    if(analog){
      if(free){
        const sT=Math.sin(turning),cT=Math.cos(turning),mag=Math.min(1,jm);
        // Stick up is forward. At turning=0 the character faces -Z, so the
        // input vector must use the same forward basis as the keyboard controls.
        let wx=(sT*J.y+cT*J.x)/jm,wz=(cT*J.y-sT*J.x)/jm;
        const want=Math.atan2(wx,wz),diff=Math.atan2(Math.sin(want-wizard.rotation.y),Math.cos(want-wizard.rotation.y));
        wizard.rotation.y+=diff*(1-Math.exp(-dt*16));
        target.set(wx,0,wz).multiplyScalar(speed*mag);
        movingBackward=wx*Math.sin(turning)+wz*Math.cos(turning)>0.55;
      }else target.set(0,0,0);
    }else{
      if(free && dx) turning-=dx*dt*2.25;
      if(free && (dz || dx)) wizard.rotation.y=turning+Math.PI;
      movingBackward=dz>0&&dx===0;
      target.set(0,0,-dz).applyAxisAngle(up,wizard.rotation.y).multiplyScalar(free?speed:0);
    }
    velocity.lerp(target,1-Math.exp(-dt*12));
    const slices=Math.max(1,Math.ceil(velocity.length()*dt/.055));
    const px0=p.x,pz0=p.z;
    for(let step=0;step<slices;step++){
      const sx=p.x,sz=p.z;
      for(const axis of ['x','z']){if(Math.abs(velocity[axis])<.001)continue;const next=p[axis]+velocity[axis]*dt/slices;const y=ground(axis==='x'?next:p.x,axis==='z'?next:p.z);if(y!==null&&Math.abs(y-p.y)<.82){p[axis]=next;p.y=y;}}
      if(p.x===sx&&p.z===sz&&Math.hypot(velocity.x,velocity.z)>.4){
        // both axes blocked (diagonal wall / corner): slide along the obstacle by turning the step
        const vx=velocity.x*dt/slices,vz=velocity.z*dt/slices;
        for(const a of [.35,-.35,.7,-.7,1.1,-1.1,1.45,-1.45]){
          const c=Math.cos(a),sn=Math.sin(a),nx=p.x+(vx*c-vz*sn)*.9,nz=p.z+(vx*sn+vz*c)*.9,y=ground(nx,nz);
          if(y!==null&&Math.abs(y-p.y)<.82){p.x=nx;p.z=nz;p.y=y;break;}
        }
      }
    }

    jumpTime=Math.max(0,jumpTime-dt);
    const wet=zone==='island' && p.y<-.30;
    if(window.PFAudio){
      const sp=Math.hypot(velocity.x,velocity.z);
      if(!jumpTime&&sp>.6){stepT+=dt*sp*.48/wizard.scale.x;if(stepT>=1){stepT=0;PFAudio.step(zone==='hall'?'stone':wet?'water':PFAudio.surfaceAt(p.x,p.z),running);}}else stepT=Math.min(stepT,.7);
      PFAudio.zone(zone);PFAudio.wet(wet);PFAudio.listen(p.x,p.z);
    }
    animate(jumpTime?'Jump':velocity.length()<.1?'Idle':wet?'Wade':running?'Run':'Walk');
    actions.Walk.timeScale=movingBackward?-1.05:1.4;actions.Wade.timeScale=1.15;actions.Run.timeScale=movingBackward?-.95:1.25;
    mixer.update(dt);
    updateRiver(time,dt,p,wet&&!jumpTime,velocity.length()>.15);
    updateCamera(dt);
    if(socialOrb)socialOrb.rotation.y+=dt*.12;
    selected=null;let nearest=3.1;
    for(const s of lights){
      s.link.hidden=true;
      if(!free||s.area!==zone)continue;
      const centerZ = s.id==='about' && p.z<s.z/2 ? 0 : s.z;
      const dx=p.x-s.x,dz=p.z-centerZ,d=Math.hypot(dx,dz);
      if(d>3.1){s.inside=false;continue;}
      if(!s.inside){s.ax=dx/(d||1);s.az=dz/(d||1);s.inside=true;}
      if(d>=nearest)continue;
      projected.set(s.x+s.ax*.76,s.y+1.66,centerZ+s.az*.76).project(camera);
      if(Math.max(Math.abs(projected.x),Math.abs(projected.y),Math.abs(projected.z))>1)continue;
      s.link.style.left=(50+50*projected.x)+'%';s.link.style.top=(50-50*projected.y)+'%';
      selected=s;nearest=d;
    }
    nearDoor=selected?.id==='enter'||selected?.id==='exit';
    caption.hidden=!selected;
    if(selected){
      selected.link.hidden=false;
      caption.textContent=selected.title;caption.style.left=selected.link.style.left;caption.style.top=selected.link.style.top;
    }
    prompt.hidden=!selected;if(selected)prompt.textContent='E · '+selected.title;
  }
  const up=new T.Vector3(0,1,0);
  return {setNight(value){nightEnabled=value;window.PFAudio&&PFAudio.night(value);},get position(){return wizard.position;},get zoneName(){return zone;},get inside(){return zone==='hall';},get sectionActive(){return pages.active;},load:async(...a)=>{try{return await load(...a);}finally{loadedResolve();}},update,restoreSection(){let saved=null;try{saved=JSON.parse(sessionStorage.getItem('pf-section')||'null');}catch{}if(!saved||!saved.url)return false;const st=lights.find(l=>l.id===saved.id);return st?pages.adopt(saved.url,st):false;},visit:async area=>{if(area!==zone)await door(true);}};
}
