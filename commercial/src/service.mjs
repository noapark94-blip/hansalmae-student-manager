import {createClient} from '@supabase/supabase-js';
import {commercialConfig} from './config.mjs';

export function cloudService(env) {
  const config=commercialConfig(env);
  const client=createClient(config.url,config.key,{auth:{storageKey:'commercial-auth-'+new URL(config.url).hostname}});
  const api=client.schema('commercial');
  const check=({data,error})=>{if(error)throw error;return data;};
  return {
    local:false,
    session:async()=>check(await client.auth.getSession())?.session?.user??null,
    subscribe:fn=>{const {data}=client.auth.onAuthStateChange((_event,session)=>fn(session?.user??null));return ()=>data.subscription.unsubscribe();},
    signIn:async(email,password)=>check(await client.auth.signInWithPassword({email,password})).user,
    signUp:async(email,password)=>check(await client.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin}})),
    signOut:async()=>check(await client.auth.signOut()),
    call:async(action,params={})=>{
      if(['students','classes','audit'].includes(action)) {
        let q=api.from(action==='audit'?'audit_events':action).select('*').eq('academy_id',params.academy_id);
        q=action==='audit'?q.order('created_at',{ascending:false}).limit(30):q.order('name');
        return check(await q);
      }
      return check(await api.rpc(action,params));
    },
  };
}

export function localService() {
  const users=[
    ['1','가상 A학원 원장','owner-a@example.test'],['2','가상 B학원 원장','owner-b@example.test'],
    ['3','A학원 운영관리자','manager@example.test'],['4','A학원 수납담당','billing@example.test'],
    ['5','A학원 강사','teacher@example.test'],['6','A학원 조교','assistant@example.test'],
    ['7','초대받을 새 직원','new-staff@example.test'],
  ].map(([n,name,email])=>({id:`00000000-0000-4000-8000-${n.padStart(12,'0')}`,name,email}));
  let user=users.find(u=>u.id===sessionStorage.getItem('commercial-demo-user'))??null;
  const listeners=new Set();
  const emit=()=>listeners.forEach(fn=>fn(user));
  return {
    local:true,users,
    session:async()=>user,
    subscribe:fn=>{listeners.add(fn);return ()=>listeners.delete(fn);},
    signIn:async(email)=>{user=users.find(u=>u.email===email);if(!user)throw Error('가상 계정을 선택해 주세요.');sessionStorage.setItem('commercial-demo-user',user.id);emit();return user;},
    signOut:async()=>{user=null;sessionStorage.removeItem('commercial-demo-user');emit();},
    call:async(action,params={})=>{
      if(!user)throw Error('가상 계정을 먼저 선택해 주세요.');
      const res=await fetch('/__local/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:user.id,action,params})});
      const result=await res.json();
      if(!res.ok||result.error)throw Object.assign(Error(result.error??'요청을 처리하지 못했습니다.'),{code:result.code});
      return result.data;
    },
  };
}
