-- All public market data crosses the projection below. Costs, pickup tokens,
-- referral identities and payout accounts are never public table grants.
create table private.meal_config (
 id boolean primary key default true check(id), fee int not null check(fee between 0 and 100), ratio int not null check(ratio between 1 and 100),
 minimum int not null check(minimum>0), hold int not null check(hold between 1 and 1440), months int not null check(months between 1 and 24)
);
insert into private.meal_config values(true,10,50,10000,10,3);
create table private.meals (
 id uuid primary key default gen_random_uuid(), org uuid not null references public.organizations, name text not null, category text not null,
 description text not null, allergy text not null, photo text not null, address text not null, lat numeric check(lat between -90 and 90), lng numeric check(lng between -180 and 180),
 original int not null check(original>0), cost int not null check(cost>=0), price int not null check(price>=cost), stock int not null check(stock>=0), aid int not null check(aid between 0 and stock),
 starts timestamptz not null, ends timestamptz not null check(ends>starts), closed boolean not null default false, created timestamptz not null default now()
);
create table private.meal_people (
 id uuid primary key default gen_random_uuid(), org uuid not null references public.organizations, alias text not null, area text not null, status text not null default 'pending',
 code uuid unique default gen_random_uuid(), until timestamptz, holder uuid unique references auth.users, reason text
);
create table private.meal_profiles(uid uuid primary key references auth.users, mode text, attempts int default 0, locked timestamptz, prefs jsonb not null default '{}',display_name text);
create table private.meal_orders (
 id uuid primary key default gen_random_uuid(), payref text unique not null default ('FS'||upper(replace(gen_random_uuid()::text,'-',''))),
 pickup uuid unique not null default gen_random_uuid(), uid uuid not null references auth.users, meal uuid references private.meals,
 person uuid references private.meal_people, qty int not null check(qty>0), total bigint not null, gift bigint not null, cost int not null, fee bigint not null,
 status text not null, expires timestamptz not null, day date not null default ((now() at time zone 'Asia/Ho_Chi_Minh')::date), created timestamptz default now()
);
create unique index meal_daily_support on private.meal_orders(person,day) where person is not null;
create table private.meal_ledger(id bigint generated always as identity primary key, at timestamptz default now(), kind text not null, amount bigint not null, org uuid references public.organizations, order_id uuid references private.meal_orders);
create table private.meal_payments(id bigint primary key, amount bigint not null, ref text not null, bank_ref text, matched uuid unique references private.meal_orders, at timestamptz default now());
create table private.meal_accounts(org uuid primary key references public.organizations, bank text not null, account text not null, holder text not null);
create table private.meal_payouts(id uuid primary key default gen_random_uuid(), org uuid not null references public.organizations, amount bigint not null check(amount>0), destination jsonb not null, status text default 'pending', reference text, created timestamptz default now(), deadline timestamptz not null);
create table private.meal_audit(id bigint generated always as identity primary key, actor uuid, action text not null, target text, at timestamptz default now());
revoke all on private.meals,private.meal_people,private.meal_profiles,private.meal_orders,private.meal_ledger,private.meal_payments,private.meal_accounts,private.meal_payouts,private.meal_config,private.meal_audit from public,anon,authenticated;

create function private.meal_member(org uuid,kind text,manager boolean default false) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.organizations o join public.org_members m on m.org_id=o.id where o.id=$1 and o.kind::text=$2 and o.status='approved' and not o.is_paused and m.user_id=auth.uid() and m.status='active' and (m.role in ('manager','owner') or (not $3 and m.role='staff')) and m.site_ids is null)
$$;
create function private.meal_tick() returns void language plpgsql set search_path=private,pg_catalog as $$
begin
 with gone as(update meal_orders set status='expired' where status='pending' and expires<=now() returning meal,qty),
 sums as(select meal,sum(qty) qty from gone group by meal)
 update meals m set stock=m.stock+s.qty from sums s where m.id=s.meal;
 update meal_orders o set status='overdue' from meals m where o.meal=m.id and o.status='ready' and m.ends<=now();
end $$;
create function private.meal_match(pid bigint,oid uuid) returns void language plpgsql set search_path=private,pg_catalog as $$
declare o meal_orders; p meal_payments;
begin
 select * into strict o from meal_orders where id=oid for update;
 select * into strict p from meal_payments where id=pid for update;
 if p.matched is not null or o.status<>'pending' or o.expires<=now() or p.amount<>o.total+o.gift then raise exception 'Số tiền, thời hạn hoặc trạng thái đơn không khớp.';end if;
 update meal_orders set status=case when meal is null then 'done' else 'ready' end where id=oid;
 update meal_payments set matched=oid where id=pid;
 if o.gift>0 then insert into meal_ledger(kind,amount,order_id) values(case when o.meal is null then 'direct' else 'roundup' end,o.gift,oid);end if;
end $$;
create function public.meal_payment(pid bigint,amount bigint,ref text,bank_ref text) returns void language plpgsql security definer set search_path=private,pg_catalog as $$
declare oid uuid;
begin
 perform pg_advisory_xact_lock(652026);perform meal_tick();
 insert into meal_payments values(pid,amount,ref,bank_ref,null,now()) on conflict do nothing;
 if not found then return;end if;
 select id into oid from meal_orders o where o.payref=ref and o.status='pending' and o.total+o.gift=amount;
 if oid is not null then perform meal_match(pid,oid);end if;
 insert into meal_audit(action,target) values('sepay',pid::text);
end $$;
revoke all on function public.meal_payment(bigint,bigint,text,text) from public,anon,authenticated;
grant execute on function public.meal_payment(bigint,bigint,text,text) to service_role;

create function public.meal_action(action text,p jsonb) returns jsonb language plpgsql security definer set search_path=private,pg_catalog as $$
<<market>>
declare u uuid:=auth.uid(); org uuid:=(p->>'org')::uuid; ident uuid:=(p->>'id')::uuid; m meals; o meal_orders; h meal_people; w meal_payouts; c meal_config; profile meal_profiles; qty int; amount bigint; gift int; balance bigint; d timestamptz; result jsonb:='{}'; reason text:=nullif(trim(p->>'reason'),'');
begin
 if u is null then raise exception 'Cần đăng nhập.';end if;
 perform pg_advisory_xact_lock(652026);perform meal_tick();
 select * into strict c from meal_config;
 insert into meal_profiles(uid) values(u) on conflict do nothing;
 select * into profile from meal_profiles where uid=u;
 if action in ('publish','edit','close','account','withdraw','deliver','check') and not meal_member(org,'store',action in ('account','withdraw')) then raise exception 'Quán chưa được cấp quyền.';end if;
 if action in ('refer','renew','revoke') and not meal_member(org,'charity') then raise exception 'Cần quyền tổ chức.';end if;
 if action in ('approve','return','config','match','payout','refund') and not private.is_admin() then raise exception 'Cần quyền Admin và MFA.';end if;
 case action
 when 'profile' then
 if p->>'mode' not in ('buyer','support') or (p->>'mode'='support' and not exists(select from meal_people where holder=u and status='active' and until>now())) then raise exception 'Cần mã hợp lệ.';end if;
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
 else if (p->>'ends')::timestamptz<m.ends and exists(select from meal_orders where meal=ident and status in ('ready','pending')) then raise exception 'Đang có đơn theo giờ nhận cũ.';end if;
 update meals set stock=(p->>'stock')::int,aid=(p->>'aid')::int,ends=(p->>'ends')::timestamptz where id=ident;end if;
 when 'order','donate' then
 if action='donate' then
 gift=(p->>'amount')::int;if gift is null or gift<1000 then raise exception 'Khoản góp tối thiểu 1.000 đ.';end if;
 insert into meal_orders(uid,qty,total,gift,cost,fee,status,expires) values(u,1,0,gift,0,0,'pending',now()+make_interval(mins=>c.hold)) returning * into o;
 else
 select * into strict m from meals where id=ident and not closed and ends>now();
 if not exists(select from public.organizations g where g.id=m.org and g.status='approved' and not g.is_paused) then raise exception 'Quán đã tạm dừng.';end if;
 qty=(p->>'qty')::int;
 if coalesce((p->>'support')::boolean,false) then
 select * into strict h from meal_people where holder=u and status='active' and until>now();
 select coalesce(sum(l.amount),0) into balance from meal_ledger l where l.org is null;
 if m.aid<1 or balance-(select coalesce(sum(cost),0) from meal_orders where person is not null and status='ready')<m.cost then raise exception 'Hết suất treo hoặc ngân sách quỹ.';end if;
 if exists(select from meal_orders x where x.uid=u and x.person is not null and x.day=(now() at time zone 'Asia/Ho_Chi_Minh')::date) then raise exception 'Đã có suất trong ngày.';end if;
 insert into meal_orders(uid,meal,person,qty,total,gift,cost,fee,status,expires) values(u,m.id,h.id,1,0,0,m.cost,0,'ready',m.ends) returning * into o;
 update meals set stock=stock-1,aid=aid-1 where id=m.id;
 else
 if qty is null or qty<1 or qty>m.stock-m.aid then raise exception 'Không đủ suất bán.';end if;
 amount=m.price::bigint*qty;gift=case when p->>'gift'='true' then 1000 else 0 end;
 insert into meal_orders(uid,meal,qty,total,gift,cost,fee,status,expires) values(u,m.id,qty,amount,gift,m.cost,round(amount*c.fee/100.0),'pending',least(m.ends,now()+make_interval(mins=>c.hold))) returning * into o;
 update meals set stock=stock-qty where id=m.id;end if;end if;
 result=jsonb_build_object('id',o.id);
 when 'cancel' then
 update meal_orders set status='cancelled' where id=ident and uid=u and status='pending' returning * into strict o;update meals set stock=stock+o.qty where id=o.meal;
 when 'deliver' then
 select * into strict o from meal_orders where pickup::text=lower(trim(p->>'code')) and status='ready';select * into strict m from meals where id=o.meal;
 if m.org<>org or now()>m.ends then raise exception 'Mã không hợp lệ.';end if;
 if o.person is not null then insert into meal_ledger(kind,amount,order_id) values('support',-o.cost,o.id);end if;
 insert into meal_ledger(kind,amount,org,order_id) values('delivery',case when o.person is null then o.total-o.fee else o.cost end,org,o.id);
 update meal_orders set status='done' where id=o.id;
 when 'check' then return jsonb_build_object('valid',exists(select from meal_people where code::text=lower(trim(p->>'code')) and status='active' and until>now()));
 when 'refer' then
 if p->>'confirmed' is distinct from 'true' or coalesce(trim(p->>'alias'),'')='' or coalesce(trim(p->>'area'),'')='' then raise exception 'Thiếu thông tin giới thiệu.';end if;
 insert into meal_people(org,alias,area) values(org,left(p->>'alias',80),left(p->>'area',120));
 when 'approve','return','renew','revoke' then
 select * into strict h from meal_people where id=ident;
 if action in ('renew','revoke') and h.org<>org then raise exception 'Sai tổ chức.';end if;
 if action in ('approve','return') and h.status<>'pending' or action in ('renew','revoke') and h.status<>'active' then raise exception 'Trạng thái mã đã đổi.';end if;
 if action in ('return','revoke') and reason is null then raise exception 'Cần lý do.';end if;
 update meal_people set status=case action when 'return' then 'returned' when 'revoke' then 'revoked' else 'active' end,
 until=case when action in ('approve','renew') then greatest(now(),until)+make_interval(months=>c.months) else until end,reason=market.reason where id=ident;
 when 'account' then
 if coalesce(trim(p->>'bank'),'')='' or coalesce(p->>'account','')!~'^[0-9]{4,32}$' or coalesce(trim(p->>'holder'),'')='' then raise exception 'Kiểm tra tài khoản ngân hàng.';end if;
 insert into meal_accounts values(org,p->>'bank',p->>'account',p->>'holder') on conflict on constraint meal_accounts_pkey do update set bank=excluded.bank,account=excluded.account,holder=excluded.holder;
 when 'withdraw' then
 amount=(p->>'amount')::bigint;select coalesce(sum(l.amount),0) into balance from meal_ledger l where l.org=market.org;
 if amount<c.minimum or amount>balance then raise exception 'Kiểm tra số dư và mức rút tối thiểu.';end if;
 d=now();for i in 1..24 loop d=d+interval '1 hour';while extract(isodow from d at time zone 'Asia/Ho_Chi_Minh')>5 loop d=d+interval '1 day';end loop;end loop;
 insert into meal_payouts(org,amount,destination,deadline) select a.org,amount,to_jsonb(a)-'org',d from meal_accounts a where a.org=market.org;
 if not found then raise exception 'Chưa lưu tài khoản ngân hàng.';end if;
 insert into meal_ledger(kind,amount,org) values('withdraw',-amount,org);
 when 'payout' then
 if reason is null or p->>'result' not in ('sent','rejected') then raise exception 'Thiếu mã giao dịch hoặc lý do.';end if;
 update meal_payouts set status=p->>'result',reference=reason where id=ident and status='pending' returning * into strict w;
 if w.status='rejected' then insert into meal_ledger(kind,amount,org) values('release',w.amount,w.org);end if;
 when 'refund' then
 if reason is null then raise exception 'Nhập mã chuyển hoàn.';end if;
 update meal_orders set status='refunded' where id=ident and person is null and meal is not null and status in ('ready','overdue') returning * into strict o;
 if o.gift>0 then insert into meal_ledger(kind,amount,order_id) values('refund',-o.gift,o.id);end if;
 if now()<(select ends from meals where id=o.meal) then update meals set stock=stock+o.qty where id=o.meal;end if;
 when 'match' then perform meal_match((p->>'payment')::bigint,ident);
 when 'config' then update meal_config set fee=(p->>'fee')::int,ratio=(p->>'ratio')::int,minimum=(p->>'minimum')::int,hold=(p->>'hold')::int,months=(p->>'months')::int;
 else raise exception 'Thao tác không hợp lệ.';end case;
 insert into meal_audit(actor,action,target) values(u,action,concat_ws(' ',coalesce(ident,o.id,org)::text,reason));
 return result;
end $$;
create function public.meal_dashboard() returns jsonb language sql stable security definer set search_path=private,pg_catalog as $$
with ctx as (select auth.uid() u,private.is_admin() admin),
shops as (select o.id,o.kind,o.name,meal_member(o.id,o.kind::text,true) manager from public.organizations o where meal_member(o.id,o.kind::text)),
catalog as (select m.*,g.name shop from meals m join public.organizations g on m.org=g.id where g.status='approved' and not g.is_paused),
visible_orders as (select o.*,m.name,m.ends,m.org,m.shop from meal_orders o left join catalog m on o.meal=m.id,ctx where o.uid=u or admin or m.org in(select id from shops where kind='store'))
select jsonb_build_object(
 'uid',u,'admin',admin,'orgs',coalesce((select jsonb_agg(to_jsonb(s)) from shops s),'[]'),
 'profile',(select to_jsonb(p)-'uid'-'locked'-'attempts' from meal_profiles p where uid=u),
 'support',(select jsonb_build_object('until',until,'status',status) from meal_people where holder=u),
 'config',(select to_jsonb(c)-'id' from meal_config c),
 'meals',coalesce((select jsonb_agg((to_jsonb(m)-'cost')||case when m.org in(select id from shops where kind='store') then jsonb_build_object('cost',m.cost) else '{}' end order by created desc) from catalog m where (not closed and ends>now() and stock>0) or m.org in(select id from shops where kind='store') or exists(select from meal_orders o where o.uid=u and o.meal=m.id)),'[]'),
 'orders',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'own',o.uid=u,'name',o.name,'shop',o.shop,'org',o.org,'qty',o.qty,'total',o.total,'gift',o.gift,'fee',o.fee,'support',o.person is not null,'status',o.status,'day',o.day,'expires',o.expires,'ends',o.ends,'payref',case when o.uid=u or admin then payref end,'pickup',case when o.uid=u and o.status='ready' then pickup end) order by o.created desc) from visible_orders o),'[]'),
 'people',coalesce((select jsonb_agg((to_jsonb(h)-'holder'-'code')||jsonb_build_object('code',case when status='active' then code end,'received',(select count(*) from meal_orders o where o.person=h.id and o.status='done'))) from meal_people h where admin or h.org in(select id from shops where kind='charity')),'[]'),
 'fund',(select coalesce(sum(amount),0) from meal_ledger where org is null),
 'served',(select count(*) from meal_orders where person is not null and status='done'),
 'ledger',coalesce((select jsonb_agg(to_jsonb(l) order by at desc) from meal_ledger l where admin or l.org in(select id from shops where kind='store' and manager)),'[]'),
 'payouts',coalesce((select jsonb_agg(to_jsonb(w) order by created desc) from meal_payouts w where admin or w.org in(select id from shops where kind='store' and manager)),'[]'),
 'accounts',coalesce((select jsonb_agg(to_jsonb(a)) from meal_accounts a where a.org in(select id from shops where manager)),'[]'),
 'payments',coalesce((select jsonb_agg(to_jsonb(p) order by at desc) from meal_payments p where admin),'[]'),
 'audit',coalesce((select jsonb_agg(to_jsonb(a) order by id desc) from (select * from meal_audit where admin order by id desc limit 200) a),'[]')
) from ctx
$$;
revoke all on function private.meal_member(uuid,text,boolean),private.meal_tick(),private.meal_match(bigint,uuid) from public,anon,authenticated;
revoke all on function public.meal_action(text,jsonb), public.meal_dashboard() from public,anon,authenticated;
grant execute on function public.meal_action(text,jsonb) to authenticated;
grant execute on function public.meal_dashboard() to anon,authenticated;
select cron.schedule('meal-expiration','* * * * *',$job$select pg_advisory_xact_lock(652026); select private.meal_tick();$job$);
