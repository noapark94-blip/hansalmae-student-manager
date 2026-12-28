begin;
do $test$
declare
 a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid();
 oa uuid:=gen_random_uuid(); ob uuid:=gen_random_uuid(); teacher uuid:=gen_random_uuid(); outsider uuid:=gen_random_uuid();
 ca uuid:=gen_random_uuid(); cb uuid:=gen_random_uuid(); sa uuid:=gen_random_uuid(); sb uuid:=gen_random_uuid();
 n integer;
begin
 insert into auth.users(id,email,email_confirmed_at) values
 (oa,oa::text||'@example.test',now()),(ob,ob::text||'@example.test',now()),
 (teacher,teacher::text||'@example.test',now()),(outsider,outsider::text||'@example.test',now());
 insert into commercial.academies(id,name) values(a,'Isolation A'),(b,'Isolation B');
 insert into commercial.memberships(academy_id,user_id,role) values(a,oa,'owner'),(b,ob,'owner'),(a,teacher,'teacher');
 insert into commercial.students(academy_id,id,name) values(a,sa,'Synthetic A'),(b,sb,'Synthetic B');
 insert into commercial.classes(academy_id,id,name) values(a,ca,'Class A'),(b,cb,'Class B');
 insert into commercial.enrollments values(a,ca,sa,true),(b,cb,sb,true);
 insert into commercial.class_staff values(a,ca,teacher);
 insert into commercial.student_contacts values(a,sa,'000','000');

 perform set_config('request.jwt.claim.sub',oa::text,true);
 execute 'set local role authenticated';
 select count(*) into n from commercial.students;
 if n<>1 then raise exception 'FAIL owner isolation'; end if;
 select count(*) into n from commercial.my_academies();
 if n<>1 then raise exception 'FAIL academy listing'; end if;
 update commercial.students set name='blocked' where academy_id=b;
 get diagnostics n=row_count;
 if n<>0 then raise exception 'FAIL cross update'; end if;
 begin
  insert into commercial.students(academy_id,name) values(b,'blocked');
  raise exception 'FAIL cross insert';
 exception when insufficient_privilege then null; end;
 begin
  perform commercial.set_staff_membership(b,oa,'owner',true);
  raise exception 'FAIL cross membership';
 exception when insufficient_privilege then null; end;
 begin
  insert into commercial.enrollments values(a,ca,sb,true);
  raise exception 'FAIL cross foreign key';
 exception when foreign_key_violation then null; end;
 begin
  perform commercial.set_staff_membership(a,oa,'teacher',true);
  raise exception 'FAIL last owner';
 exception when check_violation then null; end;
 begin
  update commercial.memberships set role='owner' where user_id=teacher;
  raise exception 'FAIL direct privilege escalation';
 exception when insufficient_privilege then null; end;
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',teacher::text,true);
 execute 'set local role authenticated';
 select count(*) into n from commercial.students;
 if n<>1 then raise exception 'FAIL teacher roster'; end if;
 select count(*) into n from commercial.student_contacts;
 if n<>0 then raise exception 'FAIL teacher contacts'; end if;
 insert into commercial.attendance values(a,ca,sa,current_date,'present');
 begin
  insert into commercial.attendance values(b,cb,sb,current_date,'present');
  raise exception 'FAIL teacher cross attendance';
 exception when insufficient_privilege then null; end;
 begin
  perform commercial.set_staff_membership(a,teacher,'owner',true);
  raise exception 'FAIL teacher escalation';
 exception when insufficient_privilege then null; end;
 execute 'reset role';
 update commercial.memberships set active=false where user_id=teacher;
 execute 'set local role authenticated';
 select count(*) into n from commercial.students;
 if n<>0 then raise exception 'FAIL deactivated access'; end if;
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',outsider::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',outsider,'user_metadata',jsonb_build_object('role','owner','academy_id',a))::text,true);
 execute 'set local role authenticated';
 select count(*) into n from commercial.students;
 if n<>0 then raise exception 'FAIL metadata authorization'; end if;
 execute 'reset role';
 execute 'set local role anon';
 begin
  perform count(*) from commercial.students;
  raise exception 'FAIL anonymous read';
 exception when insufficient_privilege then null; end;
 execute 'reset role';
end $test$;
select 'PASS: 16 hosted database tenant and permission checks; synthetic data rolled back' as result;
rollback;