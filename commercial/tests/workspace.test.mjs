import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createLocalDatabase,localUsers,localAcademies} from '../scripts/local-database.mjs';

test('academy onboarding and email-bound invitations',async t=>{
  const {call,db,close}=await createLocalDatabase();
  const owner=localUsers[0].id,other=localUsers[1].id,manager=localUsers[2].id,teacher=localUsers[4].id,fresh=localUsers[6].id;
  const aid=localAcademies.a,bid=localAcademies.b;
  // Sequential lifecycle cases use new tokens; call() owns each transaction.
  t.after(close);
  const invite=(email=localUsers[6].email)=>call(owner,'create_staff_invitation',{p_academy_id:aid,p_email:email,p_display_name:'가상 새 직원',p_role:'teacher'});
  await t.test('same user gets academy-specific roles and correct names',async()=>{
    const list=await call(owner,'my_academies');
    assert.equal(list.find(a=>a.id===aid).role,'owner');assert.equal(list.find(a=>a.id===bid).role,'teacher');
    await assert.rejects(call(owner,'staff_directory',{p_academy_id:bid}),/권한/);
    assert.ok((await call(owner,'staff_directory',{p_academy_id:aid})).every(m=>m.email.endsWith('@example.test')));
  });
  await t.test('manager can view directory but cannot invite; teacher cannot view staff emails',async()=>{
    assert.equal((await call(manager,'staff_directory',{p_academy_id:aid})).length,5);
    await assert.rejects(call(teacher,'staff_directory',{p_academy_id:aid}),/권한/);
    await assert.rejects(call(manager,'create_staff_invitation',{p_academy_id:aid,p_email:'new@example.test',p_display_name:'가상',p_role:'teacher'}),/원장/);
  });
  await t.test('invitation tokens are not listed and cannot cross academies',async()=>{
    const [i]=await invite();
    const list=await call(owner,'list_staff_invitations',{p_academy_id:aid});
    assert.ok(list.some(row=>row.id===i.id));assert.ok(list.every(row=>!('token' in row)));
    await assert.rejects(call(other,'list_staff_invitations',{p_academy_id:aid}),/원장/);
    await assert.rejects(call(other,'accept_staff_invitation',{p_token:i.token}),/이메일/);
  });
  await t.test('reissuing an invitation revokes the old token',async()=>{
    const [first]=await invite();const [second]=await invite();
    await assert.rejects(call(fresh,'accept_staff_invitation',{p_token:first.token}),/취소|만료/);
    await call(owner,'revoke_staff_invitation',{p_academy_id:aid,p_invitation_id:second.id});
    await assert.rejects(call(fresh,'accept_staff_invitation',{p_token:second.token}),/취소|만료/);
  });
  await t.test('unverified users cannot accept invitations',async()=>{
    const [i]=await invite();await db.query('update auth.users set email_confirmed_at=null where id=$1',[fresh]);
    await assert.rejects(call(fresh,'accept_staff_invitation',{p_token:i.token}),/인증/);
    await db.query('update auth.users set email_confirmed_at=now() where id=$1',[fresh]);
  });
  await t.test('expired invitations and removed inviters are rejected',async()=>{
    const [expired]=await invite();await db.query('update commercial_private.staff_invitations set expires_at=now()-interval \'1 day\' where id=$1',[expired.id]);
    await assert.rejects(call(fresh,'accept_staff_invitation',{p_token:expired.token}),/만료/);
    const [i]=await invite();await db.query('update commercial.memberships set active=false where academy_id=$1 and user_id=$2',[aid,owner]);
    await assert.rejects(call(fresh,'accept_staff_invitation',{p_token:i.token}),/만료/);
    await db.query('update commercial.memberships set active=true where academy_id=$1 and user_id=$2',[aid,owner]);
  });
  await t.test('valid email invitation creates membership once with selected role',async()=>{
    const [i]=await invite();assert.equal(await call(fresh,'accept_staff_invitation',{p_token:i.token}),aid);
    assert.equal((await call(fresh,'my_academies'))[0].role,'teacher');
    await assert.rejects(call(fresh,'accept_staff_invitation',{p_token:i.token}),/취소|만료/);
    await assert.rejects(invite(),/이미 등록/);
    assert.equal((await call(fresh,'students',{academy_id:aid})).length,0);
  });
  await t.test('verified account can create one academy and duplicate attempts are blocked',async()=>{
    const created=await call(fresh,'create_my_academy',{p_name:'가상 C학원',p_display_name:'가상 원장'});
    assert.ok((await call(fresh,'my_academies')).some(a=>a.id===created&&a.role==='owner'));
    await assert.rejects(call(fresh,'create_my_academy',{p_name:'중복',p_display_name:'가상'}),/이미 개설/);
  });
  await t.test('local request queue keeps concurrent actor sessions isolated',async()=>{
    const results=await Promise.all(Array.from({length:12},(_,i)=>call(i%2?owner:other,'students',{academy_id:i%2?bid:aid})));
    // A owner has an explicit teaching membership in B; B owner has none in A.
    results.forEach((rows,i)=>assert.equal(rows.length,i%2?1:0));
  });
});
