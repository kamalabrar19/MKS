import test from 'node:test';
import assert from 'node:assert/strict';
import {productionHandler} from '../server/production.js';
const env={APP_ORIGIN:'https://internal.example.com',INTERNAL_USERNAME:'mks',INTERNAL_PASSWORD:'test-password-123456789',GEMINI_API_KEY:'test'};
async function request(handler,url,headers={}){
 const req={url,method:'GET',headers:{host:'internal.example.com',...headers}};
 let body='';const res={statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v},end(v=''){body=v}};
 await handler(req,res);return {...res,body};
}
test('Production refuses to start without authentication and HTTPS configuration',()=>{
 assert.throws(()=>productionHandler({}));
 assert.throws(()=>productionHandler({...env,INTERNAL_PASSWORD:''}));
 assert.throws(()=>productionHandler({...env,APP_ORIGIN:'http://internal.example.com'}));
});
test('HTML, assets and AI endpoint are all protected before login',async()=>{
 const handler=productionHandler(env,()=>assert.fail('Google must not be called'));
 for(const url of ['/','/assets/app.js','/api/summary']){
  const res=await request(handler,url);assert.equal(res.statusCode,401);assert.ok(res.headers['WWW-Authenticate']);
 }
});
test('Production rejects foreign origin and never exposes source or env files',async()=>{
 const handler=productionHandler(env);
 assert.equal((await request(handler,'/',{origin:'https://evil.example'})).statusCode,403);
 const authorization='Basic '+Buffer.from(`${env.INTERNAL_USERNAME}:${env.INTERNAL_PASSWORD}`).toString('base64');
 for(const url of ['/.env.local','/server/summary.js','/prompt_rules.txt'])assert.equal((await request(handler,url,{authorization})).statusCode,404);
});
