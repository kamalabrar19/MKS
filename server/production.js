import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash,timingSafeEqual} from 'node:crypto';
import {createSummaryMiddleware} from './middleware.js';

const digest=value=>createHash('sha256').update(value).digest();
export function productionHandler(env,fetchImpl){
 const {APP_ORIGIN,INTERNAL_USERNAME,INTERNAL_PASSWORD,GEMINI_API_KEY}=env;
 if(!APP_ORIGIN||!INTERNAL_USERNAME||!INTERNAL_PASSWORD||!GEMINI_API_KEY)throw Error('Set APP_ORIGIN, INTERNAL_USERNAME, INTERNAL_PASSWORD, and GEMINI_API_KEY on the hosting server.');
 const origin=new URL(APP_ORIGIN);
 const localTunnel=origin.protocol==='http:'&&['127.0.0.1','localhost'].includes(origin.hostname);
 if((origin.protocol!=='https:'&&!localTunnel)||origin.pathname!=='/'||origin.search||origin.hash||origin.username||origin.password)throw Error('APP_ORIGIN must be the HTTPS origin of the application, without a path.');
 if(INTERNAL_USERNAME.includes(':')||INTERNAL_PASSWORD.length<16)throw Error('Use a username without a colon and an application password of at least 16 characters.');
 const expected=digest(`${INTERNAL_USERNAME}:${INTERNAL_PASSWORD}`);
 const root=fileURLToPath(new URL('../dist/',import.meta.url));
 const allowed=req=>req.headers.host===origin.host&&(!req.headers.origin||req.headers.origin===origin.origin)&&req.headers['sec-fetch-site']!=='cross-site';
 const summary=createSummaryMiddleware({apiKey:GEMINI_API_KEY,fetchImpl,requestAllowed:allowed});
 return async (req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','SAMEORIGIN');res.setHeader('Referrer-Policy','same-origin');res.setHeader('X-Robots-Tag','noindex, nofollow');
  if(!allowed(req)){res.statusCode=403;return res.end('Forbidden');}
  const token=req.headers.authorization||'';
  const decoded=token.startsWith('Basic ')?Buffer.from(token.slice(6),'base64').toString('utf8'):'';
  if(!token.startsWith('Basic ')||!timingSafeEqual(digest(decoded),expected)){
   res.statusCode=401;res.setHeader('WWW-Authenticate','Basic realm="MKS Internal", charset="UTF-8"');return res.end('Login required.');
  }
  if(req.url?.split('?')[0]==='/api/summary')return summary(req,res,()=>{res.statusCode=404;res.end();});
  if(!['GET','HEAD'].includes(req.method)){res.statusCode=405;return res.end('Method not allowed');}
  try{
   const pathname=decodeURIComponent(new URL(req.url,origin).pathname);
   if(pathname.split('/').some(part=>part.startsWith('.'))){res.statusCode=404;return res.end('Not found');}
   let file=resolve(root,'.'+pathname);
   if(file!==resolve(root)&&!file.startsWith(root.endsWith(sep)?root:root+sep)){res.statusCode=404;return res.end('Not found');}
   let info=await stat(file).catch(()=>null);
   if(info?.isDirectory()){file=resolve(file,'index.html');info=await stat(file).catch(()=>null);}
   if(!info?.isFile()){res.statusCode=404;return res.end('Not found');}
    const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2','.ttf':'font/ttf'};
   res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');
   if(req.method==='HEAD')return res.end();
   const stream=createReadStream(file);stream.on('error',()=>res.destroy());stream.pipe(res);
  }catch{res.statusCode=500;res.end('Unable to serve application.');}
 };
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const handler=productionHandler(process.env);
 const port=Number(process.env.PORT||3000);
 const server=createServer(handler);server.requestTimeout=200000;
 server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log(`MKS internal server listening on port ${port}`));
}
