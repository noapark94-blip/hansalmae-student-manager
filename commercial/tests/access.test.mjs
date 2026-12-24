import { test } from 'node:test';
import assert from 'node:assert/strict';
import { capabilities, academyRepository, listMyAcademies } from '../src/access.mjs';
import { commercialConfig } from '../src/config.mjs';

const academy='00000000-0000-4000-8000-000000000001';
test('role hints default to no permissions and distinguish billing from management',()=>{
  assert.ok(Object.values(capabilities('unknown')).every(v=>v===false));
  assert.equal(capabilities('manager').manageBilling,false);
  assert.equal(capabilities('billing').manageStudents,false);
  assert.equal(capabilities('billing').manageBilling,true);
  assert.equal(capabilities('teacher').readContacts,false);
  assert.equal(capabilities('assistant').writeLearningRecords,false);
  assert.equal(capabilities('owner').manageStaff,true);
});
test('commercial configuration cannot inherit legacy project credentials',()=>{
  assert.throws(()=>commercialConfig({NEXT_PUBLIC_SUPABASE_URL:'https://example.supabase.co',NEXT_PUBLIC_SUPABASE_ANON_KEY:'key'}));
  for(const project of ['dngxryzhlbeiqpbdzndm','qlcgoqcuaenveargxcsa']) {
    assert.throws(()=>commercialConfig({COMMERCIAL_SUPABASE_URL:`https://${project}.supabase.co`,COMMERCIAL_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'}));
  }
  assert.throws(()=>commercialConfig({COMMERCIAL_SUPABASE_URL:'https://new.supabase.co',COMMERCIAL_SUPABASE_PUBLISHABLE_KEY:'sb_secret_test'}));
  assert.equal(commercialConfig({COMMERCIAL_SUPABASE_URL:'https://new.supabase.co',COMMERCIAL_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'}).schema,'commercial');
});
test('all repository calls use explicit commercial schema and academy scope',async()=>{
  const calls=[];
  const chain=new Proxy({}, {get:(_,name)=>(...args)=>{calls.push([name,...args]);return chain;}});
  const client={schema(name){calls.push(['schema',name]);return chain;}};
  const repo=academyRepository(client,academy);
  repo.students();repo.classes();repo.staff();repo.contacts();repo.attendance();
  assert.equal(calls.filter(c=>c[0]==='eq' && c[1]==='academy_id' && c[2]===academy).length,5);
  assert.deepEqual(calls[0],['schema','commercial']);
  repo.createStudent({name:'가상학생',academy_id:'foreign',id:'forged',active:false});
  assert.deepEqual(calls.find(c=>c[0]==='insert')[1],{academy_id:academy,name:'가상학생',school:null,grade:null});
  repo.setStaff('user','teacher');
  assert.equal(calls.find(c=>c[0]==='rpc')[2].p_academy_id,academy);
  assert.throws(()=>repo.setStaff('user','admin'));
  assert.throws(()=>academyRepository(client,''));
  // Avoid awaiting the proxy, which intentionally records any method name.
  const single={schema(name){
    assert.equal(name,'commercial');
    return {from(table){
      assert.equal(table,'academies');
      return {select(){return {order(){return Promise.resolve({data:[]});}};}};
    }};
  }};
  assert.deepEqual(await listMyAcademies(single),{data:[]});
});
