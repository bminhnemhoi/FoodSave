import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { ROOT_DIR } from "./env.mjs";

const requireFromRoot = createRequire(path.join(ROOT_DIR, "package.json"));
const { createClient } = requireFromRoot("@supabase/supabase-js");
const OTPAuth = requireFromRoot("otpauth");

// Load local Supabase credentials from .env.local
const envLocalPath = path.join(ROOT_DIR, ".env.local");
if (!fs.existsSync(envLocalPath)) {
  console.error("Không thấy .env.local");
  process.exit(1);
}
process.loadEnvFile(envLocalPath);

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseUrl.includes("127.0.0.1")) {
  console.error("Script seed-video-roles chỉ chạy trên Supabase local (127.0.0.1).");
  process.exit(1);
}

const PASSWORD = "FoodSaveDemo2026!";
const svc = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function ensureUser(email, fullName) {
  const { data: list } = await svc.auth.admin.listUsers({ perPage: 200 });
  const existing = list?.users?.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (existing) {
    await svc.auth.admin.updateUserById(existing.id, {
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    return existing.id;
  }
  const { data, error } = await svc.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error) throw error;
  return data.user.id;
}

async function ensureAdminWithTotp(email) {
  const uid = await ensureUser(email, "Quản trị viên FoodSave");
  // Grant platform_role = admin via official RPC
  const { error: grantErr } = await svc.rpc("grant_platform_admin", {
    p_user_id: uid,
    p_reason: "Cấp quyền Admin demo quay video local",
  });
  if (grantErr && !/already|đã là/i.test(grantErr.message)) {
    throw grantErr;
  }

  // Sign in as admin to enroll a fresh TOTP factor (remove any previous unverified/old factors first)
  const adminClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: signInErr } = await adminClient.auth.signInWithPassword({ email, password: PASSWORD });
  if (signInErr) throw signInErr;

  const { data: factors } = await adminClient.auth.mfa.listFactors();
  for (const f of [...(factors?.totp ?? []), ...(factors?.all ?? [])]) {
    if (f?.id) {
      await svc.auth.admin.mfa.deleteFactor({ userId: uid, id: f.id }).catch(() => {});
    }
  }

  const { data: enrolled, error: enrollErr } = await adminClient.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "FoodSave Video Demo",
  });
  if (enrollErr) throw enrollErr;

  const secret = enrolled.totp.secret;
  const totp = new OTPAuth.TOTP({
    issuer: "FoodSave",
    label: email,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secret),
  });
  const code = totp.generate();
  const { data: challenge, error: chErr } = await adminClient.auth.mfa.challenge({ factorId: enrolled.id });
  if (chErr) throw chErr;
  const { error: verErr } = await adminClient.auth.mfa.verify({
    factorId: enrolled.id,
    challengeId: challenge.id,
    code,
  });
  if (verErr) throw verErr;

  return { uid, secret };
}

const buyerId = await ensureUser("demo.buyer@foodsave.test", "Nguyễn Minh Anh");
const supportId = await ensureUser("demo.support@foodsave.test", "Chú Ba Giao Hàng");
await ensureUser("demo.store@foodsave.test", "Trần Thu Mây");
await ensureUser("demo.charity@foodsave.test", "Phạm Thị Hạnh");
const { secret: adminTotpSecret } = await ensureAdminWithTotp("demo.admin@foodsave.test");

// Seed rich market state directly on local Docker Postgres
const sql = `
-- 1. Hồ sơ người mua & người nhận hỗ trợ
insert into private.meal_profiles (uid, mode, display_name, prefs)
values
  ('${buyerId}', 'buyer', 'Nguyễn Minh Anh', '{"new":true,"placed":true,"pickup":true,"expired":true}'::jsonb),
  ('${supportId}', 'support', 'Chú Ba Giao Hàng', '{"new":true,"placed":true,"pickup":true,"expired":true}'::jsonb)
on conflict (uid) do update
  set mode = excluded.mode, display_name = excluded.display_name, prefs = excluded.prefs;

-- 2. Xóa các bản ghi seed video cũ (nếu chạy lại) để tránh trùng
delete from private.meal_people where alias in ('Hộ gia đình Q3-01', 'Cô Lan · Quận 1', 'Anh Hùng · Bình Thạnh');

-- 3. Tạo 3 hồ sơ giới thiệu của Mái ấm Ánh Dương (1 active gắn với demo.support, 1 active sắp hết hạn, 1 pending chờ Admin duyệt)
with charity as (
  select id from public.organizations where name = 'Mái ấm Ánh Dương' and kind = 'charity' limit 1
)
insert into private.meal_people (org, alias, area, status, until, holder)
select charity.id, v.alias, v.area, v.status, v.until, v.holder
from charity
cross join (values
  ('Hộ gia đình Q3-01', 'Phường Võ Thị Sáu, Quận 3', 'active', now() + interval '85 days', '${supportId}'::uuid),
  ('Cô Lan · Quận 1', 'Phường Tân Định, Quận 1', 'active', now() + interval '4 days', null::uuid),
  ('Anh Hùng · Bình Thạnh', 'Phường 2, Quận Bình Thạnh', 'pending', null::timestamptz, null::uuid)
) as v(alias, area, status, until, holder);

-- 4. Cấu hình tài khoản ngân hàng & ví số dư khả dụng + yêu cầu rút tiền cho Tiệm bánh Mây
with store as (
  select id from public.organizations where name = 'Tiệm bánh Mây' and kind = 'store' limit 1
)
insert into private.meal_accounts (org, bank, account, holder)
select store.id, 'MB Bank', '090123456789', 'TIEM BANH MAY' from store
on conflict (org) do update set bank = excluded.bank, account = excluded.account, holder = excluded.holder;

with store as (
  select id from public.organizations where name = 'Tiệm bánh Mây' and kind = 'store' limit 1
)
insert into private.meal_ledger (kind, amount, org)
select 'delivery', 180000, store.id from store
where not exists (select 1 from private.meal_ledger l where l.org = store.id and l.kind = 'delivery' and l.amount = 180000);

with store as (
  select id from public.organizations where name = 'Tiệm bánh Mây' and kind = 'store' limit 1
)
insert into private.meal_payouts (org, amount, destination, status, deadline)
select store.id, 120000, '{"bank":"MB Bank","account":"090123456789","holder":"TIEM BANH MAY"}'::jsonb, 'pending', now() + interval '24 hours'
from store
where not exists (select 1 from private.meal_payouts p where p.org = store.id and p.status = 'pending');

-- 5. Nạp số dư Quỹ Suất treo + các suất đã phát để thanh tiến độ hiển thị sống động
insert into private.meal_ledger (kind, amount, org)
select 'direct', 500000, null
where not exists (select 1 from private.meal_ledger where org is null and kind = 'direct' and amount = 500000);

insert into private.meal_ledger (kind, amount, org)
select 'roundup', 15000, null
where not exists (select 1 from private.meal_ledger where org is null and kind = 'roundup' and amount = 15000);

-- Thêm 4 suất treo đã phát (mỗi dòng kind='support', org is null)
insert into private.meal_ledger (kind, amount, org)
select 'support', -16000, null
from generate_series(1, 4)
where (select count(*) from private.meal_ledger where org is null and kind = 'support') < 4;

-- Đảm bảo Tiệm bánh Mây có suất mở trong khung giờ 5 tiếng tới
update private.meals
set starts = now() - interval '10 minutes', ends = now() + interval '4 hours', closed = false, stock = greatest(stock, 8), aid = greatest(aid, 3)
where ends > now() - interval '1 day';
`;

execFileSync(
  "docker",
  ["exec", "-i", "supabase_db_foodsave-v2", "psql", "-X", "-U", "postgres", "-v", "ON_ERROR_STOP=1"],
  { input: sql, stdio: ["pipe", "inherit", "inherit"] },
);

// Đảm bảo .env.local có biến SePay local để quay mượt luồng thanh toán
let envLocalText = fs.readFileSync(envLocalPath, "utf8");
const localAdditions = [
  ["NEXT_PUBLIC_SEPAY_BANK", '"MB"'],
  ["NEXT_PUBLIC_SEPAY_ACCOUNT", '"090123456789"'],
  ["NEXT_PUBLIC_SEPAY_SIMULATE", '"true"'],
];
let localChanged = false;
for (const [k, v] of localAdditions) {
  if (!new RegExp(`^${k}=`, "m").test(envLocalText)) {
    envLocalText += `${envLocalText.endsWith("\n") ? "" : "\n"}${k}=${v}\n`;
    localChanged = true;
  }
}
if (localChanged) fs.writeFileSync(envLocalPath, envLocalText);

// Cập nhật .env.video.local trỏ về http://localhost:3000 + tài khoản seed (GIỮ NGUYÊN ELEVENLABS_API_KEY/VOICE_ID!)
const videoEnvPath = path.join(ROOT_DIR, ".env.video.local");
let videoEnv = fs.existsSync(videoEnvPath) ? fs.readFileSync(videoEnvPath, "utf8") : "";
const setKv = (text, key, val) => {
  const re = new RegExp(`^${key}=.*$`, "m");
  if (re.test(text)) return text.replace(re, `${key}=${val}`);
  return `${text}${text.endsWith("\n") ? "" : "\n"}${key}=${val}\n`;
};

const updates = [
  ["VIDEO_BASE_URL", "http://localhost:3000"],
  ["DEMO_BUYER_EMAIL", "demo.buyer@foodsave.test"],
  ["DEMO_BUYER_PASSWORD", PASSWORD],
  ["DEMO_SUPPORT_EMAIL", "demo.support@foodsave.test"],
  ["DEMO_SUPPORT_PASSWORD", PASSWORD],
  ["DEMO_STORE_EMAIL", "demo.store@foodsave.test"],
  ["DEMO_STORE_PASSWORD", PASSWORD],
  ["DEMO_CHARITY_EMAIL", "demo.charity@foodsave.test"],
  ["DEMO_CHARITY_PASSWORD", PASSWORD],
  ["DEMO_ADMIN_EMAIL", "demo.admin@foodsave.test"],
  ["DEMO_ADMIN_PASSWORD", PASSWORD],
  ["DEMO_ADMIN_TOTP_SECRET", adminTotpSecret],
];
for (const [k, v] of updates) {
  videoEnv = setKv(videoEnv, k, v);
}
fs.writeFileSync(videoEnvPath, videoEnv);

console.log("\n✓ Đã seed xong toàn bộ 5 vai trò + TOTP MFA Admin + dữ liệu Quỹ Suất treo local!");
console.log("  - Buyer  : demo.buyer@foodsave.test");
console.log("  - Support: demo.support@foodsave.test (đã gắn mã active 3 tháng)");
console.log("  - Store  : demo.store@foodsave.test (Tiệm bánh Mây)");
console.log("  - Charity: demo.charity@foodsave.test (Mái ấm Ánh Dương)");
console.log("  - Admin  : demo.admin@foodsave.test (đã bật sẵn MFA TOTP tự động)");
