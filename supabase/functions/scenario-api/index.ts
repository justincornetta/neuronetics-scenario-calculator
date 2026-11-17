import { createClient } from 'npm:@supabase/supabase-js@2.119.0';
import { parseBackup, validateCase, newCase } from '../../../src/model.js';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {auth:{persistSession:false,autoRefreshToken:false}});
const cors = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Content-Type':'application/json','Referrer-Policy':'no-referrer'};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:cors});
const hash=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).map(b=>b.toString(16).padStart(2,'0')).join('');
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32))).map(b=>b.toString(16).padStart(2,'0')).join('');
function check(result:any){if(result.error)throw new Error(result.error.message);return result.data;}
Deno.serve(async req=>{
  if(req.method==='OPTIONS')return new Response(null,{headers:cors});
  if(req.method!=='POST')return reply({error:'Method not allowed'},405);
  try {
    const text=await req.text(); if(text.length>2000000)return reply({error:'Request is too large'},413);
    const body=JSON.parse(text); const action=body.action;
    // Only two operations are intentionally unauthenticated: a secret shared-link
    // lookup and a single-use owner bootstrap. Neither accepts a caller owner ID.
    if(action==='shared'){
      if(typeof body.token!=='string'||!/^[a-f0-9]{64}$/.test(body.token))return reply({error:'This share link is unavailable.'},404);
      const row=check(await db.from('scenario_shares').select('snapshot,created_at,model_version,owner_id').eq('token_hash',await hash(body.token)).eq('revoked',false).maybeSingle());
      if(!row)return reply({error:'This share link is unavailable or has been revoked.'},404);
      const owner=check(await db.from('app_members').select('active').eq('user_id',row.owner_id).maybeSingle());
      if(!owner?.active)return reply({error:'This share link is unavailable.'},404);
      return reply({snapshot:row.snapshot,createdAt:row.created_at,modelVersion:row.model_version});
    }
    if(action==='bootstrap'){
      if(typeof body.secret!=='string')return reply({error:'Unavailable'},404);
      const config=check(await db.from('app_settings').select('value').eq('key','bootstrap').maybeSingle());
      if(!config||await hash(body.secret)!==config.value.secretHash)return reply({error:'Unavailable'},404);
      const cases=parseBackup(JSON.stringify(body.document));
      const claim=check(await db.from('app_settings').delete().eq('key','bootstrap').eq('value->>secretHash',config.value.secretHash).select('key'));
      if(!claim.length)return reply({error:'Unavailable'},404);
      const {data,error}=await db.auth.admin.generateLink({type:'invite',email:config.value.email});
      if(error)throw error;
      const uid=data.user.id;
      check(await db.from('app_members').insert({user_id:uid,email:config.value.email,role:'owner'}));
      check(await db.from('scenario_workspaces').insert({owner_id:uid,document:{version:1,cases}}));
      return reply({userId:uid,tokenHash:data.properties.hashed_token,type:'invite',caseCount:cases.length});
    }
    const bearer=req.headers.get('Authorization')?.replace(/^Bearer /i,'');
    if(!bearer)return reply({error:'Please sign in.'},401);
    const {data:{user},error:authError}=await db.auth.getUser(bearer);
    if(authError||!user)return reply({error:'Please sign in again.'},401);
    const member=check(await db.from('app_members').select('role,active,email').eq('user_id',user.id).maybeSingle());
    if(!member?.active)return reply({error:'This account has not been invited or its access has been removed.'},403);
    const uid=user.id;
    if(action==='load'){
      let row=check(await db.from('scenario_workspaces').select('document,revision,updated_at').eq('owner_id',uid).maybeSingle());
      if(!row){
        const result=await db.from('scenario_workspaces').insert({owner_id:uid,document:{version:1,cases:[newCase()]}}).select('document,revision,updated_at').single();
        if(result.error?.code==='23505')row=check(await db.from('scenario_workspaces').select('document,revision,updated_at').eq('owner_id',uid).single());else row=check(result);
      }
      return reply({...row,role:member.role});
    }
    if(action==='save'){
      const cases=parseBackup(JSON.stringify(body.document));
      if(!Number.isInteger(body.revision)||body.revision<1)return reply({error:'Invalid revision'},400);
      const row=check(await db.from('scenario_workspaces').update({document:{version:1,cases},revision:body.revision+1,updated_at:new Date().toISOString()}).eq('owner_id',uid).eq('revision',body.revision).select('revision,updated_at').maybeSingle());
      if(!row)return reply({error:'Another tab or device saved a newer version. Export your current edits before reloading the cloud copy.',conflict:true},409);
      return reply(row);
    }
    if(action==='share'){
      const workspace=check(await db.from('scenario_workspaces').select('document,revision').eq('owner_id',uid).single());
      if(workspace.revision!==body.revision)return reply({error:'Save your latest changes before sharing.'},409);
      const snapshot=workspace.document.cases.find((c:any)=>c.id===body.caseId);if(!snapshot)return reply({error:'Scenario not found'},404);validateCase(snapshot);
      const count=await db.from('scenario_shares').select('id',{count:'exact',head:true}).eq('owner_id',uid).eq('revoked',false);
      check(count);if((count.count||0)>=100)return reply({error:'Revoke an old link before creating another (100 active links maximum).'},400);
      const secret=token();const row=check(await db.from('scenario_shares').insert({owner_id:uid,token_hash:await hash(secret),snapshot}).select('id,created_at').single());
      return reply({...row,token:secret});
    }
    if(action==='shares')return reply({shares:check(await db.from('scenario_shares').select('id,snapshot,created_at,revoked').eq('owner_id',uid).order('created_at',{ascending:false})).map((x:any)=>({id:x.id,name:x.snapshot.name,createdAt:x.created_at,revoked:x.revoked}))});
    if(action==='revoke'){
      check(await db.from('scenario_shares').update({revoked:true}).eq('id',body.id).eq('owner_id',uid));return reply({ok:true});
    }
    if(member.role!=='owner')return reply({error:'Only the owner can manage invitations.'},403);
    if(action==='members')return reply({members:check(await db.from('app_members').select('user_id,email,role,active,created_at').order('created_at'))});
    if(action==='invite'){
      const email=String(body.email||'').trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return reply({error:'Enter a valid email address.'},400);
      const existing=check(await db.from('app_members').select('user_id,active').eq('email',email).maybeSingle());
      if(existing&&!existing.active)return reply({error:'Restore access before creating a new sign-in link.'},400);
      const result=await db.auth.admin.generateLink({type:existing?'recovery':'invite',email});if(result.error)throw result.error;
      if(!existing)check(await db.from('app_members').insert({user_id:result.data.user.id,email}));
      return reply({tokenHash:result.data.properties.hashed_token,type:existing?'recovery':'invite'});
    }
    if(action==='access'){
      if(body.userId===uid)return reply({error:'You cannot remove your own owner access.'},400);
      if(typeof body.active!=='boolean')return reply({error:'Invalid access setting'},400);
      check(await db.from('app_members').update({active:body.active}).eq('user_id',body.userId).eq('role','member'));return reply({ok:true});
    }
    return reply({error:'Unknown action'},400);
  } catch(error){console.error('scenario-api operation failed',error instanceof Error?error.message:'Unknown error');return reply({error:'The request could not be completed. Please retry; your saved scenarios are unchanged.'},400);}
});
