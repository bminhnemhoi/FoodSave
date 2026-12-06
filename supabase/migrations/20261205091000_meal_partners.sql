create table private.meal_applications (
  id uuid primary key default gen_random_uuid(), kind public.org_kind not null,
  name text not null check(length(name) between 2 and 160),
  email text not null check(length(email)<=254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  status text not null default 'pending' check(status in ('pending','approved','rejected','claimed')),
  reason text, reviewer uuid references public.profiles, reviewed timestamptz, created timestamptz not null default now()
);
create unique index meal_application_open on private.meal_applications(email,kind) where status in ('pending','approved');
revoke all on private.meal_applications from public,anon,authenticated;

create function public.meal_apply(kind public.org_kind,name text,email text) returns void language sql security definer set search_path='' as $$
 insert into private.meal_applications(kind,name,email) values($1,trim($2),lower(trim($3))) on conflict do nothing
$$;
revoke all on function public.meal_apply(public.org_kind,text,text) from public,anon,authenticated;
grant execute on function public.meal_apply(public.org_kind,text,text) to service_role;

create function public.meal_applications() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(a) order by a.created desc),'[]') from private.meal_applications a
 where private.is_admin() or (auth.uid() is not null and a.email=(select lower(u.email) from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null))
$$;
revoke all on function public.meal_applications() from public,anon;
grant execute on function public.meal_applications() to authenticated;

create function public.meal_review_partner(application uuid,decision text,reason text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.is_admin() or decision not in ('approved','rejected') or (decision='rejected' and nullif(trim(reason),'') is null) then raise exception 'Không thể duyệt hồ sơ.';end if;
 update private.meal_applications a set status=decision,reason=$3,reviewer=auth.uid(),reviewed=now() where a.id=application and a.status='pending' and a.email is distinct from (select lower(email) from auth.users where id=auth.uid());
 if not found then raise exception 'Hồ sơ không thể xử lý.';end if;
 insert into private.meal_audit(actor,action,target) values(auth.uid(),'partner.'||decision,application::text);
end $$;
create function public.meal_claim_partner(application uuid) returns void language plpgsql security definer set search_path='' as $$
declare a private.meal_applications; org uuid:=gen_random_uuid();u uuid:=auth.uid();
begin
 select * into strict a from private.meal_applications r where r.id=application and r.status='approved' and r.email=(select lower(email) from auth.users where id=u and email_confirmed_at is not null) for update;
 insert into public.organizations(id,kind,name,slug,subtype,status,submitted_at,reviewed_by,reviewed_at,created_by)
 values(org,a.kind,a.name,'partner-'||org,'other','approved',a.created,a.reviewer,a.reviewed,u);
 insert into public.org_members(org_id,user_id,role,status,joined_at) values(org,u,'owner','active',now());
 insert into public.org_sensitive(org_id) values(org);
 update private.meal_applications set status='claimed' where id=a.id;
 insert into private.meal_audit(actor,action,target) values(u,'partner.claim',org::text);
end $$;
revoke all on function public.meal_review_partner(uuid,text,text), public.meal_claim_partner(uuid) from public,anon;
grant execute on function public.meal_review_partner(uuid,text,text), public.meal_claim_partner(uuid) to authenticated;

-- Funds move once per client operation, including retries after a lost response.
create table private.meal_operations(uid uuid, op uuid, payload jsonb not null, result jsonb not null, primary key(uid,op));
revoke all on private.meal_operations from public,anon,authenticated;
alter function public.meal_action(text,jsonb) set schema private;
revoke all on function private.meal_action(text,jsonb) from public,anon,authenticated;
create function public.meal_action(action text,p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
<<cmd>>
declare uid uuid:=auth.uid(); op uuid:=(p->>'op')::uuid; payload jsonb:=jsonb_build_array(action,p-'op'); prior private.meal_operations; answer jsonb;
begin
 if uid is null then raise exception 'Cần đăng nhập.';end if;
 if op is null then raise exception 'Thiếu mã thao tác.';end if;
 perform pg_advisory_xact_lock(652026);
 select * into prior from private.meal_operations x where x.uid=cmd.uid and x.op=cmd.op;
 if found then
  if prior.payload<>payload then raise exception 'Mã thao tác đã dùng.';end if;
  return prior.result;
 end if;
 answer:=private.meal_action(action,p-'op');
 insert into private.meal_operations values(uid,op,payload,answer);
 return answer;
end $$;
revoke all on function public.meal_action(text,jsonb) from public,anon;
grant execute on function public.meal_action(text,jsonb) to authenticated;
create unique index meal_payout_sent_ref on private.meal_payouts(reference) where status='sent';
