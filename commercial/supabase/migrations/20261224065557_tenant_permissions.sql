-- Commercial project ONLY. Never run against the existing academy project.
begin;
do $$ begin
  if to_regclass('public.students') is not null or to_regclass('public.tuition_charges') is not null then
    raise exception 'Refusing commercial installation on a legacy academy database';
  end if;
end $$;

create schema commercial;
create schema commercial_private;
revoke all on schema commercial, commercial_private from public, anon;
grant usage on schema commercial, commercial_private to authenticated;
grant usage on schema commercial to service_role;
alter default privileges in schema commercial revoke execute on functions from public;
alter default privileges in schema commercial_private revoke execute on functions from public;

create table commercial.academies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 100),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table commercial.memberships (
  academy_id uuid not null references commercial.academies(id),
  user_id uuid not null references auth.users(id),
  role text not null check (role in ('owner','manager','billing','teacher','assistant')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (academy_id, user_id)
);
create index memberships_user_idx on commercial.memberships(user_id, academy_id) where active;
create table commercial.students (
  academy_id uuid not null references commercial.academies(id),
  id uuid not null default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 100),
  school text,
  grade text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (academy_id, id)
);
-- Contacts are separated so roster access does not expose family phone numbers.
create table commercial.student_contacts (
  academy_id uuid not null,
  student_id uuid not null,
  student_phone text,
  guardian_phone text,
  primary key (academy_id, student_id),
  foreign key (academy_id, student_id) references commercial.students(academy_id, id)
);
create table commercial.classes (
  academy_id uuid not null references commercial.academies(id),
  id uuid not null default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 100),
  subject text,
  active boolean not null default true,
  primary key (academy_id, id)
);
create table commercial.class_staff (
  academy_id uuid not null,
  class_id uuid not null,
  user_id uuid not null,
  primary key (academy_id, class_id, user_id),
  foreign key (academy_id, class_id) references commercial.classes(academy_id, id),
  foreign key (academy_id, user_id) references commercial.memberships(academy_id, user_id)
);
create index class_staff_user_idx on commercial.class_staff(academy_id, user_id, class_id);
create table commercial.enrollments (
  academy_id uuid not null,
  class_id uuid not null,
  student_id uuid not null,
  active boolean not null default true,
  primary key (academy_id, class_id, student_id),
  foreign key (academy_id, class_id) references commercial.classes(academy_id, id),
  foreign key (academy_id, student_id) references commercial.students(academy_id, id)
);
create index enrollments_student_idx on commercial.enrollments(academy_id, student_id, class_id) where active;
create table commercial.attendance (
  academy_id uuid not null,
  class_id uuid not null,
  student_id uuid not null,
  lesson_date date not null,
  status text not null check (status in ('present','absent','late','excused')),
  primary key (academy_id, class_id, student_id, lesson_date),
  foreign key (academy_id, class_id, student_id) references commercial.enrollments(academy_id, class_id, student_id)
);
create table commercial.learning_records (
  academy_id uuid not null,
  id uuid not null default gen_random_uuid(),
  class_id uuid not null,
  student_id uuid not null,
  lesson_date date not null,
  body text not null check (length(body) <= 10000),
  primary key (academy_id, id),
  foreign key (academy_id, class_id, student_id) references commercial.enrollments(academy_id, class_id, student_id)
);
create index learning_records_enrollment_idx on commercial.learning_records(academy_id, class_id, student_id);
create table commercial.audit_events (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references commercial.academies(id),
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_key jsonb not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_academy_time_idx on commercial.audit_events(academy_id, created_at desc);

-- These helpers never trust JWT user_metadata or a client-provided role.
create function commercial_private.my_role(p_academy_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select m.role from commercial.memberships m
  join commercial.academies a on a.id=m.academy_id and a.active
  where m.academy_id=p_academy_id and m.user_id=(select auth.uid()) and m.active
$$;
create function commercial_private.has_role(p_academy_id uuid, p_roles text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(commercial_private.my_role(p_academy_id)=any(p_roles), false)
$$;
create function commercial_private.can_teach(p_academy_id uuid, p_class_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select commercial_private.has_role(p_academy_id,array['owner','manager']) or (
    commercial_private.has_role(p_academy_id,array['teacher','assistant']) and exists(
      select 1 from commercial.class_staff cs join commercial.classes c
      on c.academy_id=cs.academy_id and c.id=cs.class_id and c.active
      where cs.academy_id=p_academy_id and cs.class_id=p_class_id and cs.user_id=(select auth.uid())
    )
  )
$$;
create function commercial_private.can_read_student(p_academy_id uuid, p_student_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select commercial_private.has_role(p_academy_id,array['owner','manager','billing']) or (
    commercial_private.has_role(p_academy_id,array['teacher','assistant']) and exists(
      select 1 from commercial.enrollments e where e.academy_id=p_academy_id
      and e.student_id=p_student_id and e.active and commercial_private.can_teach(e.academy_id,e.class_id)
    )
  )
$$;
create function commercial_private.can_record(p_academy_id uuid, p_class_id uuid, p_student_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select commercial_private.can_teach(p_academy_id,p_class_id) and exists(
    select 1 from commercial.enrollments e join commercial.students s
    on s.academy_id=e.academy_id and s.id=e.student_id and s.active
    where e.academy_id=p_academy_id and e.class_id=p_class_id and e.student_id=p_student_id and e.active
  )
$$;

-- Tenant/identity keys cannot be reassigned, even by a user belonging to both academies.
create function commercial_private.protect_identity() returns trigger
language plpgsql set search_path = '' as $$
declare k text;
begin
  foreach k in array array['academy_id','id','user_id','class_id','student_id','lesson_date','created_at'] loop
    if (to_jsonb(old)->k) is distinct from (to_jsonb(new)->k) then
      raise exception 'Record identity cannot be reassigned' using errcode='23514';
    end if;
  end loop;
  return new;
end $$;

-- No phone numbers, names or learning content are copied into audit records.
create function commercial_private.audit_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r jsonb; keys jsonb; detail jsonb := '{}'; aid uuid;
begin
  if tg_op='DELETE' then r:=to_jsonb(old); else r:=to_jsonb(new); end if;
  aid:=coalesce((r->>'academy_id')::uuid,(r->>'id')::uuid);
  select coalesce(jsonb_object_agg(key,value),'{}') into keys from jsonb_each(r)
  where key in ('id','user_id','class_id','student_id','lesson_date');
  if tg_table_name='memberships' then
    detail:=jsonb_build_object('role',r->'role','active',r->'active');
    if tg_op='UPDATE' then detail:=detail || jsonb_build_object('previousRole',old.role,'previousActive',old.active); end if;
  end if;
  insert into commercial.audit_events(academy_id,actor_id,action,entity,entity_key,details)
  values(aid,auth.uid(),tg_op,tg_table_name,keys,detail);
  return null;
end $$;

do $$ declare t text; begin
  foreach t in array array['academies','memberships','students','student_contacts','classes','class_staff','enrollments','attendance','learning_records','audit_events'] loop
    execute format('alter table commercial.%I enable row level security',t);
    execute format('alter table commercial.%I force row level security',t);
    if t<>'audit_events' then
      execute format('create trigger protect_identity before update on commercial.%I for each row execute function commercial_private.protect_identity()',t);
      execute format('create trigger audit_change after insert or update or delete on commercial.%I for each row execute function commercial_private.audit_change()',t);
    end if;
  end loop;
end $$;

create policy academy_read on commercial.academies for select to authenticated
using (commercial_private.my_role(id) is not null);
create policy academy_update on commercial.academies for update to authenticated
using (commercial_private.has_role(id,array['owner'])) with check (commercial_private.has_role(id,array['owner']));
create policy membership_read on commercial.memberships for select to authenticated
using (commercial_private.has_role(academy_id,array['owner','manager']) or
  (user_id=(select auth.uid()) and commercial_private.my_role(academy_id) is not null));
create policy student_read on commercial.students for select to authenticated
using (commercial_private.can_read_student(academy_id,id));
create policy student_insert on commercial.students for insert to authenticated
with check (commercial_private.has_role(academy_id,array['owner','manager']));
create policy student_update on commercial.students for update to authenticated
using (commercial_private.has_role(academy_id,array['owner','manager']))
with check (commercial_private.has_role(academy_id,array['owner','manager']));
create policy contact_read on commercial.student_contacts for select to authenticated
using (commercial_private.has_role(academy_id,array['owner','manager','billing']));
create policy contact_insert on commercial.student_contacts for insert to authenticated
with check (commercial_private.has_role(academy_id,array['owner','manager']));
create policy contact_update on commercial.student_contacts for update to authenticated
using (commercial_private.has_role(academy_id,array['owner','manager']))
with check (commercial_private.has_role(academy_id,array['owner','manager']));
create policy class_read on commercial.classes for select to authenticated
using (commercial_private.has_role(academy_id,array['owner','manager','billing']) or commercial_private.can_teach(academy_id,id));
create policy class_insert on commercial.classes for insert to authenticated
with check (commercial_private.has_role(academy_id,array['owner','manager']));
create policy class_update on commercial.classes for update to authenticated
using (commercial_private.has_role(academy_id,array['owner','manager']))
with check (commercial_private.has_role(academy_id,array['owner','manager']));
create policy class_staff_read on commercial.class_staff for select to authenticated
using (commercial_private.has_role(academy_id,array['owner','manager']) or
  (user_id=(select auth.uid()) and commercial_private.my_role(academy_id) is not null));
create policy enrollment_read on commercial.enrollments for select to authenticated
using (commercial_private.has_role(academy_id,array['owner','manager','billing']) or commercial_private.can_teach(academy_id,class_id));
create policy enrollment_insert on commercial.enrollments for insert to authenticated
with check (commercial_private.has_role(academy_id,array['owner','manager']));
create policy enrollment_update on commercial.enrollments for update to authenticated
using (commercial_private.has_role(academy_id,array['owner','manager']))
with check (commercial_private.has_role(academy_id,array['owner','manager']));
create policy attendance_read on commercial.attendance for select to authenticated
using (commercial_private.can_teach(academy_id,class_id));
create policy attendance_insert on commercial.attendance for insert to authenticated
with check (commercial_private.can_record(academy_id,class_id,student_id));
create policy attendance_update on commercial.attendance for update to authenticated
using (commercial_private.can_record(academy_id,class_id,student_id))
with check (commercial_private.can_record(academy_id,class_id,student_id));
create policy learning_read on commercial.learning_records for select to authenticated
using (commercial_private.can_teach(academy_id,class_id));
create policy learning_insert on commercial.learning_records for insert to authenticated
with check (commercial_private.can_record(academy_id,class_id,student_id)
  and commercial_private.has_role(academy_id,array['owner','manager','teacher']));
create policy learning_update on commercial.learning_records for update to authenticated
using (commercial_private.can_record(academy_id,class_id,student_id)
  and commercial_private.has_role(academy_id,array['owner','manager','teacher']))
with check (commercial_private.can_record(academy_id,class_id,student_id)
  and commercial_private.has_role(academy_id,array['owner','manager','teacher']));
create policy audit_read on commercial.audit_events for select to authenticated
using (commercial_private.has_role(academy_id,array['owner']));

-- Provisioning is server-only. Signup alone never grants an academy membership.
create function commercial.provision_academy(p_name text, p_owner_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare aid uuid;
begin
  insert into commercial.academies(name) values(trim(p_name)) returning id into aid;
  insert into commercial.memberships(academy_id,user_id,role) values(aid,p_owner_id,'owner');
  return aid;
end $$;

create function commercial.set_staff_membership(p_academy_id uuid,p_user_id uuid,p_role text,p_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare previous commercial.memberships;
begin
  -- Serializes owner changes, including simultaneous removal of two owners.
  perform 1 from commercial.academies where id=p_academy_id for update;
  if not commercial_private.has_role(p_academy_id,array['owner']) then
    raise exception 'Only the academy owner can change staff permissions' using errcode='42501';
  end if;
  if p_role is null or p_role not in ('owner','manager','billing','teacher','assistant') or p_active is null then
    raise exception 'Invalid staff role or status' using errcode='22023';
  end if;
  select * into previous from commercial.memberships where academy_id=p_academy_id and user_id=p_user_id;
  if previous.role='owner' and previous.active and (p_role<>'owner' or not p_active) and
    not exists(select 1 from commercial.memberships where academy_id=p_academy_id and user_id<>p_user_id and role='owner' and active) then
    raise exception 'The last active owner cannot be removed' using errcode='23514';
  end if;
  insert into commercial.memberships(academy_id,user_id,role,active) values(p_academy_id,p_user_id,p_role,p_active)
  on conflict (academy_id,user_id) do update set role=excluded.role,active=excluded.active;
  -- Re-enabling a former staff member must not restore stale class assignments.
  if not p_active or (previous.role is not null and previous.role<>p_role) then
    delete from commercial.class_staff where academy_id=p_academy_id and user_id=p_user_id;
  end if;
end $$;

create function commercial.assign_class_staff(p_academy_id uuid,p_class_id uuid,p_user_id uuid,p_assigned boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from commercial.academies where id=p_academy_id for update;
  if not commercial_private.has_role(p_academy_id,array['owner','manager']) then
    raise exception 'Only academy management can assign classes' using errcode='42501';
  end if;
  if p_assigned is null then raise exception 'Assignment status is required' using errcode='22023'; end if;
  if p_assigned then
    if not exists(select 1 from commercial.memberships where academy_id=p_academy_id and user_id=p_user_id
      and active and role in ('teacher','assistant')) then
      raise exception 'An active teacher or assistant in this academy is required' using errcode='23514';
    end if;
    insert into commercial.class_staff(academy_id,class_id,user_id) values(p_academy_id,p_class_id,p_user_id)
    on conflict do nothing;
  else
    delete from commercial.class_staff where academy_id=p_academy_id and class_id=p_class_id and user_id=p_user_id;
  end if;
end $$;

-- Explicit allowlist: no DELETE, TRUNCATE, REFERENCES or membership writes for clients.
revoke all on all tables in schema commercial from public, anon, authenticated;
revoke all on all functions in schema commercial,commercial_private from public, anon, authenticated;
grant select on all tables in schema commercial to authenticated;
grant update(name) on commercial.academies to authenticated;
grant insert,update on commercial.students,commercial.student_contacts,commercial.classes,
  commercial.enrollments,commercial.attendance,commercial.learning_records to authenticated;
grant execute on function commercial_private.my_role(uuid),commercial_private.has_role(uuid,text[]),
  commercial_private.can_teach(uuid,uuid),commercial_private.can_read_student(uuid,uuid),
  commercial_private.can_record(uuid,uuid,uuid) to authenticated;
grant execute on function commercial.set_staff_membership(uuid,uuid,text,boolean),
  commercial.assign_class_staff(uuid,uuid,uuid,boolean) to authenticated;
grant execute on function commercial.provision_academy(text,uuid) to service_role;
commit;
