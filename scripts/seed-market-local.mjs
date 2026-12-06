// Add today's menu to already approved local demo shops. Preserves existing orders.
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { execFileSync } from "node:child_process";
const env = parseEnv(readFileSync(".env.local", "utf8"));
if (env.NEXT_PUBLIC_APP_ENV !== "local" || new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname !== "127.0.0.1")
  throw Error("Chỉ dùng với Supabase local.");
const sql = `
insert into private.meals (org,name,category,description,allergy,photo,address,lat,lng,original,cost,price,stock,aid,starts,ends)
select g.id,v.name,v.category,v.description,v.allergy,v.photo,t.public_address,extensions.st_y(t.public_location::extensions.geometry),extensions.st_x(t.public_location::extensions.geometry),v.original,v.cost,greatest(v.cost,round(v.original*c.ratio/100.0)),8,2,now(),now()+interval '5 hours'
from (values
 ('Tiệm bánh Mây','Bánh mì cuối ngày','Bánh mì','Bánh mì vỏ giòn nướng trong ngày.','Lúa mì','/images/banh-mi.jpg',40000,16000),
 ('Lò bánh Sớm Mai','Bánh ngọt bơ sữa','Bánh ngọt','Bánh ngọt dùng trong ngày.','Sữa, trứng, lúa mì','/images/banh-mi-ngot-tiem-banh.jpg',30000,12000),
 ('Cửa hàng rau sạch Vườn Nhà','Giỏ rau theo mùa','Rau củ','Rau củ chọn theo mùa, cần rửa trước khi dùng.','Hỏi quán về dị ứng','/images/rau-cu-cho-gia-lai.jpg',50000,19000)
) v(shop,name,category,description,allergy,photo,original,cost)
join public.organizations g on g.name=v.shop and g.kind='store' and g.status='approved' and g.is_demo
cross join private.meal_config c
join lateral(select public_address,public_location from public.sites where org_id=g.id and is_active and visibility='public' order by is_primary desc limit 1)t on true
where not exists(select from private.meals m where m.org=g.id and m.name=v.name and m.ends>now());
`;
execFileSync(
  "docker",
  ["exec", "-i", "supabase_db_foodsave-v2", "psql", "-X", "-U", "postgres", "-v", "ON_ERROR_STOP=1"],
  { input: sql, stdio: ["pipe", "inherit", "inherit"] },
);
