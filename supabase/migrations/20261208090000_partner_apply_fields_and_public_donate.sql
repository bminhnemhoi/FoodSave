-- Bổ sung trường thẩm định hồ sơ đối tác & hỗ trợ góp Quỹ Suất treo trực tiếp (kể cả khách chưa đăng nhập)

-- 1. Mở rộng thông tin hồ sơ đăng ký đối tác (Quán ăn / Tổ chức từ thiện)
alter table private.meal_applications
  add column if not exists phone text not null default '',
  add column if not exists address text not null default '',
  add column if not exists note text not null default '';

drop function if exists public.meal_apply(public.org_kind, text, text);
create or replace function public.meal_apply(
  kind public.org_kind,
  name text,
  email text,
  phone text default '',
  address text default '',
  note text default ''
) returns void
language sql
security definer
set search_path = ''
as $$
  insert into private.meal_applications(kind, name, email, phone, address, note)
  values(
    $1,
    left(trim($2), 160),
    lower(trim($3)),
    left(trim(coalesce($4, '')), 30),
    left(trim(coalesce($5, '')), 300),
    left(trim(coalesce($6, '')), 500)
  )
  on conflict do nothing
$$;
revoke all on function public.meal_apply(public.org_kind, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.meal_apply(public.org_kind, text, text, text, text, text) to service_role;

-- 2. Cho phép đơn góp Quỹ Suất treo trực tiếp (meal is null) không bắt buộc đăng nhập (uid nullable)
alter table private.meal_orders alter column uid drop not null;
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'meal_orders_uid_required_for_meals'
      and conrelid = 'private.meal_orders'::regclass
  ) then
    alter table private.meal_orders
      add constraint meal_orders_uid_required_for_meals check (meal is null or uid is not null);
  end if;
end $$;

-- Bảo vệ trigger thông báo khi khoản góp quỹ đến từ khách vãng lai (new.uid is null)
create or replace function private.meal_notify() returns trigger language plpgsql security definer set search_path='' as $$
declare topic text; dish text;
begin
  if tg_table_name='meals' then
    insert into private.meal_notifications(uid,topic,source,message)
      select p.uid,'new',new.id,'Có suất mới: '||new.name from private.meal_profiles p
      where coalesce((p.prefs->>'new')::boolean,true) and (case when p.mode='support' then new.aid>0 else new.stock>new.aid end)
      on conflict do nothing;
  elsif new.uid is not null and (new.status in ('ready','expired') or (new.status='done' and new.meal is null)) then
    if tg_op='UPDATE' and new.status=old.status then return new;end if;
    topic:=case when new.status='expired' then 'expired' else 'placed' end;
    select m.name into dish from private.meals m where m.id=new.meal;
    insert into private.meal_notifications(uid,topic,source,message)
      select new.uid,topic,new.id,case when topic='expired' then 'Hết thời gian thanh toán: ' when new.meal is null then 'Đã nhận khoản góp: ' else 'Đặt suất thành công: ' end||coalesce(dish,'Quỹ Suất treo')
      where not exists(select from private.meal_profiles p where p.uid=new.uid and p.prefs->>topic='false')
      on conflict do nothing;
  end if;
  return new;
end $$;

-- 3. RPC tạo khoản góp Quỹ Suất treo trực tiếp (service_role qua API route) trả về mã payref FS... khớp SePay
create or replace function public.meal_public_donate(
  p_amount int,
  p_uid uuid default null
) returns jsonb
language plpgsql
security definer
set search_path = private, pg_catalog
as $$
declare
  c meal_config;
  o meal_orders;
begin
  if p_amount is null or p_amount < 10000 or p_amount > 500000000 then
    raise exception 'Số tiền góp quỹ phải từ 10.000 đ đến 500.000.000 đ.';
  end if;
  select * into strict c from meal_config;
  insert into meal_orders(uid, qty, total, gift, cost, fee, status, expires)
  values(p_uid, 1, 0, p_amount, 0, 0, 'pending', now() + make_interval(mins => greatest(c.hold, 15)))
  returning * into o;
  return jsonb_build_object(
    'id', o.id,
    'payref', o.payref,
    'amount', o.gift,
    'expires', o.expires
  );
end $$;
revoke all on function public.meal_public_donate(int, uuid) from public, anon, authenticated;
grant execute on function public.meal_public_donate(int, uuid) to service_role;
