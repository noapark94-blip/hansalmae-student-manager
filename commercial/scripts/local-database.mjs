import { PGlite } from '@electric-sql/pglite';
import { readFile, readdir, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const localUsers = [
  {id:'00000000-0000-4000-8000-000000000001',name:'가상 A학원 원장',email:'owner-a@example.test'},
  {id:'00000000-0000-4000-8000-000000000002',name:'가상 B학원 원장',email:'owner-b@example.test'},
  {id:'00000000-0000-4000-8000-000000000003',name:'A학원 운영관리자',email:'manager@example.test'},
  {id:'00000000-0000-4000-8000-000000000004',name:'A학원 수납담당',email:'billing@example.test'},
  {id:'00000000-0000-4000-8000-000000000005',name:'A학원 강사',email:'teacher@example.test'},
  {id:'00000000-0000-4000-8000-000000000006',name:'A학원 조교',email:'assistant@example.test'},
  {id:'00000000-0000-4000-8000-000000000007',name:'초대받을 새 직원',email:'new-staff@example.test'},
];
export const localAcademies={a:'00000000-0000-4000-8000-000000000101',b:'00000000-0000-4000-8000-000000000102'};

export async function createLocalDatabase(dataDir) {
  if(dataDir) await mkdir(dataDir,{recursive:true});
  const db=new PGlite(dataDir);
  await db.exec(`create table if not exists public.local_versions(version text primary key)`);
  const initialized=(await db.query("select 1 from public.local_versions where version='auth-fixture'")).rows.length;
  if(!initialized) {
    await db.exec(`
      create role authenticated; create role anon; create role service_role bypassrls;
      create schema auth;
      create table auth.users(id uuid primary key,email text unique not null,email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
      grant usage on schema auth to authenticated,anon,service_role;
      insert into public.local_versions values('auth-fixture');
    `);
    for(const user of localUsers) await db.query('insert into auth.users values($1,$2,now())',[user.id,user.email]);
  }
  const dir=new URL('../supabase/migrations/',import.meta.url);
  for(const name of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort()) {
    if((await db.query('select 1 from public.local_versions where version=$1',[name])).rows.length)continue;
    await db.exec(await readFile(new URL(name,dir),'utf8'));
    await db.query('insert into public.local_versions values($1)',[name]);
  }
  if(!(await db.query("select 1 from public.local_versions where version='seed'")).rows.length) {
    await db.exec('begin');
    try {
      await db.query('insert into commercial.academies(id,name) values($1,$2),($3,$4)',[localAcademies.a,'가상 A학원',localAcademies.b,'가상 B학원']);
      const roles=['owner','owner','manager','billing','teacher','assistant'];
      for(let i=0;i<6;i++) await db.query('insert into commercial.memberships(academy_id,user_id,role,display_name) values($1,$2,$3,$4)',[i===1?localAcademies.b:localAcademies.a,localUsers[i].id,roles[i],localUsers[i].name]);
      // The same account has different roles in different academies.
      await db.query("insert into commercial.memberships(academy_id,user_id,role,display_name) values($1,$2,'teacher','A원장 · B학원 강사')",[localAcademies.b,localUsers[0].id]);
      await db.exec(`
        insert into commercial.classes(academy_id,id,name,subject) values
        ('${localAcademies.a}','00000000-0000-4000-8000-000000000201','중등 영어 A','영어'),
        ('${localAcademies.a}','00000000-0000-4000-8000-000000000202','고등 수학 A','수학'),
        ('${localAcademies.b}','00000000-0000-4000-8000-000000000203','B학원 영어','영어');
        insert into commercial.students(academy_id,id,name,school,grade) values
        ('${localAcademies.a}','00000000-0000-4000-8000-000000000301','가상학생 가','예시중학교','중2'),
        ('${localAcademies.a}','00000000-0000-4000-8000-000000000302','가상학생 나','예시고등학교','고1'),
        ('${localAcademies.b}','00000000-0000-4000-8000-000000000303','가상학생 다','예시중학교','중3');
        insert into commercial.enrollments values
        ('${localAcademies.a}','00000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000301',true),
        ('${localAcademies.a}','00000000-0000-4000-8000-000000000202','00000000-0000-4000-8000-000000000302',true),
        ('${localAcademies.b}','00000000-0000-4000-8000-000000000203','00000000-0000-4000-8000-000000000303',true);
        insert into commercial.class_staff values
        ('${localAcademies.a}','00000000-0000-4000-8000-000000000201','${localUsers[4].id}'),
        ('${localAcademies.a}','00000000-0000-4000-8000-000000000201','${localUsers[5].id}'),
        ('${localAcademies.b}','00000000-0000-4000-8000-000000000203','${localUsers[0].id}');
        insert into public.local_versions values('seed');
      `);
      await db.exec('commit');
    } catch(e) {await db.exec('rollback');throw e;}
  }
  const queries={
    my_academies:()=>['select * from commercial.my_academies()',[]],
    create_my_academy:p=>['select commercial.create_my_academy($1,$2) value',[p.p_name,p.p_display_name]],
    staff_directory:p=>['select * from commercial.staff_directory($1)',[p.p_academy_id]],
    list_staff_invitations:p=>['select * from commercial.list_staff_invitations($1)',[p.p_academy_id]],
    create_staff_invitation:p=>['select * from commercial.create_staff_invitation($1,$2,$3,$4)',[p.p_academy_id,p.p_email,p.p_display_name,p.p_role]],
    revoke_staff_invitation:p=>['select commercial.revoke_staff_invitation($1,$2) value',[p.p_academy_id,p.p_invitation_id]],
    accept_staff_invitation:p=>['select commercial.accept_staff_invitation($1) value',[p.p_token]],
    set_staff_membership:p=>['select commercial.set_staff_membership($1,$2,$3,$4) value',[p.p_academy_id,p.p_user_id,p.p_role,p.p_active]],
    assign_class_staff:p=>['select commercial.assign_class_staff($1,$2,$3,$4) value',[p.p_academy_id,p.p_class_id,p.p_user_id,p.p_assigned]],
    classes:p=>['select * from commercial.classes where academy_id=$1 order by name',[p.academy_id]],
    students:p=>['select * from commercial.students where academy_id=$1 order by name',[p.academy_id]],
    audit:p=>['select * from commercial.audit_events where academy_id=$1 order by created_at desc limit 30',[p.academy_id]],
  };
  let queue=Promise.resolve();
  function call(userId,action,params={}) {
    const task=queue.then(async()=>{
      if(!localUsers.some(u=>u.id===userId)||!Object.hasOwn(queries,action))throw new Error('허용되지 않은 로컬 요청입니다.');
      const [sql,args]=queries[action](params);
      await db.exec('begin');
      try {
        await db.query("select set_config('test.uid',$1,true)",[userId]);
        await db.exec('set local role authenticated');
        const result=await db.query(sql,args);
        await db.exec('commit');
        return result.rows.length===1 && Object.hasOwn(result.rows[0],'value')?result.rows[0].value:result.rows;
      } catch(e) {await db.exec('rollback');throw e;}
    });
    queue=task.catch(()=>{});return task;
  }
  return {call,close:()=>queue.then(()=>db.close()),db};
}

// Installed only by the local Vite development command. Never a production API.
export function localDatabasePlugin() {
  let database;
  return {
    name:'commercial-local-database',
    async configureServer(server) {
      database=await createLocalDatabase(process.env.COMMERCIAL_DEMO_EPHEMERAL==='1'?undefined:fileURLToPath(new URL('../.local-db/',import.meta.url)));
      server.middlewares.use('/__local/api',async(req,res)=>{
        res.setHeader('Content-Type','application/json; charset=utf-8');
        res.setHeader('Cache-Control','no-store');
        if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')) {res.statusCode=405;res.end('{}');return;}
        const origin=req.headers.origin;
        if(!origin||new URL(origin).host!==req.headers.host) {res.statusCode=403;res.end('{}');return;}
        try {
          let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>16384)throw Error('요청이 너무 큽니다.');}
          const input=JSON.parse(raw);
          res.end(JSON.stringify({data:await database.call(input.userId,input.action,input.params)}));
        } catch(e) {res.statusCode=400;res.end(JSON.stringify({error:e.message,code:e.code}));}
      });
      server.httpServer?.once('close',()=>database.close());
    },
  };
}
