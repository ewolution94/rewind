import http from 'http';import fs from 'fs';import path from 'path';import {pathToFileURL} from 'url';
const d=path.resolve(process.argv[2]);const w=(await import(pathToFileURL(d+'/dist/server/index.js'))).default;
const T={js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',woff2:'font/woff2',glb:'model/gltf-binary',json:'application/json'};
http.createServer(async(q,s)=>{const u=new URL(q.url,'http://127.0.0.1');const f=path.join(d,'dist/client',decodeURIComponent(u.pathname));
if(u.pathname!=='/'&&fs.existsSync(f)&&fs.statSync(f).isFile()){s.setHeader('content-type',T[f.split('.').pop()]||'application/octet-stream');return fs.createReadStream(f).pipe(s)}
try{const r=await w.fetch(new Request(u,{headers:q.headers}),{}, {waitUntil(){}});s.writeHead(r.status,Object.fromEntries(r.headers));s.end(Buffer.from(await r.arrayBuffer()))}catch(e){console.error(e);s.writeHead(500);s.end('err')}}).listen(0);
