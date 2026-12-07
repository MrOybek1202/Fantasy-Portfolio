export function sectionNavigation(pauseInput,{capture=()=>{},restore=()=>{}}={}){
  let overlay=null,frame=null,station=null,pushed=false;
  const previousInert=new Map();
  const KEY='pf-section';
  addEventListener('blur',pauseInput);
  document.addEventListener('visibilitychange',pauseInput);
  // Remember which section is open (and the page's own address inside it, e.g. a resume tab), so refreshing the
  // browser reopens only that page instead of starting the whole world again.
  const remember=()=>{
    if(!overlay||!frame)return;
    let url=null;try{url=frame.contentWindow.location.href;}catch{}
    if(!url||url==='about:blank')url=frame.src;
    try{sessionStorage.setItem(KEY,JSON.stringify({id:station?.id,url}));}catch{}
  };
  addEventListener('pagehide',remember);
  function close(fromHistory=false,page){
    if(!overlay)return;
    const origin=station;
    overlay.remove();overlay=null;frame=null;station=null;
    try{sessionStorage.removeItem(KEY);}catch{}
    for(const [node,value] of previousInert)node.inert=value;
    previousInert.clear();pauseInput();restore(origin,page);window.PFAudio&&PFAudio.page(null);
    document.querySelector('#c')?.focus({preventScroll:true});
    if(pushed&&!fromHistory){pushed=false;history.back();}
    else pushed=false;
  }
  addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==frame?.contentWindow)return;
    if(event.data?.type==='portfolio:return')close(false,event.data.page);
  });
  addEventListener('popstate',()=>{if(overlay)close(true);});
  function mount(destination,origin){
    station=origin;
    overlay=document.createElement('div');
    overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');
    overlay.setAttribute('aria-label',origin?.title||'Portfolio section');
    overlay.id='portfolio-section';
    overlay.style.cssText='position:fixed;inset:0;z-index:2000;background:#080b0e';
    frame=document.createElement('iframe');frame.title=origin?.title||'Portfolio section';
    frame.style.cssText='display:block;width:100%;height:100%;border:0';
    frame.src=destination.href;
    for(const node of document.body.children){previousInert.set(node,node.inert);node.inert=true;}
    overlay.append(frame);document.body.append(overlay);window.PFAudio&&PFAudio.page(origin?.id);
    frame.addEventListener('load',()=>frame?.contentWindow?.focus());
  }
  const valid=url=>{
    const destination=new URL(url,location.href);
    return destination.origin===location.origin&&destination.pathname.includes('/pages/')?destination:null;
  };
  return {
    get active(){return !!overlay||document.hidden;},
    open(url,origin){
      const destination=valid(url);
      if(!destination||overlay)return false;
      capture(origin);pauseInput();
      destination.searchParams.set('from','world');
      if(destination.pathname.endsWith('/skills.html'))destination.searchParams.set('intro','1');
      mount(destination,origin);
      history.pushState({portfolioSection:origin?.id},'',location.href);pushed=true;
      return true;
    },
    // After a browser refresh: put the page that was open back on top at once. The world keeps loading underneath
    // and Back returns to it as usual. The world position was saved when the page was opened.
    adopt(url,origin){
      const destination=valid(url);
      if(!destination||overlay)return false;
      pauseInput();
      destination.searchParams.set('from','world');
      destination.searchParams.delete('intro');
      mount(destination,origin);
      pushed=!!history.state?.portfolioSection;
      return true;
    }
  };
}
