// Keep navigation in the current tab and make the return link accessible.
(() => {
  const worldPath='/index.html';
  const isWorldLink=link=>new URL(link.href,location.href).pathname.endsWith(worldPath);
  const existing=Array.from(document.querySelectorAll('a[href]')).filter(isWorldLink);
  const page=location.pathname.split('/').pop().replace(/\.html$/,'');
  const returnURL='../index.html?resume=1&station='+encodeURIComponent(page)+'#hall';
  existing.forEach(link=>{link.href=returnURL});
  const fallback=document.createElement('a');
  fallback.href=returnURL;
  fallback.className='world-return-fallback';
  fallback.textContent='← Back';
  fallback.hidden=false;
  existing.filter(l=>/back|return/i.test(l.textContent)).forEach(l=>{l.style.visibility='hidden';l.style.pointerEvents='none'});
  fallback.setAttribute('aria-label','Back to 3D world');
  const style=document.createElement('style');
  style.textContent='.world-return-fallback{position:fixed;top:max(14px,env(safe-area-inset-top));right:max(14px,env(safe-area-inset-right));z-index:2147483000;display:inline-flex;align-items:center;gap:6px;height:44px;padding:0 18px;border:1px solid #f7ecdc99;border-radius:999px;background:#10183af0;backdrop-filter:blur(8px);color:#f7ecdc;font:600 15px/1 system-ui,-apple-system,sans-serif;letter-spacing:.01em;text-decoration:none;box-shadow:0 4px 18px #0006;-webkit-tap-highlight-color:transparent}.world-return-fallback:active{transform:scale(.97)}';
  document.head.append(style);
  document.body.append(fallback);
  function refreshReturnLink(){
    const nativeVisible=existing.some(link=>{
      const rect=link.getBoundingClientRect();
      return getComputedStyle(link).visibility==='visible'&&!link.closest('[inert]')&&
        rect.width>0&&rect.height>0&&rect.bottom>0&&rect.top<innerHeight&&rect.right>0&&rect.left<innerWidth;
    });
    fallback.hidden=false;
  }
  const observer=new IntersectionObserver(refreshReturnLink);
  existing.forEach(link=>observer.observe(link));
  requestAnimationFrame(refreshReturnLink);
  addEventListener('resize',refreshReturnLink);
  // Intro temporarily makes the header inert without changing its bounds, so
  // IntersectionObserver alone cannot notice when the native link is restored.
  addEventListener('skillsintrocomplete',refreshReturnLink);
  addEventListener('skillsintrostart',()=>{fallback.hidden=true});
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href]');
    if(link)link.removeAttribute('target');
    if(link&&isWorldLink(link)&&window.parent!==window){
      event.preventDefault();window.parent.postMessage({type:'portfolio:return',page},location.origin);
    }
    requestAnimationFrame(refreshReturnLink);
  });
})();
