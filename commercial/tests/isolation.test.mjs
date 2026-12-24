import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const migrations = new URL('../supabase/migrations/', import.meta.url);
const migration = readdirSync(migrations).filter(f=>f.endsWith('.sql')).sort()
  .map(f=>readFileSync(new URL(f,migrations),'utf8')).join('\n');
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const A=id(101), B=id(102), CA=id(201), CA2=id(202), CB=id(203), SA=id(301), SA2=id(302), SB=id(303);
const owner=id(1), other=id(2), manager=id(3), billing=id(4), teacher=id(5), assistant=id(6), stranger=id(7), inactive=id(8), dual=id(9);

test('commercial database enforces tenant and staff boundaries', async t => {
  const db = new PGlite();
  await db.exec(`
    create role authenticated; create role anon; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('test.uid',true),'')::uuid
    $$;
    grant usage on schema auth to authenticated,anon,service_role;
    insert into auth.users select ('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid from generate_series(1,9) n;
  `);
  await db.exec(migration);
  await db.exec(`
    insert into commercial.academies(id,name) values ('${A}','가상 A학원'),('${B}','가상 B학원');
    insert into commercial.memberships(academy_id,user_id,role,active) values
      ('${A}','${owner}','owner',true),('${B}','${other}','owner',true),
      ('${A}','${manager}','manager',true),('${A}','${billing}','billing',true),
      ('${A}','${teacher}','teacher',true),('${A}','${assistant}','assistant',true),
      ('${A}','${inactive}','teacher',false),
      ('${A}','${dual}','owner',true),('${B}','${dual}','teacher',true);
    insert into commercial.classes(academy_id,id,name) values
      ('${A}','${CA}','A 담당반'),('${A}','${CA2}','A 다른반'),('${B}','${CB}','B 반');
    insert into commercial.students(academy_id,id,name) values
      ('${A}','${SA}','가상 학생 A'),('${A}','${SA2}','가상 학생 A2'),('${B}','${SB}','가상 학생 B');
    insert into commercial.student_contacts values ('${A}','${SA}','01000000000','01000000001');
    insert into commercial.enrollments values ('${A}','${CA}','${SA}',true),('${A}','${CA2}','${SA2}',true),('${B}','${CB}','${SB}',true);
    insert into commercial.class_staff values ('${A}','${CA}','${teacher}'),('${A}','${CA}','${assistant}'),('${A}','${CA}','${inactive}'),('${B}','${CB}','${dual}');
  `);
  t.beforeEach(()=>db.exec('begin'));
  t.afterEach(()=>db.exec('rollback'));
  t.after(()=>db.close());
  // Every query executes under a real PostgreSQL role, not the migration owner.
  async function as(user, sql, params=[], role='authenticated') {
    await db.exec('savepoint actor');
    try {
      await db.query("select set_config('test.uid',$1,true)",[user??'']);
      await db.exec(`set local role ${role}`);
      const result=await db.query(sql,params);
      await db.exec('reset role; release savepoint actor');
      return result;
    } catch(error) {
      await db.exec('rollback to savepoint actor; release savepoint actor; reset role');
      throw error;
    }
  }
  const rows=async(user,table)=>(await as(user,`select * from commercial.${table}`)).rows;
  const denied=(fn)=>assert.rejects(fn,error=>['42501','23514','23503'].includes(error.code));

  await t.test('owners see only their own academy students',async()=>{
    assert.equal((await rows(owner,'students')).length,2);
    assert.deepEqual((await rows(other,'students')).map(r=>r.id),[SB]);
    assert.deepEqual((await rows(owner,'academies')).map(r=>r.id),[A]);
  });
  await t.test('foreign academy IDs cannot insert or update students',async()=>{
    await denied(()=>as(owner,'insert into commercial.students(academy_id,name) values($1,$2)',[B,'blocked']));
    assert.equal((await as(owner,'update commercial.students set name=$1 where academy_id=$2 returning id',['blocked',B])).rows.length,0);
  });
  await t.test('unassigned and inactive accounts have no access',async()=>{
    for(const user of [stranger,inactive]) {
      assert.equal((await rows(user,'students')).length,0);
      assert.equal((await rows(user,'memberships')).length,0);
    }
  });
  await t.test('anonymous access to commercial tables and provisioning is denied',async()=>{
    await denied(()=>as(null,'select * from commercial.students',[],'anon'));
    await denied(()=>as(null,'select commercial.provision_academy($1,$2)',['blocked',stranger],'anon'));
  });
  await t.test('signup and JWT metadata do not grant privileges',async()=>{
    await db.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({user_metadata:{role:'owner',academy_id:A}})]);
    assert.equal((await rows(stranger,'students')).length,0);
    await denied(()=>as(stranger,'select commercial.set_staff_membership($1,$2,$3,true)',[A,stranger,'owner']));
  });
  await t.test('teachers and assistants see assigned students and classes only',async()=>{
    for(const user of [teacher,assistant]) {
      assert.deepEqual((await rows(user,'students')).map(r=>r.id),[SA]);
      assert.deepEqual((await rows(user,'classes')).map(r=>r.id),[CA]);
      assert.equal((await rows(user,'student_contacts')).length,0);
      await denied(()=>as(user,'insert into commercial.students(academy_id,name) values($1,$2)',[A,'blocked']));
    }
  });
  await t.test('billing staff can read own roster and contacts but cannot edit students or attendance',async()=>{
    assert.equal((await rows(billing,'students')).length,2);
    assert.equal((await rows(billing,'student_contacts')).length,1);
    assert.equal((await as(billing,'update commercial.students set name=$1 where id=$2 returning id',['blocked',SA])).rows.length,0);
    await denied(()=>as(billing,'insert into commercial.attendance values($1,$2,$3,$4,$5)',[A,CA,SA,'2026-12-24','present']));
  });
  await t.test('manager can register students but cannot grant permissions',async()=>{
    assert.equal((await as(manager,'insert into commercial.students(academy_id,name) values($1,$2) returning id',[A,'새 가상학생'])).rows.length,1);
    await denied(()=>as(manager,'select commercial.set_staff_membership($1,$2,$3,true)',[A,stranger,'owner']));
  });
  await t.test('direct membership modification and self escalation are denied',async()=>{
    for(const user of [teacher,owner]) {
      await denied(()=>as(user,"update commercial.memberships set role='owner' where user_id=$1",[teacher]));
      await denied(()=>as(user,'insert into commercial.memberships values($1,$2,$3,true,now())',[B,teacher,'owner']));
      await denied(()=>as(user,'delete from commercial.memberships where user_id=$1',[teacher]));
    }
  });
  await t.test('owner manages only own staff and changes are audited',async()=>{
    await as(owner,'select commercial.set_staff_membership($1,$2,$3,true)',[A,stranger,'teacher']);
    assert.equal((await as(stranger,'select role from commercial.memberships')).rows[0].role,'teacher');
    await denied(()=>as(owner,'select commercial.set_staff_membership($1,$2,$3,true)',[B,stranger,'owner']));
    const events=(await rows(owner,'audit_events')).filter(r=>r.actor_id===owner && r.entity==='memberships');
    assert.ok(events.some(e=>e.entity_key.user_id===stranger && e.details.role==='teacher'));
  });
  await t.test('last active owner cannot be demoted or disabled',async()=>{
    await denied(()=>as(other,'select commercial.set_staff_membership($1,$2,$3,true)',[B,other,'teacher']));
    await denied(()=>as(other,'select commercial.set_staff_membership($1,$2,$3,false)',[B,other,'owner']));
  });
  await t.test('ownership transfer preserves an active owner',async()=>{
    await as(other,'select commercial.set_staff_membership($1,$2,$3,true)',[B,stranger,'owner']);
    await as(other,'select commercial.set_staff_membership($1,$2,$3,false)',[B,other,'owner']);
    assert.equal((await rows(other,'students')).length,0);
    assert.equal((await rows(stranger,'students')).length,1);
  });
  await t.test('revocation is immediate and reactivation does not restore assignments',async()=>{
    await as(owner,'select commercial.set_staff_membership($1,$2,$3,false)',[A,teacher,'teacher']);
    assert.equal((await rows(teacher,'students')).length,0);
    await as(owner,'select commercial.set_staff_membership($1,$2,$3,true)',[A,teacher,'teacher']);
    assert.equal((await rows(teacher,'students')).length,0);
    await as(manager,'select commercial.assign_class_staff($1,$2,$3,true)',[A,CA,teacher]);
    assert.deepEqual((await rows(teacher,'students')).map(r=>r.id),[SA]);
  });
  await t.test('roles are academy-specific for staff with multiple memberships',async()=>{
    assert.equal((await rows(dual,'students')).length,3);
    await denied(()=>as(dual,'select commercial.set_staff_membership($1,$2,$3,true)',[B,stranger,'teacher']));
    await as(dual,'select commercial.set_staff_membership($1,$2,$3,true)',[A,stranger,'teacher']);
  });
  await t.test('even an owner of both academies cannot reassign a record tenant',async()=>{
    await as(other,'select commercial.set_staff_membership($1,$2,$3,true)',[B,dual,'owner']);
    await denied(()=>as(dual,'update commercial.students set academy_id=$1 where id=$2',[B,SA2]));
  });
  await t.test('composite foreign keys reject mixed academy enrollments and assignments',async()=>{
    await denied(()=>as(owner,'insert into commercial.enrollments values($1,$2,$3,true)',[A,CA,SB]));
    await denied(()=>as(owner,'select commercial.assign_class_staff($1,$2,$3,true)',[A,CB,teacher]));
    await denied(()=>as(owner,'select commercial.assign_class_staff($1,$2,$3,true)',[A,CA,other]));
  });
  await t.test('teachers cannot assign themselves to extra classes',async()=>{
    await denied(()=>as(teacher,'select commercial.assign_class_staff($1,$2,$3,true)',[A,CA2,teacher]));
    await denied(()=>as(teacher,'insert into commercial.class_staff values($1,$2,$3)',[A,CA2,teacher]));
  });
  await t.test('attendance allowed only for assigned class and its enrolled student',async()=>{
    await as(assistant,'insert into commercial.attendance values($1,$2,$3,$4,$5)',[A,CA,SA,'2026-12-24','present']);
    await denied(()=>as(teacher,'insert into commercial.attendance values($1,$2,$3,$4,$5)',[A,CA2,SA2,'2026-12-24','present']));
    await denied(()=>as(teacher,'insert into commercial.attendance values($1,$2,$3,$4,$5)',[A,CA,SA2,'2026-12-24','present']));
  });
  await t.test('learning records allow teachers but not assistant edits',async()=>{
    const sql='insert into commercial.learning_records(academy_id,class_id,student_id,lesson_date,body) values($1,$2,$3,$4,$5) returning id';
    await as(teacher,sql,[A,CA,SA,'2026-12-24','가상 학습기록']);
    await denied(()=>as(assistant,sql,[A,CA,SA,'2026-12-24','blocked']));
    assert.equal((await rows(billing,'learning_records')).length,0);
  });
  await t.test('inactive academy denies even owners',async()=>{
    await db.query('update commercial.academies set active=false where id=$1',[A]);
    assert.equal((await rows(owner,'students')).length,0);
    await denied(()=>as(owner,'select commercial.set_staff_membership($1,$2,$3,true)',[A,stranger,'owner']));
  });
  await t.test('clients cannot delete history, truncate tables or forge audit records',async()=>{
    await denied(()=>as(owner,'delete from commercial.students where id=$1',[SA]));
    await denied(()=>as(owner,'truncate commercial.students cascade'));
    await denied(()=>as(owner,"insert into commercial.audit_events(academy_id,action,entity,entity_key) values($1,'FAKE','students','{}')",[A]));
    assert.equal((await rows(manager,'audit_events')).length,0);
    assert.ok((await rows(owner,'audit_events')).every(e=>e.academy_id===A));
  });
  await t.test('provisioning is service-only and transactional',async()=>{
    await denied(()=>as(owner,'select commercial.provision_academy($1,$2)',['new',owner]));
    const result=await as(null,'select commercial.provision_academy($1,$2) id',['가상 C학원',stranger],'service_role');
    assert.equal((await rows(stranger,'academies'))[0].id,result.rows[0].id);
    await denied(()=>as(null,'select commercial.provision_academy($1,$2)',['bad',id(999)],'service_role'));
    assert.equal((await db.query("select count(*)::int n from commercial.academies where name='bad'")).rows[0].n,0);
  });
  await t.test('all tables force RLS and no anonymous function permissions exist',async()=>{
    const tables=await db.query("select relname,relrowsecurity,relforcerowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='commercial' and relkind='r'");
    assert.equal(tables.rows.length,10);
    assert.ok(tables.rows.every(t=>t.relrowsecurity && t.relforcerowsecurity));
    const exposed=await db.query("select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('commercial','commercial_private') and has_function_privilege('anon',p.oid,'execute')");
    assert.deepEqual(exposed.rows,[]);
  });
});

test('installation refuses a legacy academy database without changing it',async()=>{
  const db=new PGlite();
  try {
    await db.exec("create table public.students(id integer); insert into public.students values(42)");
    await assert.rejects(db.exec(migration),/Refusing commercial installation/);
    await db.exec('rollback');
    assert.deepEqual((await db.query('select * from public.students')).rows,[{id:42}]);
    assert.equal((await db.query("select count(*)::int n from pg_namespace where nspname='commercial'")).rows[0].n,0);
  } finally {await db.close();}
});
