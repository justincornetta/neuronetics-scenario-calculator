// Local-only UI fixture. Never deployed; real backend checks are required before release.
import http from 'node:http';
import { createServer } from 'vite';
import { newCase } from '../src/model.js';
const user={id:'11111111-1111-4111-8111-111111111111',email:'owner@example.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const jwt=`${enc({alg:'HS256',typ:'JWT'})}.${enc({sub:user.id,email:user.email,aud:'authenticated',role:'authenticated',exp:Math.floor(Date.now()/1000)+3600,iat:Math.floor(Date.now()/1000),iss:'http://127.0.0.1:4180/auth/v1'})}.fixture`;
let workspace={document:{version:1,cases:[newCase('QA base case')]},revision:1,updated_at:new Date().toISOString(),role:'owner'},shares=[];
const server=http.createServer(async(req,res)=>{
 res.setHeader('Access-Control-Allow-Origin','http://127.0.0.1:4181');res.setHeader('Access-Control-Allow-Headers','authorization,apikey,content-type,x-client-info,x-supabase-api-version');res.setHeader('Access-Control-Allow-Methods','POST,GET,PUT,OPTIONS');res.setHeader('Content-Type','application/json');
 if(req.method==='OPTIONS'){res.end();return;}
 let body='';for await(const chunk of req)body+=chunk;let b=body?JSON.parse(body):{};let data={};
 if(req.url.startsWith('/auth/v1/token')||req.url==='/auth/v1/verify')data={access_token:jwt,refresh_token:'fixture-refresh',expires_in:3600,token_type:'bearer',user};
 else if(req.url.startsWith('/auth/v1/user'))data=user;
 else if(req.url.startsWith('/auth/v1/logout'))data={};
 else if(req.url==='/functions/v1/scenario-api'){
  if(b.action==='load')data=workspace;
  else if(b.action==='save'){workspace={...workspace,document:b.document,revision:workspace.revision+1};data={revision:workspace.revision};}
  else if(b.action==='share'){const item={id:crypto.randomUUID(),token:'a'.repeat(64),snapshot:structuredClone(workspace.document.cases.find(c=>c.id===b.caseId)),createdAt:new Date().toISOString(),revoked:false};shares.push(item);data=item;}
  else if(b.action==='shares')data={shares:shares.map(s=>({...s,name:s.snapshot.name}))};
  else if(b.action==='shared'){const s=shares.find(s=>s.token===b.token&&!s.revoked);if(s)data={snapshot:s.snapshot,createdAt:s.createdAt,modelVersion:1};else{res.statusCode=404;data={error:'This share link is unavailable or has been revoked.'};}}
  else if(b.action==='revoke'){shares=shares.map(s=>s.id===b.id?{...s,revoked:true}:s);data={ok:true};}
  else if(b.action==='invite')data={tokenHash:'local-fixture-invitation',type:'invite'};
  else if(b.action==='members')data={members:[{user_id:user.id,email:user.email,role:'owner',active:true}]};
  else {res.statusCode=400;data={error:'Fixture action not supported'};}
 }else {res.statusCode=404;}
 res.end(JSON.stringify(data));
});
server.listen(4180,'127.0.0.1');
process.env.VITE_ENABLE_CLOUD='true';process.env.VITE_SUPABASE_URL='http://127.0.0.1:4180';process.env.VITE_SUPABASE_PUBLISHABLE_KEY='fixture-publishable-key';
const vite=await createServer({server:{host:'127.0.0.1',port:4181,strictPort:true}});await vite.listen();console.log('Cloud UI fixture: http://127.0.0.1:4181 (not live cloud)');
