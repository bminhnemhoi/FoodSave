-- Preserve existing orders and ledgers. Record exceptions against the incoming payment.
create table private.meal_payment_refunds (
  payment_id bigint primary key references private.meal_payments(id),
  bank_reference text not null check (length(bank_reference) between 1 and 120),
  actor uuid not null,
  recorded_at timestamptz not null default now()
);
create unique index meal_refund_bank_reference on private.meal_payment_refunds (lower(bank_reference));
revoke all on private.meal_payment_refunds from public, anon, authenticated;

alter table private.meal_payouts
  add column approved_at timestamptz,
  add column approved_by uuid,
  add column resolved_at timestamptz;
alter table private.meal_orders add column delivered_at timestamptz;
update private.meal_orders o set delivered_at=l.at
from private.meal_ledger l where l.order_id=o.id and l.kind='delivery';

-- A catalogue seed without orders must not prevent the existing demo reset.
-- Order and finance foreign keys continue to protect data linked to transactions.
create function private.meal_remove_unused_demo_catalogue() returns trigger
language plpgsql set search_path='' as $$
begin
  delete from private.meals m where m.org=old.id
    and not exists(select from private.meal_orders o where o.meal=m.id)
    and not exists(select from private.meal_ledger l where l.org=m.org)
    and not exists(select from private.meal_payouts w where w.org=m.org);
  return old;
end $$;
revoke all on function private.meal_remove_unused_demo_catalogue() from public, anon, authenticated;
create trigger meal_remove_unused_demo_catalogue before delete on public.organizations
for each row when (old.is_demo) execute function private.meal_remove_unused_demo_catalogue();

create function private.meal_payout_deadline(started_at timestamptz) returns timestamptz
language plpgsql immutable set search_path = '' as $$
declare local_start timestamp := started_at at time zone 'Asia/Ho_Chi_Minh';
declare local_deadline timestamp;
begin
  while extract(isodow from local_start) > 5 loop
    local_start := date_trunc('day', local_start) + interval '1 day';
  end loop;
  local_deadline := local_start + interval '24 hours';
  while extract(isodow from local_deadline) > 5 loop
    local_deadline := local_deadline + interval '1 day';
  end loop;
  return local_deadline at time zone 'Asia/Ho_Chi_Minh';
end $$;
revoke all on function private.meal_payout_deadline(timestamptz) from public, anon, authenticated;

create or replace function private.meal_tick() returns void
language plpgsql set search_path=private,pg_catalog as $$
begin
 with gone as(
  update meal_orders set status='expired' where status='pending' and expires<=now() returning meal,qty
 ), sums as(select meal,sum(qty) qty from gone group by meal)
 update meals m set stock=m.stock+s.qty from sums s where m.id=s.meal;
 with missed as(
  update meal_orders o set status='overdue' from meals m
  where o.meal=m.id and o.status='ready' and
   (m.ends<=now() or (o.person is not null and o.day < (now() at time zone 'Asia/Ho_Chi_Minh')::date))
  returning o.meal,o.qty,o.person
 ), sums as(select meal,sum(qty) qty from missed where person is not null group by meal)
 update meals m set stock=m.stock+s.qty, aid=m.aid+s.qty from sums s where m.id=s.meal and m.ends>now();
end $$;

create or replace function private.meal_remind() returns void language sql set search_path='' as $$
 insert into private.meal_notifications(uid,topic,source,message)
 select o.uid,'pickup',o.id,'Sắp hết giờ nhận: '||m.name
 from private.meal_orders o join private.meals m on m.id=o.meal
 cross join lateral (
  select case when o.person is null then m.ends
   else least(m.ends,(o.day+1)::timestamp at time zone 'Asia/Ho_Chi_Minh') end as deadline
 ) pickup
 where o.status='ready' and pickup.deadline>now() and pickup.deadline<=now()+interval '15 minutes'
 and not exists(select from private.meal_profiles p where p.uid=o.uid and p.prefs->>'pickup'='false')
 on conflict do nothing
$$;

create or replace function private.meal_match(pid bigint,oid uuid) returns void language plpgsql set search_path=private,pg_catalog as $$
declare o meal_orders; p meal_payments;
begin
 select * into strict o from meal_orders where id=oid for update;
 select * into strict p from meal_payments where id=pid for update;
 if p.matched is not null or exists(select from meal_payment_refunds r where r.payment_id=p.id) or o.status<>'pending' or o.expires<=now() or p.amount<>o.total+o.gift then raise exception 'Số tiền, thời hạn hoặc trạng thái đơn không khớp.';end if;
 if p.ref <> o.payref and exists(select from meal_orders known where known.payref=p.ref) then
  raise exception 'Giao dịch tham chiếu một đơn khác. Kiểm tra trước khi hoàn tiền.';
 end if;
 update meal_orders set status=case when meal is null then 'done' else 'ready' end where id=oid;
 update meal_payments set matched=oid where id=pid;
 if o.gift>0 then insert into meal_ledger(kind,amount,order_id) values(case when o.meal is null then 'direct' else 'roundup' end,o.gift,oid);end if;
end $$;

create or replace function private.meal_action(action text,p jsonb) returns jsonb language plpgsql security definer set search_path=private,pg_catalog as $$
<<market>>
declare u uuid:=auth.uid(); org uuid:=(p->>'org')::uuid; ident uuid:=(p->>'id')::uuid; m meals; o meal_orders; h meal_people; w meal_payouts; payment meal_payments; c meal_config; profile meal_profiles; qty int; amount bigint; gift int; balance bigint; pickup_start timestamptz; pickup_end timestamptz; result jsonb:='{}'; reason text:=nullif(trim(p->>'reason'),'');
begin
 if u is null then raise exception 'Cần đăng nhập.';end if;
 perform pg_advisory_xact_lock(652026);perform meal_tick();
 select * into strict c from meal_config;
 insert into meal_profiles(uid) values(u) on conflict do nothing;
 select * into profile from meal_profiles where uid=u;
 if action in ('publish','edit','close','account','withdraw','deliver','check') and not meal_member(org,'store',action in ('account','withdraw')) then raise exception 'Quán chưa được cấp quyền.';end if;
 if action in ('refer','resubmit_referral','renew','revoke') and not meal_member(org,'charity') then raise exception 'Cần quyền tổ chức.';end if;
 if action in ('approve','return','config','match','approve_payout','payout','refund','refund_transfer') and not private.is_admin() then raise exception 'Cần quyền Admin và MFA.';end if;
 case action
 when 'profile' then
 if coalesce(p->>'mode','') not in ('buyer','support') or (p->>'mode'='support' and not exists(select from meal_people where holder=u and status='active' and until>now())) then raise exception 'Cần mã hợp lệ.';end if;
 update meal_profiles set mode=p->>'mode',display_name=left(p->>'name',120),prefs=coalesce(p->'prefs',prefs) where uid=u;
 when 'activate' then
 if profile.locked>now() then raise exception 'Tạm khóa 5 phút.';end if;
 select * into h from meal_people where code::text=lower(trim(p->>'code')) and status='active' and until>now() and (holder is null or holder=u);
 if h.id is null then update meal_profiles set attempts=case when attempts>=4 then 0 else attempts+1 end, locked=case when attempts>=4 then now()+interval '5 minutes' end where uid=u;return '{"error":"Mã không hợp lệ."}';end if;
 update meal_people set holder=u where id=h.id;update meal_profiles set mode='support',attempts=0,locked=null where uid=u;
 when 'publish' then
 if coalesce(trim(p->>'name'),'')='' or coalesce(trim(p->>'address'),'')='' or (p->>'ends')::timestamptz<=now() then raise exception 'Kiểm tra tên món, địa chỉ và giờ nhận.';end if;
 insert into meals(org,name,category,description,allergy,photo,address,lat,lng,original,cost,price,stock,aid,starts,ends)
 values(org,left(p->>'name',160),p->>'category',left(p->>'description',2000),left(p->>'allergy',500),p->>'photo',left(p->>'address',300),(p->>'lat')::numeric,(p->>'lng')::numeric,(p->>'original')::int,(p->>'cost')::int,greatest((p->>'cost')::int,round((p->>'original')::numeric*c.ratio/100)),(p->>'stock')::int,(p->>'aid')::int,(p->>'starts')::timestamptz,(p->>'ends')::timestamptz);
 when 'edit','close' then
 select * into strict m from meals where id=ident;
 if m.org<>org then raise exception 'Sai quán.';end if;
 if action='close' then update meals set closed=true where id=ident;
 else
  pickup_start := coalesce((p->>'starts')::timestamptz,m.starts);
  pickup_end := (p->>'ends')::timestamptz;
  if pickup_start >= pickup_end or pickup_end <= now() then raise exception 'Kiểm tra khung giờ nhận.'; end if;
  if (pickup_start <> m.starts or pickup_end < m.ends)
   and exists(select from meal_orders where meal=ident and status in ('ready','pending')) then
   raise exception 'Suất có đơn đang chờ. Chỉ có thể kéo dài giờ kết thúc.';
  end if;
  update meals set stock=(p->>'stock')::int, aid=(p->>'aid')::int, starts=pickup_start, ends=pickup_end where id=ident;
 end if;
 when 'order','donate' then
 if action='donate' then
 gift=(p->>'amount')::int;if gift is null or gift<1000 then raise exception 'Khoản góp tối thiểu 1.000 đ.';end if;
 insert into meal_orders(uid,qty,total,gift,cost,fee,status,expires) values(u,1,0,gift,0,0,'pending',now()+make_interval(mins=>c.hold)) returning * into o;
 else
 select * into strict m from meals where id=ident and not closed and ends>now();
 if not exists(select from public.organizations g where g.id=m.org and g.status='approved' and not g.is_paused) then raise exception 'Quán đã tạm dừng.';end if;
 qty=(p->>'qty')::int;
 if p ? 'price' and (p->>'price')::int is distinct from m.price then raise exception 'Giá suất đã thay đổi. Vui lòng kiểm tra lại.'; end if;
 if coalesce((p->>'support')::boolean,false) then
 if profile.mode is distinct from 'support' then raise exception 'Chọn chế độ nhận hỗ trợ trước.'; end if;
 if (m.starts at time zone 'Asia/Ho_Chi_Minh')::date > (now() at time zone 'Asia/Ho_Chi_Minh')::date then
  raise exception 'Suất này chưa mở nhận trong ngày hôm nay.';
 end if;
 select * into strict h from meal_people where holder=u and status='active' and until>now();
 select coalesce(sum(l.amount),0) into balance from meal_ledger l where l.org is null;
 if m.aid<1 or balance-(select coalesce(sum(cost),0) from meal_orders where person is not null and status='ready')<m.cost then raise exception 'Hết suất treo hoặc ngân sách quỹ.';end if;
 if exists(select from meal_orders x where x.uid=u and x.person is not null and x.day=(now() at time zone 'Asia/Ho_Chi_Minh')::date) then raise exception 'Đã có suất trong ngày.';end if;
 insert into meal_orders(uid,meal,person,qty,total,gift,cost,fee,status,expires) values(u,m.id,h.id,1,0,0,m.cost,0,'ready',m.ends) returning * into o;
 update meals set stock=stock-1,aid=aid-1 where id=m.id;
 else
 if qty is null or qty<1 or qty>m.stock-m.aid then raise exception 'Không đủ suất bán.';end if;
 if profile.mode is distinct from 'buyer' then raise exception 'Chọn chế độ người mua trước.'; end if;
 amount=m.price::bigint*qty;gift=case when p->>'gift'='true' then 1000 else 0 end;
 insert into meal_orders(uid,meal,qty,total,gift,cost,fee,status,expires) values(u,m.id,qty,amount,gift,m.cost,round(m.price::numeric*c.fee/100)*qty,'pending',least(m.ends,now()+make_interval(mins=>c.hold))) returning * into o;
 update meals set stock=stock-qty where id=m.id;end if;end if;
 result=jsonb_build_object('id',o.id);
 when 'cancel' then
 update meal_orders set status='cancelled' where id=ident and uid=u and status='pending' returning * into strict o;update meals set stock=stock+o.qty where id=o.meal;
 when 'preview_delivery' then
 if not meal_member(org,'store') then raise exception 'Quán chưa được cấp quyền.'; end if;
 select q.* into strict o from meal_orders q join meals dish on dish.id=q.meal
 where q.pickup::text=lower(trim(p->>'code')) and q.status='ready' and dish.org=market.org
   and now() between dish.starts and dish.ends;
 return jsonb_build_object('id',o.id,'name',(select name from meals where id=o.meal),'qty',o.qty,'support',o.person is not null);
 when 'deliver' then
 select * into strict o from meal_orders where pickup::text=lower(trim(p->>'code')) and status='ready';select * into strict m from meals where id=o.meal;
 if (ident is not null and ident <> o.id) or m.org<>org or now() not between m.starts and m.ends then raise exception 'Mã không hợp lệ.';end if;
 if o.person is not null then insert into meal_ledger(kind,amount,order_id) values('support',-o.cost,o.id);end if;
 insert into meal_ledger(kind,amount,org,order_id) values('delivery',case when o.person is null then o.total-o.fee else o.cost end,org,o.id);
 update meal_orders set status='done', delivered_at=now() where id=o.id;
 when 'check' then return jsonb_build_object('valid',exists(select from meal_people where code::text=lower(trim(p->>'code')) and status='active' and until>now()));
 when 'refer' then
 if p->>'confirmed' is distinct from 'true' or coalesce(trim(p->>'alias'),'')='' or coalesce(trim(p->>'area'),'')='' then raise exception 'Thiếu thông tin giới thiệu.';end if;
 insert into meal_people(org,alias,area) values(org,left(p->>'alias',80),left(p->>'area',120));
 when 'resubmit_referral' then
 if p->>'confirmed' is distinct from 'true' or coalesce(trim(p->>'alias'),'')='' or coalesce(trim(p->>'area'),'')='' then raise exception 'Thiếu thông tin giới thiệu.'; end if;
 update meal_people set alias=left(trim(p->>'alias'),80), area=left(trim(p->>'area'),120), status='pending', reason=null
 where id=ident and meal_people.org=market.org and status='returned';
 if not found then raise exception 'Hồ sơ không thể gửi lại.'; end if;
 when 'approve','return','renew','revoke' then
 select * into strict h from meal_people where id=ident;
 if action in ('renew','revoke') and h.org<>org then raise exception 'Sai tổ chức.';end if;
 if action in ('approve','return') and h.status<>'pending' or action in ('renew','revoke') and h.status<>'active' then raise exception 'Trạng thái mã đã đổi.';end if;
 if (action='return' or (action='revoke' and p->>'reason_kind'='other')) and reason is null then raise exception 'Cần lý do.';end if;
 if action='revoke' then
  if coalesce(p->>'reason_kind','') not in ('ineligible','requested','exposed','other') then raise exception 'Chọn lý do thu hồi.'; end if;
  reason := case p->>'reason_kind' when 'ineligible' then 'Không còn thuộc diện hỗ trợ'
   when 'requested' then 'Người nhận đề nghị' when 'exposed' then 'Mã bị lộ' else 'Khác: ' || left(reason,200) end;
 end if;
 update meal_people set status=case action when 'return' then 'returned' when 'revoke' then 'revoked' else 'active' end,
 until=case when action in ('approve','renew') then greatest(now(),until)+make_interval(months=>c.months) else until end,reason=market.reason where id=ident;
 when 'account' then
 if coalesce(trim(p->>'bank'),'')='' or coalesce(p->>'account','')!~'^[0-9]{4,32}$' or coalesce(trim(p->>'holder'),'')='' then raise exception 'Kiểm tra tài khoản ngân hàng.';end if;
 insert into meal_accounts values(org,p->>'bank',p->>'account',p->>'holder') on conflict on constraint meal_accounts_pkey do update set bank=excluded.bank,account=excluded.account,holder=excluded.holder;
 when 'withdraw' then
 amount=(p->>'amount')::bigint;select coalesce(sum(l.amount),0) into balance from meal_ledger l where l.org=market.org;
 if amount<c.minimum or amount>balance then raise exception 'Kiểm tra số dư và mức rút tối thiểu.';end if;
 insert into meal_payouts(org,amount,destination,deadline)
 select a.org,amount,to_jsonb(a)-'org',meal_payout_deadline(now()) from meal_accounts a where a.org=market.org;
 if not found then raise exception 'Chưa lưu tài khoản ngân hàng.';end if;
 insert into meal_ledger(kind,amount,org) values('withdraw',-amount,org);
 when 'approve_payout' then
 update meal_payouts set approved_at=now(), approved_by=u
 where id=ident and status='pending' and approved_at is null;
 if not found then raise exception 'Yêu cầu đã được xử lý hoặc duyệt.'; end if;
 when 'payout' then
 if reason is null or length(reason)>120 or coalesce(p->>'result','') not in ('sent','rejected') then raise exception 'Thiếu mã giao dịch hoặc lý do.';end if;
 if p->>'result'='sent' and (
  exists(select from meal_payment_refunds r where lower(r.bank_reference)=lower(reason)) or
  exists(select from meal_payouts q where q.status='sent' and lower(btrim(q.reference))=lower(reason))
 ) then raise exception 'Mã giao dịch ngân hàng đã được ghi nhận.'; end if;
 update meal_payouts set status=p->>'result',reference=reason,resolved_at=now()
 where id=ident and status='pending' and (p->>'result'='rejected' or approved_at is not null)
 returning * into strict w;
 if w.status='rejected' then insert into meal_ledger(kind,amount,org) values('release',w.amount,w.org);end if;
 when 'refund','refund_transfer' then
 if reason is null or length(reason)>120 then raise exception 'Nhập mã giao dịch hoàn tiền.';end if;
 if exists(select from meal_payouts q where q.status='sent' and lower(btrim(q.reference))=lower(reason)) then
  raise exception 'Mã giao dịch ngân hàng đã được ghi nhận.';
 end if;
 select * into strict payment from meal_payments t
 where (action='refund' and t.matched=ident)
    or (action='refund_transfer' and t.id=(p->>'payment')::bigint and t.matched is null)
 for update;
 if action='refund' then
  update meal_orders set status='refunded' where id=ident and person is null and meal is not null and status in ('ready','overdue') returning * into strict o;
  if o.gift>0 then insert into meal_ledger(kind,amount,order_id) values('refund',-o.gift,o.id);end if;
  if now()<(select ends from meals where id=o.meal) then update meals set stock=stock+o.qty where id=o.meal;end if;
 end if;
 insert into meal_payment_refunds(payment_id,bank_reference,actor) values(payment.id,reason,u);
 when 'match' then
 select * into strict payment from meal_payments where id=(p->>'payment')::bigint;
 perform meal_match(payment.id,ident);
 when 'config' then update meal_config set fee=(p->>'fee')::int,ratio=(p->>'ratio')::int,minimum=(p->>'minimum')::int,hold=(p->>'hold')::int,months=(p->>'months')::int;
 else raise exception 'Thao tác không hợp lệ.';end case;
 insert into meal_audit(actor,action,target) values(u,action,concat_ws(' ',coalesce(ident,o.id,org)::text,payment.id::text,reason));
 return result;
end $$;

create or replace function public.meal_dashboard() returns jsonb language sql stable security definer set search_path=private,pg_catalog as $$
with ctx as (select auth.uid() u,private.is_admin() admin),
shops as (select o.id,o.kind,o.name,meal_member(o.id,o.kind::text,true) manager from public.organizations o where meal_member(o.id,o.kind::text)),
catalog as (select m.*,g.name shop from meals m join public.organizations g on m.org=g.id where g.status='approved' and not g.is_paused),
visible_orders as (select o.*,m.name,m.starts,m.ends,m.org,g.name shop from meal_orders o left join meals m on o.meal=m.id left join public.organizations g on g.id=m.org,ctx where o.uid=u or admin or m.org in(select id from shops where kind='store'))
select jsonb_build_object(
 'uid',u,'admin',admin,
 'admin_mfa_required',not admin and exists(select from public.profiles p where p.id=u and p.platform_role='admin' and p.deleted_at is null),
 'orgs',coalesce((select jsonb_agg(to_jsonb(s)) from shops s),'[]'),
 'profile',(select (to_jsonb(p)-'uid'-'locked'-'attempts')||jsonb_build_object('locked_until',p.locked) from meal_profiles p where uid=u),
 'support',(select jsonb_build_object('until',until,'status',status) from meal_people where holder=u),
 'config',(select to_jsonb(c)-'id' from meal_config c),
 'meals',coalesce((select jsonb_agg((to_jsonb(m)-'cost')||case when m.org in(select id from shops where kind='store') then jsonb_build_object('cost',m.cost) else '{}' end order by created desc) from catalog m where (not closed and ends>now() and stock>0) or m.org in(select id from shops where kind='store') or exists(select from meal_orders o where o.uid=u and o.meal=m.id)),'[]'),
 'orders',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'meal',o.meal,'own',o.uid=u,'name',o.name,'shop',o.shop,'org',o.org,'qty',o.qty,'total',o.total,'gift',o.gift,'fee',o.fee,'support',o.person is not null,'status',o.status,'day',o.day,'expires',o.expires,'starts',o.starts,'ends',o.ends,'delivered_at',o.delivered_at,'payref',case when o.uid=u or admin then payref end,'pickup',case when o.uid=u and o.status='ready' then pickup end) order by o.created desc) from visible_orders o),'[]'),
 'people',coalesce((select jsonb_agg((to_jsonb(h)-'holder'-'code')||jsonb_build_object('code',case when status='active' then code end,'received',(select count(*) from meal_orders o where o.person=h.id and o.status='done'))) from meal_people h where admin or h.org in(select id from shops where kind='charity')),'[]'),
 'fund',(select coalesce(sum(amount),0) from meal_ledger where org is null),
 'served',(select count(*) from meal_orders where person is not null and status='done'),
 'ledger',coalesce((select jsonb_agg(to_jsonb(l) order by at desc) from meal_ledger l where admin or l.org in(select id from shops where kind='store' and manager)),'[]'),
 'payouts',coalesce((select jsonb_agg((case when admin then to_jsonb(w) else to_jsonb(w)-'approved_by' end) order by created desc) from meal_payouts w where admin or w.org in(select id from shops where kind='store' and manager)),'[]'),
 'accounts',coalesce((select jsonb_agg(to_jsonb(a)) from meal_accounts a where a.org in(select id from shops where manager)),'[]'),
 'payments',coalesce((select jsonb_agg(to_jsonb(p)||jsonb_build_object(
  'refund_reference',r.bank_reference,
  'resolution', case when r.payment_id is not null or (p.matched is not null and linked.status='refunded') then 'refunded'
   when p.matched is not null then 'matched'
   when linked.id is null then 'unknown_reference'
   when linked.status in ('expired','cancelled') or (linked.status='pending' and linked.expires<=now()) then 'late'
   when linked.status<>'pending' then 'already_paid'
   when p.amount<>linked.total+linked.gift then 'wrong_amount'
   else 'unmatched' end) order by p.at desc)
  from meal_payments p left join meal_payment_refunds r on r.payment_id=p.id
  left join meal_orders linked on linked.id=p.matched or (p.matched is null and linked.payref=p.ref) where admin),'[]'),
 'audit',coalesce((select jsonb_agg(to_jsonb(a) order by id desc) from (select * from meal_audit where admin order by id desc limit 200) a),'[]')
) from ctx
$$;
