import type {SupabaseClient} from '@supabase/supabase-js';
import {rpcData,tables,profile} from './fixtures.mjs';
export type {UserRole,Profile,StudentRow,AcademyClass} from '../../app/supabase';
const blocked=()=>({data:null,error:{message:'검토본에서는 저장·발송을 실행하지 않습니다. 전용 DB 연결 후 사용할 수 있습니다.',code:'REVIEW_ONLY'},count:0});
const success=(data:any)=>({data:structuredClone(data),error:null,count:Array.isArray(data)?data.length:0});
function query(table:string) {
 let rows:any[]=(tables as any)[table]??[],one=false,writing=false;
 const chain:any=new Proxy({}, {get(_target,key){
  if(key==='then')return (resolve:any,reject:any)=>Promise.resolve(writing?blocked():success(one?rows[0]??null:rows)).then(resolve,reject);
  if(['insert','update','delete','upsert'].includes(String(key)))return ()=>{writing=true;return chain;};
  if(['single','maybeSingle'].includes(String(key)))return ()=>{one=true;return chain;};
  if(key==='eq')return (field:string,value:any)=>{rows=rows.filter(r=>r[field]===value);return chain;};
  if(key==='in')return (field:string,values:any[])=>{rows=rows.filter(r=>values.includes(r[field]));return chain;};
  if(key==='limit')return (n:number)=>{rows=rows.slice(0,n);return chain;};
  if(key==='range')return (a:number,b:number)=>{rows=rows.slice(a,b+1);return chain;};
  return ()=>chain;
 }});return chain;
}
const user={id:profile.id,email:'owner@example.test',user_metadata:{},app_metadata:{},aud:'authenticated',created_at:'2026-12-24T00:00:00Z'};
const listeners=new Set<(event:string,session:any)=>void>();
const channel:any={on:()=>channel,subscribe:()=>channel,unsubscribe:async()=>{},send:async()=>blocked()};
const client={from:query,rpc:async(name:string)=>Object.hasOwn(rpcData,name)?success((rpcData as any)[name]):blocked(),channel:()=>channel,removeChannel:async()=>{},removeAllChannels:async()=>{},
 auth:{getUser:async()=>({data:{user},error:null}),getSession:async()=>({data:{session:{user,access_token:'review-only-not-a-token'}},error:null}),onAuthStateChange:(cb:any)=>{listeners.add(cb);return {data:{subscription:{unsubscribe:()=>listeners.delete(cb)}}};},signOut:async()=>{listeners.forEach(fn=>fn('SIGNED_OUT',null));return {error:null};},signInWithPassword:async()=>blocked(),updateUser:async()=>blocked()},
 functions:{invoke:async()=>blocked()},storage:{from:()=>({upload:async()=>blocked(),remove:async()=>blocked(),createSignedUrl:async()=>blocked(),getPublicUrl:()=>({data:{publicUrl:''}})})}};
export function createSupabaseBrowserClient(){return client as unknown as SupabaseClient;}
