-- Delivery is independent of an open browser. The PWA reads only its user's inbox.
create table private.meal_notifications(
 id bigint generated always as identity primary key, uid uuid not null references auth.users(id) on delete cascade,
 topic text not null, source uuid not null, message text not null, created timestamptz not null default now(),
 seen boolean not null default false, unique(uid,topic,source)
);
create index meal_notifications_user_recent on private.meal_notifications(uid,id desc);
revoke all on private.meal_notifications from public,anon,authenticated;
create function private.meal_notify() returns trigger language plpgsql security definer set search_path='' as $$
declare topic text; dish text;
begin
 if tg_table_name='meals' then
  insert into private.meal_notifications(uid,topic,source,message)
   select p.uid,'new',new.id,'Có suất mới: '||new.name from private.meal_profiles p
   where coalesce((p.prefs->>'new')::boolean,true) and (case when p.mode='support' then new.aid>0 else new.stock>new.aid end)
   on conflict do nothing;
 elsif new.status in ('ready','expired') or (new.status='done' and new.meal is null) then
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
revoke all on function private.meal_notify() from public,anon,authenticated;
create trigger meal_new_notice after insert on private.meals for each row execute function private.meal_notify();
create trigger meal_order_notice after insert or update of status on private.meal_orders for each row execute function private.meal_notify();

create function private.meal_remind() returns void language sql set search_path='' as $$
 insert into private.meal_notifications(uid,topic,source,message)
 select o.uid,'pickup',o.id,'Sắp hết giờ nhận: '||m.name from private.meal_orders o join private.meals m on m.id=o.meal
 where o.status='ready' and m.ends>now() and m.ends<=now()+interval '15 minutes'
 and not exists(select from private.meal_profiles p where p.uid=o.uid and p.prefs->>'pickup'='false')
 on conflict do nothing
$$;
revoke all on function private.meal_remind() from public,anon,authenticated;
select cron.schedule('meal-pickup-reminders','* * * * *',$job$select private.meal_remind();$job$);

create function public.meal_notices() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(n) order by n.id desc),'[]') from
 (select id,message,seen,created from private.meal_notifications where uid=auth.uid() order by id desc limit 100)n
$$;
create function public.meal_read_notices(through_id bigint) returns void language sql security definer set search_path='' as $$
 update private.meal_notifications set seen=true where uid=auth.uid() and id<=through_id and not seen
$$;
revoke all on function public.meal_notices(),public.meal_read_notices(bigint) from public,anon;
grant execute on function public.meal_notices(),public.meal_read_notices(bigint) to authenticated;
