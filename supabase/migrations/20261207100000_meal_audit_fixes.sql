-- Vá các điểm audit nghiệp vụ chợ suất cuối ngày & đồng bộ SĐT khi đăng ký OTP:
-- 1. Chặn giá vốn > giá gốc trên private.meals
-- 2. Chặn chỉnh sửa suất đã đóng bán (closed = true)
-- 3. Đồng bộ auth.users.phone -> public.profiles.phone khi tạo tài khoản qua SĐT + OTP

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'meals_cost_lte_original'
      and conrelid = 'private.meals'::regclass
  ) then
    alter table private.meals
      add constraint meals_cost_lte_original check (cost <= original) not valid;
    alter table private.meals validate constraint meals_cost_lte_original;
  end if;
end $$;

create or replace function private.meal_forbid_closed_edit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.closed and (
    new.stock is distinct from old.stock
    or new.aid is distinct from old.aid
    or new.starts is distinct from old.starts
    or new.ends is distinct from old.ends
    or new.price is distinct from old.price
  ) then
    raise exception 'Suất đã đóng bán, không thể chỉnh sửa.';
  end if;
  return new;
end;
$$;

drop trigger if exists meal_forbid_closed_edit on private.meals;
create trigger meal_forbid_closed_edit
before update on private.meals
for each row execute function private.meal_forbid_closed_edit();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_phone text := regexp_replace(coalesce(new.phone, ''), '[^0-9+]', '', 'g');
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    lower(new.email),
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120),
    case when normalized_phone ~ '^\+?[0-9]{9,15}$' then normalized_phone else null end
  );
  return new;
end;
$$;
