# Hướng dẫn bàn giao & toàn quyền phát triển FoodSave (dành cho Minh)

Tài liệu này tổng hợp đầy đủ kiến trúc phần mới bổ sung, luồng phát triển local, quy trình kiểm thử, cách cấu hình biến môi trường và hướng dẫn tự quản trị / deploy toàn bộ dự án **FoodSave** trên GitHub, Vercel, Supabase và lộ trình chuyển sang VPS Hostinger.

> **Bảo mật:** Repository `bminhnemhoi/FoodSave` đang ở chế độ **Public**. Tuyệt đối **không** commit `.env.local`, khóa bí mật (`SUPABASE_SERVICE_ROLE_KEY`, `SEPAY_WEBHOOK_KEY`, `GOONG_API_KEY`, `SMTP_PASS`, `JOBS_HMAC_SECRET`) hay mật khẩu tài khoản lên GitHub. Mọi giá trị thật được trao đổi qua kênh riêng.

---

## 1. Tổng quan các thay đổi mới đã bổ sung

### 1.1. Giao diện công khai & trải nghiệm đa thiết bị
- **Trang chủ (`/`)** trong `src/app/page.tsx` và `src/components/brand/landing/`:
  - Thiết kế lại toàn chiều ngang theo hệ màu & bố cục biên tập (`#016D74`, `#0E5B60`, `#054447`, `#F9F6EC`, `#FFBC38`, `#ED755B`, `#D24740`), hỗ trợ chuyển đổi song ngữ **VI / EN** (`landing-context.tsx`).
  - Hiệu ứng cuộn mượt (`SmoothWheelScroll`), số liệu tự tăng khi vào khung nhìn (`CountUpNumber`), thanh tiến độ cuộn (`ScrollProgressBar`), và hệ ảnh thực phẩm cắt nền (`FloatingCutout` đặt ở `public/brand/cutouts/`).
  - **Quy tắc layering quan trọng:** `FloatingCutout` luôn ở lớp `z-30` (trên nội dung `z-10`, dưới header `z-40` và modal `z-50`). Không đặt `overflow-hidden` trực tiếp trên các `<section>` để tránh cắt phẳng ảnh cắt nền; chống tràn ngang tập trung bằng `overflow-x-clip` ở `src/app/layout.tsx` (`html`, `body`) và `src/app/page.tsx` (`main`) để vẫn giữ `position: sticky` của header.
  - **Modal Góp quỹ (`donate-modal.tsx`):** Mở trực tiếp từ nút **Góp quỹ** (không yêu cầu đăng nhập/đăng ký). Hiện đang chạy giao diện thanh toán mô phỏng (VietQR 24/7 & Thẻ/Ví MoMo) để trình diễn; khi nối tiền thật sẽ tích hợp webhook SePay ở mục 4.
  - **Tối ưu di động (`320px–390px`):** Header tích hợp menu ngăn kéo (`#mobile-site-menu`) cho màn hình `< xl`, ẩn icon đăng nhập thừa trên thanh bar `< sm`, modal Góp quỹ đẩy khung thanh toán lên đầu (`order-1 md:order-2`) và cuộn mượt không bị cắt.
- **Các trang công khai đồng bộ thương hiệu (`SavedMealFrame`):**
  - `/suat-cuoi-ngay` — Chợ suất ngon cuối ngày, đơn của tôi và nhận suất treo 0đ (`/suat-cuoi-ngay?muc=ho-so`). Thanh tab `KHÁM PHÁ | ĐƠN CỦA TÔI | HỒ SƠ` hiển thị trên 1 hàng ở mobile.
  - `/doi-tac` — Trang đăng ký đối tác (quán ăn / tổ chức thiện nguyện).
  - `/dieu-phoi` — Luồng điều phối lô tặng thực phẩm hiện có.
  - `/demo` — Kịch bản đổi vai & thanh toán mô phỏng (chỉ dùng khi chạy local).
  - `/login`, `/register` — Đồng bộ khung `AuthShell`.
  - **Lưu ý phạm vi:** Toàn bộ các cổng quản lý nội bộ sau khi đăng nhập (`/admin/*`, `/store/*`, `/charity/*`, `/volunteer/*`, `/onboarding/*`) được giữ nguyên thiết kế và logic lõi.
- **SEO, OpenGraph & PWA:**
  - Cập nhật metadata trong `src/app/layout.tsx`, `src/app/manifest.ts`, ảnh chia sẻ `src/app/opengraph-image.jpg`, `src/app/twitter-image.jpg`, `src/app/opengraph-image.alt.txt`.

### 1.2. Cơ sở dữ liệu & API cho Chợ Suất cuối ngày / Quỹ Suất treo
- **5 migration mới trong `supabase/migrations/`:**
  1. `20261205090000_meal_market.sql`
  2. `20261205091000_meal_partners.sql`
  3. `20261205092000_meal_integrity.sql`
  4. `20261205093000_meal_notifications.sql`
  5. `20261205100000_meal_market_completion.sql`
- **Kiểu dữ liệu sinh tự động:** `src/types/database.types.ts` đã cập nhật khớp migration mới.
- **API & Domain code:** `src/app/api/market/` (bao gồm webhook SePay `/api/market/sepay`), `src/features/market/`, `src/features/meal-demo/`.
- **Kiểm thử bổ sung:**
  - pgTAP: `supabase/tests/rpc/meal_market.test.sql`
  - Playwright E2E: `tests/e2e/public/meal-market.spec.ts`, `tests/e2e/public/market-checkout.spec.ts`
  - Script seed món mẫu local: `scripts/seed-market-local.mjs`

### 1.3. Dự toán & kế hoạch triển khai (ngân sách Build 26,3 triệu VNĐ)
- Bảng dự toán chi tiết dạng Excel: [`FoodSave_DuToan_Build_26_3_Trieu.xlsx`](../FoodSave_DuToan_Build_26_3_Trieu.xlsx)
- Bản tóm tắt lộ trình 6 tháng & kịch bản demo: [`docs/KE-HOACH-BUILD.md`](KE-HOACH-BUILD.md)
- Các hạng mục chính trong ngân sách 26,3 triệu: VPS Hostinger KVM, tên miền chính thức, SSL/DMCA, SMS OTP, công cụ AI hỗ trợ phát triển (Claude — không tốn phí API vận hành), kiểm thử và dự phòng.

---

## 2. Cấu trúc kỹ thuật & dịch vụ đang dùng

| Thành phần | Công nghệ / Nhà cung cấp | Ghi chú cho dev |
|---|---|---|
| Framework | Next.js 16.3 (App Router, Turbopack), React 19, TypeScript strict | Yêu cầu Node.js 22/24 và `pnpm@12.4.2` |
| Styling & Motion | Tailwind CSS v4, CSS Modules, `motion` (Framer Motion), `lucide-react` | `useSafeReducedMotion()` trong `motion-primitives.tsx` tránh lỗi Hydration SSR |
| Database & Auth | Supabase (PostgreSQL + PostGIS + RLS + RPC `security definer` + TOTP MFA) | Mọi thay đổi schema **chỉ** thêm file migration mới |
| Bản đồ | **Stack miễn phí mặc định (không cần API key):** **MapLibre GL 6** + **OpenFreeMap** (kèm lớp nhãn chủ quyền Hoàng Sa/Trường Sa/Biển Đông) + **Photon/Nominatim** (tìm & đảo địa chỉ) + **OSRM** (chỉ đường & ma trận khoảng cách) | Tùy chọn nâng cấp: điền `GOONG_API_KEY` + `NEXT_PUBLIC_GOONG_MAPTILES_KEY` (`MAPS_PROVIDER=goong`) để dùng Goong Maps cho dữ liệu hẻm sâu hơn (`src/server/providers/maps/osm.ts`, `goong.ts`) |
| Thanh toán / Quỹ | VietQR + webhook **SePay** (`/api/market/sepay`) | Hiện ở chế độ mô phỏng cho UI góp quỹ; kích hoạt thật bằng env `SEPAY_*` |
| Email / OTP | Gmail SMTP (`nodemailer`) / Resend (khi có domain); Supabase Phone Auth cho OTP | Cấu hình trong `.env.local` & Supabase Dashboard |

---

## 3. Tự phát triển & kiểm thử trên máy cá nhân (Local)

### 3.1. Cài đặt lần đầu
```bash
git clone https://github.com/bminhnemhoi/FoodSave.git
cd FoodSave
corepack enable
pnpm install
cp .env.example .env.local
```

### 3.2. Khởi chạy Supabase local & nạp dữ liệu mẫu
```bash
# Bật Supabase local (cần Docker Desktop đang chạy)
pnpm db:start

# Áp toàn bộ migration (gồm 5 migration meal_market) + dữ liệu tham chiếu
pnpm db:reset

# Lấy URL & các key local điền vào .env.local
pnpm supabase status -o env

# (Tùy chọn) Nạp tổ chức, lô tặng và quán mẫu cho chợ suất cuối ngày
pnpm seed:demo --local
node scripts/seed-market-local.mjs

# Chạy ứng dụng tại http://localhost:3000
pnpm dev
```

### 3.3. Lệnh kiểm tra bắt buộc trước khi push lên `main`
GitHub Actions (`.github/workflows/ci.yml`) sẽ tự động chạy toàn bộ các bước dưới đây khi push vào `main` hoặc mở PR:

```bash
pnpm format:check     # Kiểm tra Prettier (chạy `pnpm format` để tự sửa)
pnpm lint             # ESLint toàn repo
pnpm typecheck        # next typegen && tsc --noEmit
pnpm test             # Vitest unit & property tests
pnpm build            # Build production Next.js
```

Nếu có chỉnh sửa database / SQL:
```bash
pnpm db:reset
pnpm db:test          # Chạy toàn bộ pgTAP (lưu ý: chạy trên DB trống trước khi seed demo)
pnpm db:types         # Cập nhật src/types/database.types.ts
```

---

## 4. Hướng dẫn toàn quyền Deploy & Quản trị Hạ tầng

### 4.1. Deploy Production trên Vercel (nhanh nhất, tự động theo Git)
1. **Kết nối repo GitHub:**
   - Truy cập [Vercel Dashboard](https://vercel.com/dashboard) → chọn project đã gắn với `bminhnemhoi/FoodSave` (hoặc **Add New Project** → Import `bminhnemhoi/FoodSave`).
   - File `vercel.json` đã cấu hình sẵn `pnpm@12.4.2`, vùng `hnd1` (Tokyo, gần Supabase) và Cron `/api/health` hằng ngày để giữ Supabase Free không bị ngủ.
2. **Cấu hình Environment Variables (Project Settings → Environment Variables):**
   Điền đầy đủ cho môi trường **Production** (và Preview nếu cần) theo danh sách chuẩn trong `.env.example`:
   - **Bắt buộc:**
     - `NEXT_PUBLIC_APP_URL` = `https://<domain-production-cua-ban>` (ví dụ `https://foodsavevietnam.vercel.app` hoặc domain riêng)
     - `NEXT_PUBLIC_APP_ENV` = `production`
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     - `SUPABASE_SERVICE_ROLE_KEY` *(Secret, server-only)*
     - `JOBS_HMAC_SECRET` *(trùng secret Vault `jobs_hmac_secret` trong Supabase)*
     - `IP_HASH_SECRET` *(chuỗi ngẫu nhiên ≥ 32 ký tự)*
   - **Bản đồ:**
     - `MAPS_PROVIDER` = `goong`
     - `NEXT_PUBLIC_GOONG_MAPTILES_KEY`
     - `GOONG_API_KEY` *(Secret)*
   - **Email:**
     - `NOTIFY_PROVIDER` = `smtp` (hoặc `resend` khi có tên miền riêng)
     - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` *(hoặc `RESEND_API_KEY`)*
   - **Thanh toán thật SePay (khi kích hoạt):**
     - `NEXT_PUBLIC_SEPAY_BANK`
     - `NEXT_PUBLIC_SEPAY_ACCOUNT`
     - `SEPAY_WEBHOOK_KEY` *(Secret, cấu hình trùng với API Key webhook trên SePay trỏ về `https://<domain>/api/market/sepay`)*
3. **Chuyển giao domain / project Vercel:**
   - Bản preview/production mới nhất đang trỏ tại `https://foodsavevietnam.vercel.app`.
   - Để Minh giữ toàn quyền tên miền `foodsavevietnam.vercel.app` (hoặc tên miền riêng):
     - **Cách 1 (khuyên dùng):** Khánh vào **Vercel → Project `foodsave-v2` → Settings → General → Transfer** chuyển thẳng project sang tài khoản Vercel của Minh (giữ nguyên env & domain).
     - **Cách 2:** Khánh gỡ domain khỏi project cũ; Minh gắn domain trong project Vercel của mình ở **Settings → Domains**.
4. **Deploy thủ công qua CLI (khi cần):**
   ```bash
   npx vercel login
   npx vercel link       # Chọn project trên tài khoản Vercel của Minh
   npx vercel --prod     # Deploy bản production ngay lập tức
   ```
   Sau khi gắn Git integration, mọi lệnh `git push origin main` sẽ **tự động build & deploy production**.

### 4.2. Quản trị Supabase Cloud
1. **Nhận quyền Owner:** Khánh mời tài khoản Supabase của Minh vào Organization với quyền **Owner** (hoặc Minh tạo project Supabase mới tại vùng **Tokyo `ap-northeast-1`**).
2. **Đẩy toàn bộ migration lên Supabase Cloud:**
   ```bash
   pnpm supabase login
   pnpm supabase link --project-ref <PROD_PROJECT_REF>
   pnpm supabase db push
   ```
3. **Kiểm tra cấu hình trên Supabase Dashboard:**
   - **Authentication → URL Configuration:** đặt `Site URL` = domain production, thêm `https://<domain>/**` vào `Redirect URLs`.
   - **Authentication → Providers → Phone:** bật và gắn nhà cung cấp SMS khi chuyển sang OTP thật.
   - **SQL Editor → Vault:** đảm bảo 2 secret `jobs_dispatch_url` (`https://<domain>/api/jobs/dispatch`) và `jobs_hmac_secret` khớp với Vercel.
   - **Cấp quyền Admin:**
     ```bash
     node scripts/grant-admin.mjs --email <email-cua-minh> --reason "Project owner" --env-file <file-env-cloud>
     ```
     Sau đó đăng nhập `/admin` để kích hoạt xác thực 2 bước TOTP MFA.

### 4.3. Lộ trình chuyển sang VPS Hostinger + Tên miền riêng (theo dự toán 26,3 triệu)
Khi đội ngũ mua VPS Hostinger KVM và tên miền chính thức:
1. Cài **Node.js 22/24 LTS**, `pnpm@12.4.2`, **PM2** (hoặc Docker) và **Caddy / Nginx** (tự động cấp chứng chỉ SSL Let's Encrypt).
2. Clone repo `bminhnemhoi/FoodSave`, tạo `.env.local` (chỉ lưu trên VPS, phân quyền `chmod 600`), rồi chạy:
   ```bash
   pnpm install --frozen-lockfile
   pnpm build
   pm2 start "pnpm start -p 3000" --name foodsave
   pm2 save
   ```
3. Trỏ bản ghi DNS `A` / `CNAME` của tên miền về IP VPS, reverse proxy cổng `443 → 127.0.0.1:3000`.
4. Cập nhật `NEXT_PUBLIC_APP_URL`, Supabase Auth `Site URL`, Goong allowed referrer domain, và URL webhook SePay sang tên miền mới.
5. Thiết lập GitHub Actions / cron gọi `/api/health` hoặc chuyển PostgreSQL lên tự host / gói Supabase Pro tùy lưu lượng.

---

## 5. Checklist nhận bàn giao giữa Khánh & Minh (trao đổi riêng ngoài GitHub)

- [ ] **GitHub:** Đã đẩy toàn bộ code, migration, ảnh cắt nền, tài liệu và file dự toán Excel lên nhánh `main` của `bminhnemhoi/FoodSave`.
- [ ] **Vercel:** Transfer project `foodsave-v2` (kèm domain `foodsavevietnam.vercel.app`) hoặc đồng bộ biến môi trường sang project của Minh.
- [ ] **Supabase:** Cấp quyền **Owner** cho tài khoản của Minh trên project Supabase Production.
- [ ] **Bộ biến môi trường thật (gửi qua kênh mã hóa riêng):** Supabase keys, Goong Maps keys, Gmail App Password, `JOBS_HMAC_SECRET`, `IP_HASH_SECRET`, thông tin SePay (khi kích hoạt).
- [ ] **Tài khoản demo & Admin:** Danh sách email/mật khẩu tài khoản mẫu (`Store`, `Charity`, `Volunteer`) và cấp quyền `Admin` cho email chính của Minh.
- [ ] **Kênh liên hệ hỗ trợ:** Quyền truy cập hộp thư `foodsavevietnam@gmail.com`.

Chi tiết vận hành nâng cao xem thêm tại [`docs/DEPLOYMENT.md`](DEPLOYMENT.md), [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) và [`docs/DATA-MODEL.md`](DATA-MODEL.md).
