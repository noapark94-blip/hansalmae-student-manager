begin;
alter table commercial.memberships add column display_name text not null default '직원'
  check(length(trim(display_name)) between 1 and 80);

create table commercial_private.staff_invitations (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references commercial.academies(id),
  token uuid not null unique default gen_random_uuid(),
  email text not null check(email=lower(trim(email)) and email like '%@%'),
  display_name text not null check(length(trim(display_name)) between 1 and 80),
  role text not null check(role in ('manager','billing','teacher','assistant')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now()+interval '7 days',
  accepted_at timestamptz,
  revoked_at timestamptz
);
create index invitations_academy_time on commercial_private.staff_invitations(academy_id,created_at desc);
alter table commercial_private.staff_invitations enable row level security;
alter table commercial_private.staff_invitations force row level security;
revoke all on commercial_private.staff_invitations from public,anon,authenticated;

create function commercial.my_academies() returns table(id uuid,name text,role text,display_name text)
language sql stable security definer set search_path='' as $$
  select a.id,a.name,m.role,m.display_name from commercial.academies a
  join commercial.memberships m on m.academy_id=a.id
  where m.user_id=(select auth.uid()) and m.active and a.active order by a.name,a.id
$$;

-- One initial trial academy per verified account; provisioning is transactional.
create function commercial.create_my_academy(p_name text,p_display_name text) returns uuid
language plpgsql security definer set search_path='' as $$
declare aid uuid; uid uuid := auth.uid(); confirmed timestamptz;
begin
  if uid is null then raise exception '로그인이 필요합니다.' using errcode='42501'; end if;
  select email_confirmed_at into confirmed from auth.users where id=uid for update;
  if confirmed is null then raise exception '이메일 인증 후 학원을 만들 수 있습니다.' using errcode='42501'; end if;
  if exists(select 1 from commercial.memberships where user_id=uid and role='owner') then
    raise exception '이미 개설한 학원이 있습니다. 학원 목록에서 선택해 주세요.' using errcode='23514';
  end if;
  if p_name is null or length(trim(p_name)) not between 1 and 100
    or p_display_name is null or length(trim(p_display_name)) not between 1 and 80 then
    raise exception '학원명과 원장 이름을 확인해 주세요.' using errcode='22023';
  end if;
  insert into commercial.academies(name) values(trim(p_name)) returning id into aid;
  insert into commercial.memberships(academy_id,user_id,role,display_name)
  values(aid,uid,'owner',trim(p_display_name));
  return aid;
end $$;

create function commercial.staff_directory(p_academy_id uuid)
returns table(user_id uuid,display_name text,email text,role text,active boolean,classes jsonb)
language plpgsql stable security definer set search_path='' as $$
begin
  if not commercial_private.has_role(p_academy_id,array['owner','manager']) then
    raise exception '직원 목록을 조회할 권한이 없습니다.' using errcode='42501';
  end if;
  return query select m.user_id,m.display_name,u.email::text,m.role,m.active,
    coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.name) order by c.name)
      from commercial.class_staff cs join commercial.classes c on c.academy_id=cs.academy_id and c.id=cs.class_id
      where cs.academy_id=m.academy_id and cs.user_id=m.user_id),'[]'::jsonb)
  from commercial.memberships m join auth.users u on u.id=m.user_id
  where m.academy_id=p_academy_id order by m.active desc,m.display_name,m.user_id;
end $$;

create function commercial.create_staff_invitation(p_academy_id uuid,p_email text,p_display_name text,p_role text)
returns table(id uuid,token uuid,expires_at timestamptz)
language plpgsql security definer set search_path='' as $$
declare mail text:=lower(trim(p_email)); invitation commercial_private.staff_invitations;
begin
  perform 1 from commercial.academies where commercial.academies.id=p_academy_id for update;
  if not commercial_private.has_role(p_academy_id,array['owner']) then
    raise exception '원장만 직원을 초대할 수 있습니다.' using errcode='42501';
  end if;
  if p_role is null or p_role not in ('manager','billing','teacher','assistant')
    or mail is null or mail !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or length(mail)>254 or p_display_name is null or length(trim(p_display_name)) not between 1 and 80 then
    raise exception '이름, 이메일, 권한을 확인해 주세요.' using errcode='22023';
  end if;
  if exists(select 1 from commercial.memberships m join auth.users u on u.id=m.user_id
    where m.academy_id=p_academy_id and lower(u.email)=mail) then
    raise exception '이미 등록된 직원입니다. 직원 목록에서 상태와 권한을 변경해 주세요.' using errcode='23514';
  end if;
  if (select count(*) from commercial_private.staff_invitations i where i.academy_id=p_academy_id
    and i.created_at>now()-interval '1 hour') >= 30 then
    raise exception '초대 생성 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.' using errcode='23514';
  end if;
  update commercial_private.staff_invitations i set revoked_at=now()
  where i.academy_id=p_academy_id and i.email=mail and i.accepted_at is null and i.revoked_at is null;
  insert into commercial_private.staff_invitations(academy_id,email,display_name,role,created_by)
  values(p_academy_id,mail,trim(p_display_name),p_role,auth.uid()) returning * into invitation;
  insert into commercial.audit_events(academy_id,actor_id,action,entity,entity_key)
  values(p_academy_id,auth.uid(),'INVITE_CREATED','staff_invitations',jsonb_build_object('id',invitation.id));
  return query select invitation.id,invitation.token,invitation.expires_at;
end $$;

create function commercial.list_staff_invitations(p_academy_id uuid)
returns table(id uuid,email text,display_name text,role text,expires_at timestamptz,created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
  if not commercial_private.has_role(p_academy_id,array['owner']) then
    raise exception '원장만 초대 목록을 볼 수 있습니다.' using errcode='42501';
  end if;
  return query select i.id,i.email,i.display_name,i.role,i.expires_at,i.created_at
  from commercial_private.staff_invitations i where i.academy_id=p_academy_id
  and i.revoked_at is null and i.accepted_at is null and i.expires_at>now() order by i.created_at desc;
end $$;

create function commercial.revoke_staff_invitation(p_academy_id uuid,p_invitation_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform 1 from commercial.academies where id=p_academy_id for update;
  if not commercial_private.has_role(p_academy_id,array['owner']) then
    raise exception '원장만 초대를 취소할 수 있습니다.' using errcode='42501';
  end if;
  update commercial_private.staff_invitations set revoked_at=now()
  where id=p_invitation_id and academy_id=p_academy_id and accepted_at is null and revoked_at is null;
  if found then
    insert into commercial.audit_events(academy_id,actor_id,action,entity,entity_key)
    values(p_academy_id,auth.uid(),'INVITE_REVOKED','staff_invitations',jsonb_build_object('id',p_invitation_id));
  end if;
end $$;

create function commercial.accept_staff_invitation(p_token uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare invitation commercial_private.staff_invitations; aid uuid; mail text; confirmed timestamptz;
begin
  if auth.uid() is null then raise exception '로그인이 필요합니다.' using errcode='42501'; end if;
  select lower(email),email_confirmed_at into mail,confirmed from auth.users where id=auth.uid();
  if confirmed is null then raise exception '초대받은 이메일의 인증이 필요합니다.' using errcode='42501'; end if;
  select academy_id into aid from commercial_private.staff_invitations where token=p_token and email=mail;
  if aid is null then raise exception '유효하지 않은 초대이거나 초대받은 이메일과 다릅니다.' using errcode='42501'; end if;
  perform 1 from commercial.academies where id=aid and active for update;
  if not found then raise exception '이용할 수 없는 학원입니다.' using errcode='42501'; end if;
  select * into invitation from commercial_private.staff_invitations where token=p_token for update;
  if invitation.revoked_at is not null or invitation.accepted_at is not null or invitation.expires_at<=now()
    or not commercial_private.has_role_for_inviter(invitation.academy_id,invitation.created_by) then
    raise exception '취소되었거나 만료된 초대입니다.' using errcode='42501';
  end if;
  if exists(select 1 from commercial.memberships where academy_id=aid and user_id=auth.uid()) then
    raise exception '이미 등록된 계정입니다. 원장에게 권한 변경을 요청해 주세요.' using errcode='23514';
  end if;
  insert into commercial.memberships(academy_id,user_id,role,display_name)
  values(aid,auth.uid(),invitation.role,invitation.display_name);
  update commercial_private.staff_invitations set accepted_at=now() where id=invitation.id;
  return aid;
end $$;

create function commercial_private.has_role_for_inviter(p_academy_id uuid,p_user_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from commercial.memberships where academy_id=p_academy_id
    and user_id=p_user_id and role='owner' and active)
$$;

revoke execute on all functions in schema commercial_private from public,anon;
revoke execute on function commercial_private.has_role_for_inviter(uuid,uuid) from authenticated;
revoke execute on function commercial.my_academies(),commercial.create_my_academy(text,text),
  commercial.staff_directory(uuid),commercial.create_staff_invitation(uuid,text,text,text),
  commercial.list_staff_invitations(uuid),commercial.revoke_staff_invitation(uuid,uuid),
  commercial.accept_staff_invitation(uuid) from public,anon;
grant execute on function commercial.my_academies(),commercial.create_my_academy(text,text),
  commercial.staff_directory(uuid),commercial.create_staff_invitation(uuid,text,text,text),
  commercial.list_staff_invitations(uuid),commercial.revoke_staff_invitation(uuid,uuid),
  commercial.accept_staff_invitation(uuid) to authenticated;
commit;
