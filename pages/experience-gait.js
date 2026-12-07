/* Whole photographic poses for the staircase and the road. */
const Gait = (() => {
  const ns = 'http://www.w3.org/2000/svg';
  const root = document.querySelector('#hero');
  function node(tag, attrs, parent) {
    const el = document.createElementNS(ns, tag);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
    parent.append(el);
    return el;
  }
  const tread = index => [250+118*index,780-58*index];
  function contact(u,leg) {
    const n=Math.floor(u), phase=u-n;
    if(n%2===leg)return tread(n);
    const from=tread(n-1),to=tread(n+1),q=phase*phase*(3-2*phase);
    return [from[0]+(to[0]-from[0])*q,from[1]+(to[1]-from[1])*q-97*Math.sin(Math.PI*phase)];
  }
  function sprite(parent, file, sheetWidth, sheetHeight, x, y, width, height) {
    const viewport=node('svg',{x:0,y:0,width,height,viewBox:[x,y,width,height].join(' '),overflow:'hidden'},parent);
    node('image',{href:'../assets/experience/'+file,width:sheetWidth,height:sheetHeight},viewport);
    return viewport;
  }
  const climber=node('g',{id:'stair-runner'},root);
  const stairSoles=[[170,700],[324,640],[170,700],[300,640]];
  const stairFrames=stairSoles.map((sole,index)=>{
    const frame=node('g',{visibility:'hidden'},climber);
    const file=index===2?'stair-right-leg-v13.webp':'stair-walk-dedicated-v10.webp';
    sprite(frame,file,2172,724,index*543,0,543,724);
    frame.setAttribute('transform',`translate(${-sole[0]} ${-sole[1]})`);
    return frame;
  });
  function render(u,opacity){
    climber.style.opacity=opacity;
    const n=Math.floor(u),phase=u-n;
    const transferred=phase>=.52;
    const [x,y]=tread(n+(transferred?1:0));
    const pose=(n%2)*2+(transferred?1:0);
    climber.setAttribute('transform',`translate(${x} ${y}) scale(.64)`);
    stairFrames.forEach((frame,i)=>frame.setAttribute('visibility',i===pose?'visible':'hidden'));
  }
  const runner=node('g',{id:'runner'},root);
  const anchors=[280,276,280,392];
  const baselines=[593,593,594,594];
  const frames=anchors.map((anchor,index)=>{
    const frame=node('g',{visibility:'hidden'},runner);
    const cropX=index===3?470:(index%2)*624;
    const cropWidth=index===3?778:index===2?470:624;
    sprite(frame,'run-transition-brake-four-v5.webp',1248,1248,cropX,Math.floor(index/2)*624,cropWidth,624);
    frame.setAttribute('transform',`translate(${-anchor} ${-baselines[index]})`);
    return frame;
  });
  function run(x,y,strides,visible,braking=false){
    runner.style.display=visible?'':'none';
    if(!visible)return;
    const phase=((strides%1)+1)%1;
    const frame=braking?3:[0,1,2,1][Math.floor(phase*4)];
    runner.setAttribute('transform',`translate(${x} ${y}) scale(.66)`);
    frames.forEach((image,index)=>image.setAttribute('visibility',index===frame?'visible':'hidden'));
  }
  return {render,contact,tread,run};
})();
