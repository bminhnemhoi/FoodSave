-- Public catalogue images must be project assets. Keep uploaded photos portable
-- across local/staging URLs and prevent third-party image tracking.
alter table private.meals add constraint meal_photo_path check (
 photo ~ '^/images/[a-zA-Z0-9_-]+\.(jpg|webp|png)$' or
 photo ~ ('^org/' || org::text || '/offer/[a-f0-9-]{36}\.(webp|jpg|png)$')
);
alter table private.meal_profiles add constraint meal_prefs_object check(
 jsonb_typeof(prefs)='object' and (prefs - array['new','placed','pickup','expired'])='{}'
 and not jsonb_path_exists(prefs,'$.* ? (@.type() != "boolean")')
);
alter table private.meal_profiles add constraint meal_mode check(mode in ('support','buyer'));
alter table private.meal_payouts add constraint meal_payout_status check(status is not null and status in ('pending','sent','rejected'));

create function private.meal_refund_balance() returns trigger language plpgsql set search_path='' as $$
declare available bigint;
begin
 if new.kind='refund' then
  select coalesce(sum(l.amount),0) - (select coalesce(sum(o.cost),0) from private.meal_orders o where o.person is not null and o.status='ready')
    into available from private.meal_ledger l where l.org is null;
  if available+new.amount<0 then raise exception 'Quỹ chưa đủ số dư khả dụng để hoàn khoản góp.';end if;
 end if;
 return new;
end $$;
revoke all on function private.meal_refund_balance() from public,anon,authenticated;
create trigger meal_fund_available before insert on private.meal_ledger for each row execute function private.meal_refund_balance();

-- Reject collections outside the pickup window even if two clients have stale screens.
create function private.meal_delivery_window() returns trigger language plpgsql set search_path='' as $$
begin
 if new.status='done' and new.meal is not null and old.status='ready'
 and not exists(select from private.meals m where m.id=new.meal and now() between m.starts and m.ends)
 then raise exception 'Chưa đến hoặc đã quá giờ nhận suất.';end if;
 return new;
end $$;
revoke all on function private.meal_delivery_window() from public,anon,authenticated;
create trigger meal_delivery_time before update of status on private.meal_orders for each row execute function private.meal_delivery_window();

-- Renewals should not require the recipient to register another account.
create function private.meal_release_old_code() returns trigger language plpgsql set search_path='' as $$
begin
 if new.holder is not null and old.holder is distinct from new.holder then
  update private.meal_people set holder=null where id<>new.id and holder=new.holder and (until<=now() or status='revoked');
 end if;
 return new;
end $$;
revoke all on function private.meal_release_old_code() from public,anon,authenticated;
create trigger meal_rebind before update of holder on private.meal_people for each row execute function private.meal_release_old_code();
