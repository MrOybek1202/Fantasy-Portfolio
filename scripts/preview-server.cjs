const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.glb':'model/gltf-binary','.woff2':'font/woff2','.mp3':'audio/mpeg','.mp4':'video/mp4','.pdf':'application/pdf','.ttf':'font/ttf'};
const port=Number(process.env.PORT)||8774;
const server=http.createServer((req,res)=>{
  let file;
  try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);file=path.resolve(root,'.'+pathname)}catch{res.writeHead(400).end();return}
  if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
  fs.stat(file,(error,stat)=>{
    if(error){res.writeHead(404).end('Not found');return}
    if(stat.isDirectory())file=path.join(file,'index.html');
    fs.stat(file,(error,stat)=>{
      if(error||!stat.isFile()){res.writeHead(404).end('Not found');return}
      res.writeHead(200,{'Content-Type':types[path.extname(file).toLowerCase()]||'application/octet-stream','Content-Length':stat.size,'Cache-Control':'no-cache'});
      fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
    });
  });
}).listen(port,'0.0.0.0',()=>console.log(`Preview: http://127.0.0.1:${port}/`));
module.exports=server;
