<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/foodsave-logo-horizontal-white.svg">
  <img src="public/brand/foodsave-logo-horizontal.svg" alt="FoodSave" width="280">
</picture>

<p><strong>Cứu thực phẩm, minh bạch đến từng suất ăn.</strong></p>

<p>Nền tảng điều phối thực phẩm dư thừa từ cửa hàng tới tổ chức từ thiện: ghép đơn từ nhiều cửa hàng,<br/>tuyến lấy hàng cho tình nguyện viên, bàn giao bằng QR và sổ tác động có trích nguồn.</p>

[![Demo](https://img.shields.io/badge/demo-foodsavevietnam.vercel.app-1B6B47?logo=vercel&logoColor=white)](https://foodsavevietnam.vercel.app)
[![CI](https://github.com/bminhnemhoi/FoodSave/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/bminhnemhoi/FoodSave/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20PostGIS-3FCF8E?logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-hnd1-000000?logo=vercel&logoColor=white)

Dự án dự thi **TISPA 2026**, Giải thưởng Đổi mới sáng tạo công nghệ trong thiện nguyện bền vững<br/>(IEC – ĐHQG TP.HCM và Quỹ Khởi Sự Từ Tâm).

</div>

## Suất giải cứu, Quỹ Suất treo & Bàn giao phát triển

Trang chủ `/` giới thiệu mô hình hai vòng tròn (giải cứu suất ngon cuối ngày giảm 50% và Quỹ Suất treo 0đ minh bạch, hỗ trợ song ngữ VI/EN và cổng góp quỹ trực tiếp không cần đăng nhập). Chợ tại `/suat-cuoi-ngay` hiển thị món đang mở, đơn cá nhân và mục nhận suất treo 0đ (`/suat-cuoi-ngay?muc=ho-so`). Đăng ký đối tác tại `/doi-tac`. Luồng điều phối lô tặng nằm ở `/dieu-phoi`. Khi chạy local, `/demo` cung cấp kịch bản đổi vai và thanh toán mô phỏng.

- **Tài liệu bàn giao toàn quyền phát triển & deploy (cho Minh):** [docs/HANDOVER-MINH.md](docs/HANDOVER-MINH.md)
- **Kế hoạch Build 6 tháng & hướng dẫn demo:** [docs/KE-HOACH-BUILD.md](docs/KE-HOACH-BUILD.md)
- **Bảng dự toán Build 26,3 triệu VNĐ (Excel):** [FoodSave_DuToan_Build_26_3_Trieu.xlsx](FoodSave_DuToan_Build_26_3_Trieu.xlsx)

> [!NOTE]
> **Số liệu đo trên mã nguồn ngày 17–18/10/2026. Mã ứng dụng tương đương commit `54d2f00` (09/10/2026).**
>
> - **Đã kiểm trên production** (tài khoản giám khảo, dữ liệu demo, chạy bằng Playwright): trang công khai và vòng Xin nhận một lô: đăng lô → xin nhận → xác nhận → chuyến tình nguyện viên → bàn giao QR / mã 6 số → sổ tác động. Đăng ký và email xác thực qua Gmail SMTP đã được thử thật trên production.
> - **Đã deploy, mới kiểm E2E trên bản build production chạy local:** onboarding đầy đủ có duyệt hồ sơ của Admin (TOTP MFA), ghép đơn nhiều cửa hàng (kịch bản 50 ổ bánh từ 3 cửa hàng).
> - **Mới ở mức thiết kế:** minh chứng ảnh, báo cáo ESG theo tháng, Web Push.
> - **Chưa có pilot thật:** sổ tác động thật trên production đang là 0 kg.
>
> Chi tiết ở mục [Trạng thái và lộ trình](#trạng-thái-và-lộ-trình).

<details>
<summary><strong>English summary</strong></summary>

<br/>

FoodSave is a food-rescue coordination platform for Vietnam. Stores post surplus food lots that carry an automatic Green / Yellow / Red freshness label. Charities post needs, and a deterministic matching engine (no AI involved) proposes up to three multi-store pickup plans made only of lots that can still be reached before they expire. The charity collects the food itself or hands the trip to one or two volunteers on a mobile web app (PWA). Every handover is confirmed with a single-use QR code or a 6-digit code. Delivered kilograms go into an append-only impact ledger and are converted to CO₂e and meal equivalents with cited factors (FAO 2013, WRAP 2020).

**Stack:** Next.js 16 (App Router, React 19, TypeScript strict) on Vercel; Supabase (Postgres + PostGIS, RLS on every table, `security definer` RPCs for state changes, pg_cron, pg_net, Realtime, Storage, Auth with TOTP MFA for admins); Goong Maps; optional OpenAI photo-to-form autofill.

**Status (measured on 17–18/10/2026, application code equivalent to commit `54d2f00`):** the single-lot request loop (post → request → confirm → volunteer trip → QR / 6-digit handover → impact ledger) has been exercised in production with demo data, using Playwright and the judge accounts. Onboarding with admin review and multi-store matching are deployed but have only been tested end-to-end on a local production build. Photo proofs with face blurring, monthly ESG reports and Web Push are designed but not implemented. There is no real pilot yet. UI text is Vietnamese; code, routes and commits are English.

</details>

## Mục lục

- [Vấn đề và giải pháp](#vấn-đề-và-giải-pháp)
- [Demo](#demo)
- [Ảnh sản phẩm](#ảnh-sản-phẩm)
- [Tính năng theo vai trò](#tính-năng-theo-vai-trò)
- [Kiến trúc](#kiến-trúc)
- [Thuật toán ghép đơn](#thuật-toán-ghép-đơn)
- [Bảo mật và quyền riêng tư](#bảo-mật-và-quyền-riêng-tư)
- [Chất lượng và kiểm thử](#chất-lượng-và-kiểm-thử)
- [Công nghệ](#công-nghệ)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Bắt đầu nhanh](#bắt-đầu-nhanh)
- [Lệnh](#lệnh)
- [CI/CD và triển khai](#cicd-và-triển-khai)
- [Tài liệu](#tài-liệu)
- [Trạng thái và lộ trình](#trạng-thái-và-lộ-trình)
- [Đóng góp và quy ước](#đóng-góp-và-quy-ước)
- [Nhóm](#nhóm)
- [Bản quyền](#bản-quyền)
- [Ghi nguồn](#ghi-nguồn)

## Vấn đề và giải pháp

### Vấn đề

| Chỉ số | Giá trị | Nguồn |
|---|---|---|
| Thực phẩm bị lãng phí trên thế giới năm 2022 | 1,05 tỷ tấn (gồm cả phần không ăn được), tức 132 kg/người | UNEP Food Waste Index Report 2024 |
| Lãng phí ở hộ gia đình Việt Nam | 72 kg/người/năm (dữ liệu 2022) | UNEP Food Waste Index Report 2024 |
| Lãng phí ở bán lẻ và dịch vụ ăn uống tại Việt Nam | khoảng 44 kg và 40 kg/người/năm (ước tính mô hình của UNEP) | UNEP Food Waste Index Report 2024 |
| Mất an ninh lương thực mức vừa hoặc nặng tại Việt Nam | 10,7% dân số (bình quân 3 năm, nhãn năm 2023) | FAO, SOFI |

URL nguồn, ngày truy cập và cách đọc từng số: [docs/pitch/so-lieu-cap-thiet.md](docs/pitch/so-lieu-cap-thiet.md).

Thực phẩm dư ở cửa hàng và người cần nó thường chỉ cách nhau vài cây số. Chỗ khó nằm ở khâu điều phối:

- **Thời gian.** Khí hậu nóng ẩm, đồ nấu chín chỉ còn vài giờ. Cần biết lô nào còn kịp lấy, không chỉ lô nào còn hạn.
- **Quy mô lẻ.** Một cửa hàng hiếm khi đủ cho một nhu cầu. Tổ chức phải gom từ nhiều nơi trong một chuyến.
- **Niềm tin.** Cửa hàng cần biết hàng tới đúng nơi. Tổ chức và nhà tài trợ cần số liệu kiểm chứng được.

FoodSave nhắm vào phần dư thừa ở **bán lẻ và dịch vụ ăn uống**. Thất thoát ở nông trại và khâu chế biến nằm ngoài phạm vi.

### Giải pháp

1. **Cửa hàng đăng lô tặng.** Hệ thống gắn nhãn Xanh / Vàng / Đỏ theo hạn hiệu lực và báo cho các tổ chức trong bán kính còn đến kịp.
2. **Tổ chức đăng nhu cầu.** Engine ghép đơn đề xuất tối đa 3 phương án từ nhiều cửa hàng, chỉ gồm các lô còn đến kịp.
3. **Lấy hàng.** Tổ chức tự đến lấy, hoặc giao chuyến cho 1–2 tình nguyện viên (TNV). Điểm dừng được sắp thứ tự và theo dõi trực tiếp.
4. **Bàn giao.** Mỗi lần trao tay được xác nhận bằng QR hoặc mã 6 số dùng một lần.
5. **Ghi tác động.** Số kg đã giao được ghi vào sổ tác động chỉ thêm (append-only), quy đổi sang CO₂e và suất ăn bằng hệ số có nguồn.

Nguyên tắc xuyên suốt: **không có tính năng giả**. Số liệu hiển thị phải là số thật, hoặc gắn nhãn "Dữ liệu demo".

## Demo

| Mục | Thông tin |
|---|---|
| Production | <https://foodsavevietnam.vercel.app> (dự phòng: <https://foodsave-psi.vercel.app>). Chưa gắn tên miền riêng ([ADR-011](docs/adr/ADR-011-khong-domain-gmail-smtp.md)). |
| Health check | <https://foodsavevietnam.vercel.app/api/health> |
| Tài khoản thử | 3 vai: Cửa hàng, Tổ chức, Tình nguyện viên. Mật khẩu và hướng dẫn đăng nhập được nhóm gửi riêng cho Ban tổ chức và giám khảo, không có trong repo. Giám khảo không có tài khoản Admin. Phần duyệt hồ sơ do nhóm trình diễn bằng tài khoản Admin có MFA. |
| Dữ liệu | Mọi dữ liệu giám khảo thấy là dữ liệu demo (`is_demo`, tên hư cấu). Các cổng hiện banner "Bạn đang xem dữ liệu demo". Tổ chức demo không ghép được với cửa hàng hay tổ chức thật. Production còn vài tài khoản thử nội bộ không phải demo; sổ tác động thật đang là 0 kg. |
| Thiết bị | Laptop: Chrome, Edge hoặc Safari bản mới. Điện thoại: mở địa chỉ trên rồi chọn "Thêm vào màn hình chính" để dùng như ứng dụng. |

Trang công khai không cần đăng nhập: `/`, `/privacy`, `/terms`, `/credits`, và API `/api/public-impact`.

## Ảnh sản phẩm

Ảnh chụp từ bản build cục bộ, dùng tài khoản và tổ chức demo với tên hư cấu, không có dữ liệu người thật. QR và mã 6 số trong ảnh là token cục bộ, không dùng được trên production.

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="public/images/product/phuong-an-ghep.jpg" alt="Màn hình Phương án ghép của tổ chức: bản đồ tuyến qua 3 cửa hàng và 3 thẻ phương án 36/36, 30/36, 27/36 ổ">
      <br/><sub><strong>Phương án ghép (tổ chức, desktop).</strong> Nhu cầu 36 ổ bánh mì được ghép từ 3 lô của 3 cửa hàng còn đến kịp. Phương án 1 đáp ứng đủ 36/36 với 3 điểm dừng, khoảng 9,6 km. Thứ tự xếp: đáp ứng đủ, ít điểm dừng, tuyến ngắn.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="public/images/product/tuyen-lay-hang.jpg" alt="Chuyến lấy hàng: danh sách 2 điểm dừng theo thứ tự và tuyến xe máy trên bản đồ">
      <br/><sub><strong>Chuyến lấy hàng (tổ chức, desktop).</strong> Điểm dừng theo thứ tự, khung giờ lấy và hạn hiệu lực từng điểm, nút "Mở mã bàn giao" và "Mở Google Maps". Tuyến xe máy theo đường thật từ Goong.</sub>
    </td>
  </tr>
</table>

<table>
  <tr>
    <td width="33%" valign="top">
      <img src="public/images/product/lo-tang-cua-hang.jpg" alt="Danh sách Lô tặng của cửa hàng trên điện thoại, lô Nhãn Đỏ xếp đầu với đếm ngược">
      <br/><sub><strong>Lô tặng (cửa hàng, mobile).</strong> Lô Đỏ xếp đầu. Nhãn và đếm ngược tự cập nhật theo hạn hiệu lực.</sub>
    </td>
    <td width="33%" valign="top">
      <img src="public/images/product/ma-ban-giao.jpg" alt="Màn hình Mã bàn giao với QR lớn, mã 6 số và đồng hồ đếm ngược">
      <br/><sub><strong>Mã bàn giao (người mang hàng, mobile).</strong> QR hoặc mã 6 số, dùng một lần, hiệu lực 15 phút. Tạo mã mới thì mã đang hiện mất hiệu lực ngay.</sub>
    </td>
    <td width="33%" valign="top">
      <img src="public/images/product/tnv-diem-ke-tiep.jpg" alt="Ứng dụng tình nguyện viên: chuyến đã nhận, nút Bắt đầu chuyến và thẻ Điểm kế tiếp">
      <br/><sub><strong>Ứng dụng tình nguyện viên (mobile).</strong> Chuyến đã nhận, nút "Bắt đầu chuyến" và thẻ điểm kế tiếp với địa chỉ, khung giờ lấy.</sub>
    </td>
  </tr>
</table>

<p align="center">
  <img src="public/images/product/so-tac-dong.jpg" alt="Hai thẻ KPI trên bảng điều khiển cửa hàng, dữ liệu demo: Đỏ hoặc sắp Đỏ và Đã trao tháng 10" width="640">
  <br/><sub><strong>Bảng điều khiển cửa hàng (dữ liệu demo).</strong> Số lô đang Đỏ hoặc sẽ Đỏ trong 3 giờ tới, và số kg đã trao trong tháng lấy từ sổ tác động (chỉ tính hàng đã bàn giao tới tổ chức). Con số 35,3 kg trong ảnh là của cửa hàng demo, không phải tác động thật.</sub>
</p>

## Tính năng theo vai trò

Quy ước trạng thái:

- **Đã chạy:** nối đủ từ giao diện tới RPC và cơ sở dữ liệu, có test tự động. Phần cần phần cứng thật (camera, GPS, giữ màn hình sáng, mở app bản đồ) mới kiểm bằng giả lập trong Playwright; những dòng đó ghi thêm "chưa thử trên thiết bị thật".
- **Một phần:** đã có một phần, ghi rõ phần còn thiếu.
- **Giữ chỗ:** trang đã có trong điều hướng nhưng mới hiện thông báo "Sắp có".
- **Chưa có:** chưa có code.

Đợt UAT ngày 09/10/2026 còn 12 mục cần người thử bằng thiết bị thật, hiện chưa được kiểm ([kết quả UAT](docs/uat/results/UAT-2026-10-09.md)).

### Cửa hàng (`/store`)

| Tính năng | Trạng thái |
|---|---|
| Đăng lô: chi nhánh, danh mục, số lượng, đơn vị, kg/đơn vị, hạn sử dụng, khung lấy, ảnh, cách bảo quản (ô mô tả tự do). Có xem trước và cam kết an toàn bắt buộc. Sửa, đổi số lượng, hủy, xóa nháp | Đã chạy |
| Danh sách lô theo 3 tab Đang mở / Nháp / Đã kết thúc. Lô Đỏ xếp đầu, đếm ngược trực tiếp | Đã chạy |
| Chụp ảnh để AI điền sẵn form lô. Người dùng phải xác nhận, tối đa 20 lượt/giờ/cửa hàng, bật bằng `FEATURE_AI` | Đã chạy, chưa đo độ chính xác |
| Duyệt yêu cầu nhận: xác nhận, từ chối, đánh dấu đã đóng gói. Tự động chấp nhận theo ngưỡng tin cậy | Đã chạy |
| "Nhu cầu gần bạn" trên bản đồ, vị trí tổ chức đã làm thô | Đã chạy |
| Bàn giao: quét QR bằng camera hoặc nhập mã 6 số, đối soát từng dòng | Đã chạy; quét bằng camera chưa thử giữa 2 thiết bị thật |
| Tổng quan: lô đang mở, chờ xác nhận, Đỏ / sắp Đỏ, kg đã trao trong tháng | Đã chạy |
| Cài đặt: hồ sơ, chi nhánh và giờ mở cửa, ngày nghỉ, nhân viên, tạm ngưng, đổi thông tin pháp lý (cần Admin duyệt) | Đã chạy |
| Gọi tình nguyện viên trong chuyến (chỉ khi TNV đồng ý, mỗi lần xem số đều ghi log) | Đã chạy |
| Cảnh báo cận hạn | Một phần: có KPI "Đỏ / sắp Đỏ" trong app, chưa có thông báo cho cửa hàng trước khi lô chuyển Đỏ |
| Minh chứng, ESG | Giữ chỗ (Phase 4) |
| Quản lý tồn kho; trường an toàn thực phẩm có cấu trúc (điều kiện bảo quản, loại hạn, giờ chế biến, dị ứng) | Chưa có |

### Tổ chức từ thiện (`/charity`)

| Tính năng | Trạng thái |
|---|---|
| Kho tặng: bản đồ và danh sách lô quanh điểm nhận, gửi "Xin nhận", hủy yêu cầu | Đã chạy |
| Nhu cầu: đăng, hủy, xem tối đa 3 phương án ghép trên bản đồ, giữ chỗ cả phương án, tìm bù phần còn thiếu | Đã chạy (E2E trên bản build local) |
| Chuyến lấy hàng: tự đến lấy hoặc giao cho 1–2 TNV; đổi người, hủy chuyến, bỏ điểm, báo sự cố; theo dõi trực tiếp qua Supabase Realtime | Đã chạy |
| Mã bàn giao cho người mang hàng: QR và mã 6 số, giữ màn hình sáng khi hiện mã | Đã chạy; giữ màn hình sáng chưa thử trên thiết bị thật |
| Nhận hàng do TNV mang về: quét mã, đối soát từng dòng, ghi vào sổ tác động | Đã chạy; quét bằng camera chưa thử giữa 2 thiết bị thật |
| Quản lý tình nguyện viên: mời, tạm ngưng, thu hồi lời mời, xem sức chở | Đã chạy |
| Cài đặt: điểm nhận và giờ, chế độ hiển thị vị trí (công khai / gần đúng / ẩn), thành viên, tạm ngưng | Đã chạy |
| Minh chứng, ESG | Giữ chỗ (Phase 4) |

### Tình nguyện viên (`/volunteer`, PWA)

| Tính năng | Trạng thái |
|---|---|
| Màn Hôm nay, danh sách chuyến; nhận hoặc từ chối chuyến, bắt đầu chuyến | Đã chạy |
| Dòng thời gian điểm dừng có giờ đến dự kiến, bản đồ chuyến, nút mở Google Maps | Đã chạy; nút mở Google Maps chưa thử trên thiết bị thật |
| Check-in theo geofence 100 m. Ngoài vùng thì phải ghi lý do. Không lưu tọa độ check-in | Đã chạy; chưa thử bằng GPS thật ngoài đường |
| Hiện QR / mã 6 số cho nhân viên cửa hàng quét | Đã chạy |
| Bỏ điểm, báo sự cố | Đã chạy |
| Chia sẻ vị trí trong chuyến: có màn đồng ý, giới hạn nhịp gửi, rút lại được | Đã chạy, chưa thử trên điện thoại thật |
| Bật / tắt quyền cho tổ chức và cửa hàng xem số điện thoại trong chuyến | Đã chạy |
| Hồ sơ: phương tiện, sức chở, khu vực hoạt động (làm mờ 0,01°) | Đã chạy |

### Quản trị (`/admin`)

| Tính năng | Trạng thái |
|---|---|
| Bắt buộc TOTP MFA (`aal2`), kiểm ở cả guard ứng dụng lẫn trong cơ sở dữ liệu | Đã chạy |
| Hàng đợi duyệt hồ sơ và yêu cầu đổi thông tin; xem giấy tờ KYC qua signed URL 60 giây có ghi log; xem và xác minh số CCCD người đại diện | Đã chạy |
| Tổ chức: tìm kiếm, tạm khóa / mở khóa kèm lý do | Đã chạy |
| Giám sát lô (lọc lô sắp Đỏ), phân bổ và chuyến | Đã chạy |
| Nhật ký hoạt động (`audit_logs`, chỉ đọc) | Đã chạy |
| Trang tổng quan Admin | Giữ chỗ |
| Minh chứng, Phản ánh, ESG, Cấu hình (gồm công tắc AI) | Giữ chỗ (Phase 4) |

### Chung và trang công khai

| Tính năng | Trạng thái |
|---|---|
| Landing tĩnh; số tác động công khai qua `/api/public-impact` (loại dữ liệu demo, kèm nguồn hệ số) | Đã chạy |
| Đăng ký, đăng nhập bằng email và mật khẩu. Email xác thực do ứng dụng tự gửi qua SMTP ([ADR-012](docs/adr/ADR-012-email-xac-thuc-do-ung-dung-gui.md)). Quên và đặt lại mật khẩu | Đã chạy |
| Onboarding 5 bước cho cửa hàng và tổ chức: thông tin cơ bản, địa điểm và giờ, pháp lý và người đại diện, giấy tờ, cam kết và gửi duyệt. Tự lưu, mở lại đúng bước | Đã chạy |
| Chọn vị trí trên bản đồ (Goong autocomplete, geocode); nền bản đồ dự phòng OpenFreeMap; E2E kiểm nhãn Hoàng Sa, Trường Sa | Đã chạy |
| Lời mời thành viên theo vai trò owner / manager / staff / volunteer, giới hạn theo chi nhánh; token chỉ lưu hash, hạn 7 ngày | Đã chạy |
| Thông báo trong app (chuông, toast khi gấp) và email | Đã chạy |
| Chính sách quyền riêng tư và điều khoản phiên bản 2, bắt chấp nhận lại khi đổi phiên bản; trang ghi nguồn ảnh | Đã chạy |
| PWA: manifest, service worker tự viết ([ADR-013](docs/adr/ADR-013-pwa-service-worker-tu-viet.md)), trang báo mất mạng. Cố ý không cache dữ liệu và không xếp hàng thao tác khi offline | Đã chạy |
| Phản ánh / sự cố | Một phần: TNV và người điều phối báo được, Admin chưa có màn xử lý |
| Màn tùy chọn thông báo; Web Push | Chưa có. Đã có bảng `push_subscriptions` và handler `push` trong service worker, chưa đăng ký và chưa gửi |
| Trang tác động công khai riêng | Chưa có |

## Kiến trúc

```mermaid
flowchart LR
  subgraph users["Người dùng: trình duyệt và PWA"]
    store["Cửa hàng<br/>/store"]
    charity["Tổ chức<br/>/charity"]
    vol["Tình nguyện viên<br/>/volunteer"]
    admin["Admin, TOTP MFA<br/>/admin"]
  end

  subgraph vercel["Vercel: Next.js 16, vùng hnd1"]
    app["Server Components<br/>Server Actions + zod"]
    core["src/core<br/>nhãn, ghép đơn, tuyến, tác động<br/>TypeScript thuần, không IO"]
    jobs["Route /api/jobs/dispatch<br/>xác thực HMAC"]
    prov["Provider adapters<br/>maps, ai, notify"]
  end

  subgraph supa["Supabase Cloud, Tokyo"]
    auth["Auth<br/>email + mật khẩu, TOTP"]
    rpc["RPC security definer<br/>state machine, audit, outbox"]
    db[("Postgres + PostGIS<br/>RLS trên 38/38 bảng")]
    cron["pg_cron + pg_net"]
    rt["Realtime"]
    storage["Storage<br/>kyc: private, media"]
  end

  goong["Goong Maps<br/>tile, geocode, chỉ đường"]
  openai["OpenAI<br/>tùy chọn"]
  smtp["Gmail SMTP"]

  users -->|"HTTPS, cookie phiên"| app
  app --> core
  app -->|"anon key + phiên người dùng"| rpc
  app --> auth
  rpc --> db
  cron -->|"POST ký HMAC"| jobs
  jobs --> rpc
  app --> prov
  jobs --> prov
  prov --> goong
  prov --> openai
  prov --> smtp
  users -.->|"ảnh đã xóa EXIF"| storage
  rt -.->|"thông báo, điểm dừng"| users
```

### Các lớp

| Lớp | Thư mục | Vai trò |
|---|---|---|
| Giao diện và route | `src/app` | 5 cổng (công khai, cửa hàng, tổ chức, tình nguyện viên, Admin) cùng onboarding, auth, trang pháp lý |
| Miền nghiệp vụ | `src/features/<domain>` | 24 domain. Mỗi domain thường gồm `components/`, `actions.ts` (Server Action), `queries.ts`, `schemas.ts` (zod dùng chung client và server) |
| Lõi thuần | `src/core` | `labels`, `matching`, `routing`, `impact`, `geo`, `access`. Không import Supabase, `server/` hay `app/`, nên test được bằng property test |
| Máy chủ | `src/server` | `auth`, `db`, `email`, `jobs`, `providers`. Mọi file runtime (trừ `*.test.ts`) có `import "server-only"` |
| Cơ sở dữ liệu | `supabase/` | Migration, seed tham chiếu, pgTAP, template email |

### Nguyên tắc thiết kế

- **RLS-first** ([ADR-002](docs/adr/ADR-002-supabase-rls-first.md)). Server Action dùng client tạo từ anon key và cookie phiên của người dùng, nên RLS và `auth.uid()` áp đúng theo người gọi. Service-role key chỉ dùng ở 3 chỗ phía server: dispatcher thông báo, gửi email xác thực, hạn mức AI.
- **Chuyển trạng thái chỉ qua RPC** ([ADR-004](docs/adr/ADR-004-chuyen-trang-thai-qua-rpc.md)). Có 82 RPC `security definer` trong schema `public`. 35 RPC chuyển trạng thái chính (lô, phân bổ, chuyến, bàn giao, hồ sơ) kiểm state machine, nhận `p_client_op_id` để chống gửi trùng, ghi `audit_logs` và xếp thông báo vào outbox trong cùng transaction.
- **Nhãn tính lúc đọc** ([ADR-005](docs/adr/ADR-005-nhan-tinh-luc-doc.md)). Nhãn không lưu vào cơ sở dữ liệu. Hàm SQL `freshness_label()` và `src/core/labels` dùng chung một bộ fixture test.
- **Provider adapter** ([ADR-003](docs/adr/ADR-003-provider-adapters.md)). Bản đồ, AI và email đi qua adapter chọn bằng biến môi trường. Hiện có adapter thật cho Goong, OpenAI, SMTP, và adapter `fake` cho test.

### Nhãn tươi

Hạn hiệu lực là mốc sớm nhất trong ba mốc: hạn sử dụng, hết khung lấy, giờ đóng cửa của chi nhánh. Hạn chỉ có ngày được tính đến 23:59 giờ Việt Nam. Ngưỡng nhãn phiên bản 1:

| Loại thực phẩm | Xanh | Vàng | Đỏ |
|---|---|---|---|
| Nấu chín, bánh tươi | còn hơn 12 giờ | 4–12 giờ | dưới 4 giờ |
| Tươi sống, sữa | còn hơn 72 giờ | 24–72 giờ | dưới 24 giờ |
| Đóng gói | còn hơn 7 ngày | 3–7 ngày | dưới 3 ngày |

### Luồng sự kiện và thông báo

```mermaid
flowchart LR
  rpc["RPC đổi trạng thái<br/>một transaction"] -->|"private.audit + private.enqueue"| outbox[("notification_outbox")]
  outbox -->|"trigger AFTER INSERT"| kick["private.kick_dispatch"]
  tick["pg_cron fs_dispatch_tick<br/>mỗi phút, khi còn việc"] --> kick
  kick -->|"pg_net POST<br/>x-fs-signature: HMAC-SHA256"| api["Route /api/jobs/dispatch<br/>trên Vercel"]
  api -->|"dispatch_outbox"| notif[("notifications")]
  api -->|"claim_email_deliveries"| smtp["Gmail SMTP"]
  notif -->|"Realtime postgres_changes<br/>lọc theo user_id"| bell["Chuông + toast"]
```

- pg_net xếp request vào bảng trong cùng transaction, nên transaction rollback thì không có request nào được gửi.
- `/api/jobs/dispatch` kiểm chữ ký bằng `timingSafeEqual`, từ chối request lệch quá 300 giây và body lớn hơn 4 KB.
- Lô mới được báo theo đợt công bằng (mặc định 3 đợt, cách nhau 5 phút) cho các tổ chức trong bán kính còn đến kịp. Tổ chức demo chỉ nhận thông báo về cửa hàng demo.

**6 job pg_cron** (giờ UTC):

| Job | Lịch | Việc |
|---|---|---|
| `fs_dispatch_tick` | mỗi phút | Gọi dispatcher khi outbox còn việc |
| `fs_expire_requests` | mỗi phút | Hết hạn yêu cầu giữ chỗ |
| `fs_close_offers` | mỗi phút | Đóng lô quá hạn hiệu lực |
| `fs_turned_red` | mỗi phút | Phát sự kiện lô vừa chuyển Đỏ |
| `fs_purge` | 19:30 hằng ngày | Xóa dữ liệu hết thời hạn lưu giữ |
| `fs_purge_notifications` | 19:40 hằng ngày | Dọn thông báo cũ |

### Máy trạng thái

| Đối tượng | Trạng thái |
|---|---|
| Lô (offer) | `draft → open ↔ fully_allocated → completed / expired / cancelled` |
| Phân bổ (allocation) | `requested → confirmed → assigned → picked_up → delivered`; thêm `rejected`, `expired`, `cancelled` |
| Chuyến (pickup) | `planned ↔ assigned → in_progress → completed`; thêm `cancelled` |
| Điểm dừng (stop) | `pending → arrived → done`, hoặc `skipped` |

Sơ đồ đầy đủ và ma trận RLS: [docs/DATA-MODEL.md](docs/DATA-MODEL.md).

### Vòng lõi (chuyến có tình nguyện viên)

```mermaid
sequenceDiagram
  autonumber
  actor CH as Cửa hàng
  actor TC as Tổ chức
  actor TNV as Tình nguyện viên
  participant FS as FoodSave (RPC + RLS)

  CH->>FS: Đăng lô (create_offer, publish_offer)
  FS-->>TC: Báo lô mới theo đợt, chỉ tổ chức còn đến kịp
  TC->>FS: Đăng nhu cầu, xem tối đa 3 phương án ghép
  TC->>FS: Chọn phương án (reserve_bundle)
  CH->>FS: Xác nhận, đóng gói (confirm_allocation, mark_allocation_packed)
  TC->>FS: Giao chuyến cho 1–2 TNV (assign_pickup)
  TNV->>FS: Nhận chuyến, bắt đầu, check-in geofence 100 m
  TNV->>CH: Đưa QR hoặc mã 6 số, hiệu lực 15 phút
  CH->>FS: Quét mã, đối soát từng dòng (consume_handover_token)
  TNV->>TC: Mang hàng về điểm nhận
  TC->>FS: Quét mã nhận hàng (record_dropoff)
  FS->>FS: Ghi sổ tác động chỉ thêm: kg, CO₂e, suất ăn
```

## Thuật toán ghép đơn

Engine ghép đơn là TypeScript thuần trong `src/core/matching`, **tất định và không dùng AI** ([ADR-007](docs/adr/ADR-007-thuat-toan-ghep-don.md)). Cùng đầu vào luôn cho cùng kết quả. Phiên bản thuật toán (`match-v1`) được lưu kèm mỗi phương án.

1. **Lọc ứng viên bằng SQL.** RPC `match_candidates` dùng PostGIS và hàm `private.feasibility` để giữ lại các lô còn đến kịp trước hạn hiệu lực, tối đa 15 ứng viên. Thời gian di chuyển ước lượng theo đường chim bay × 1,4, tốc độ xe máy 18 km/h, cộng 10 phút đệm mỗi điểm.
2. **Gộp lô theo điểm cửa hàng (chi nhánh) và chấm điểm từng điểm:** `0,4 × độ gấp + 0,3 × độ gần + 0,2 × khớp số lượng + 0,1 × độ tin cậy`. Một điểm dừng có thể gồm nhiều lô. Độ gấp dùng mốc 12, 72 hoặc 168 giờ tùy loại thực phẩm.
3. **Duyệt tổ hợp chính xác** trên 12 điểm cửa hàng điểm cao nhất, mỗi tổ hợp tối đa 3 điểm: C(12,1) + C(12,2) + C(12,3) = 298 tổ hợp. Nếu chưa đủ, mở rộng tham lam tới 5 điểm dừng.
4. **Chia số lượng theo FEFO:** lô có hạn hiệu lực sớm hơn được lấy trước. Hòa thì xét điểm lô, rồi đến `offer_id`.
5. **Xếp hạng phương án:** đáp ứng đủ, rồi ít điểm dừng, rồi ít km, rồi điểm trung bình cao. Trả tối đa 3 phương án. Ứng viên bị loại được trả kèm lý do.
6. **Sắp tuyến** (`src/core/routing`): tối đa 5 điểm thì thử mọi hoán vị (tối đa 120); nhiều hơn thì dùng láng giềng gần nhất và "hạn sớm trước", cải thiện bằng 2-opt. Khi mọi điểm đều công khai, tuyến xe máy thật được lấy từ Goong Directions.
7. **Chia cho 2 tình nguyện viên:** duyệt mọi cách chia 2 nhóm (n ≤ 10 điểm), cân bằng theo thời gian. `capacity_kg` dùng để cảnh báo quá tải.

Property test (`fast-check`) kiểm 10 thuộc tính P1–P10 của engine, trong đó có so sánh với kết quả vét cạn.

## Bảo mật và quyền riêng tư

Thiết kế bám theo Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025. Phần pháp lý chưa được chuyên gia rà soát (xem "Việc còn mở" bên dưới). Chi tiết: [docs/SECURITY-PRIVACY.md](docs/SECURITY-PRIVACY.md).

**Phân quyền và toàn vẹn dữ liệu**

- RLS bật trên **38/38 bảng** (37 bảng `public`, 1 bảng `private`). Có 71 policy: 65 trên bảng `public`, 6 trên `storage.objects` cho bucket `kyc` và `media`. Bảng `private` không có policy nào, mọi quyền bị thu hồi. Một pgTAP test kiểm rằng mọi bảng `public` bật RLS, mọi hàm `security definer` đặt `search_path`, và không hàm nào cấp quyền thực thi cho `PUBLIC`.
- Vai trò không bao giờ lấy từ metadata do client gửi. Admin chỉ được cấp qua RPC `grant_platform_admin` (bằng service role qua `scripts/grant-admin.mjs`, hoặc do một admin đã đạt `aal2`), luôn ghi audit.
- Admin bắt buộc TOTP MFA. Hàm `private.is_admin()` trong cơ sở dữ liệu yêu cầu JWT `aal2`, không chỉ kiểm ở giao diện.
- Trigger `guard_privileged_columns` chặn người dùng tự sửa cột đặc quyền như `platform_role`, `status`, `trust_score`.
- Sổ tác động chỉ thêm, không sửa: trigger `ledger_immutable` chặn UPDATE và DELETE (ngoại lệ duy nhất: `demo_reset()` được xóa dòng `is_demo`); mỗi dòng bàn giao có tối đa 1 credit; sửa sai bằng dòng `reversal`. `audit_logs` và bảng hệ số cũng không sửa được.

**Bàn giao QR**

- Token 32 byte ngẫu nhiên kèm mã 6 số. Cơ sở dữ liệu chỉ lưu hash SHA-256, và hai cột hash không được cấp quyền đọc.
- Hiệu lực 15 phút, dùng một lần. Khóa sau 5 lần nhập sai. Phát mã mới thì mã cũ hết hiệu lực. Tối đa 10 lần phát mã mỗi 10 phút cho một điểm dừng.
- Kiểm soát kép: người quét phải khác người phát mã (CHECK trong bảng và kiểm lại trong RPC).

**Dữ liệu nhạy cảm**

- **Giấy tờ KYC** nằm ở bucket private `kyc` (tối đa 10 MB, chỉ PDF, JPEG, PNG, WebP). Admin xem qua signed URL sống 60 giây; lượt xem được ghi log trước khi ký URL.
- **CCCD người đại diện:** **không bao giờ thu ảnh CCCD**. Số CCCD 12 chữ số lưu trong schema `private` (có RLS, thu hồi mọi quyền của `anon` và `authenticated`, không lộ qua PostgREST). Chủ tổ chức chỉ thấy dạng che. Admin xem số đầy đủ qua RPC riêng, mỗi lần xem đều ghi audit, tối đa 30 lần/giờ. Số đầy đủ bị xóa 30 ngày sau khi tổ chức đóng hoặc bị từ chối.
- **Vị trí:** điểm nhận đặt chế độ ẩn hoặc gần đúng không bao giờ lộ tọa độ thật. Vị trí TNV chỉ chia sẻ trong chuyến khi đã đồng ý, rút lại được. Check-in không lưu tọa độ.
- **Ảnh** được mã hóa lại qua canvas trên thiết bị trước khi tải lên, để xóa EXIF và GPS.

**Hạ tầng**

- Service-role key chỉ được đọc trong `src/server/**`; mọi file runtime ở đó (trừ `*.test.ts`) có `import "server-only"`.
- Production trả header HSTS (`max-age=63072000; includeSubDomains; preload`) và `X-Frame-Options: DENY`.
- Các lỗi bảo mật B1–B8 của bản cũ đều có test hồi quy bằng pgTAP, unit hoặc E2E (theo [báo cáo gate G1](docs/phase-reports/G1.md)).

**Việc còn mở (phải xong trước pilot thật)**

1. Chưa soạn hồ sơ đánh giá tác động xử lý dữ liệu cá nhân (Mẫu 09, NĐ 356). FoodSave xử lý vị trí tình nguyện viên nên không thuộc diện miễn trừ (rủi ro R17 trong [ROADMAP](docs/ROADMAP.md)).
2. Chưa có hồ sơ chuyển dữ liệu cá nhân ra nước ngoài (Mẫu 10): dữ liệu lưu ở Supabase và Vercel vùng Tokyo, email đi qua Gmail, ảnh thực phẩm (đã xóa EXIF) được gửi tới OpenAI (Mỹ) khi bật AI.
3. Điều khoản, chính sách và mẫu đồng ý chưa được người có chuyên môn pháp lý rà soát.

**Báo cáo lỗ hổng bảo mật:** vui lòng không đăng chi tiết lỗ hổng trong issue công khai. Hãy mở một issue ngắn với tiêu đề "Liên hệ bảo mật" (không kèm chi tiết), nhóm sẽ liên hệ lại qua kênh riêng.

## Chất lượng và kiểm thử

Số liệu đo ngày 17–18/10/2026 trên mã ứng dụng tương đương commit `54d2f00` (09/10/2026).

### Kết quả kiểm thử

| Hạng mục | Kết quả | Ghi chú |
|---|---|---|
| Unit và property test (Vitest, fast-check) | 69 file, **785 pass**, 2 skip, 0 lỗi | Chạy cục bộ ngày 18/10 |
| Coverage `src/core` | lines 99,85%, branches 97,5%, functions 100% | Đo cục bộ ngày 18/10 bằng `pnpm test --coverage`. Ngưỡng trong `vitest.config.mts`: lines 90%, functions 90%, branches 85%. CI chưa áp ngưỡng này, xem ghi chú bên dưới |
| pgTAP | 111 file, **2.553 test pass** | Job `Migrations · pgTAP` trên CI, commit `54d2f00` |
| E2E (Playwright + axe) | 49 spec chạy local: 211 test × 2 project = 422 test, trong đó 13 × 2 test UAT production tự skip nếu không đặt `UAT_PROD` hoặc `UAT_PUBLIC`. Thêm 1 spec production | Project `desktop` (1440×900) và `mobile` (giả lập Pixel 7). Lần chạy toàn bộ có ghi lại gần nhất: 09/10/2026, 322 test pass với bộ test lúc đó; các bài lỗi do máy quá tải chạy lại thì xanh. Chưa chạy lại toàn bộ trên `54d2f00`. Chưa có trên CI |
| Typecheck, lint, production build | Đạt | Chạy cục bộ ngày 17/10, trên các file có trong git |
| Lighthouse landing trên production | mobile 91–92, desktop 97; Accessibility, Best Practices, SEO 100 | Đo ngày 09/10/2026, Lighthouse 12 |
| UAT P1–P3 | 107 mục: 84 đạt, 6 lỗi (đã sửa và deploy), 12 cần người thật thử, 5 chưa có | Chạy ngày 09/10 bởi agent AI bằng Playwright, chưa phải người thật. Chưa có chữ ký UAT ([kết quả](docs/uat/results/UAT-2026-10-09.md)) |

Ghi chú về CI:

- Lần chạy CI trên commit `54d2f00` (09/10/2026): job `Migrations · pgTAP` xanh. Job `Lint · Typecheck · Unit · Build` dừng ở bước `pnpm format:check` vì 4 file chưa định dạng Prettier (không đổi logic), nên lint, typecheck, unit và build không chạy trên CI ở lần đó. Bản sửa định dạng đi cùng commit cập nhật README này. Trạng thái CI hiện tại: xem badge ở đầu trang.
- `ci.yml` đang gọi `pnpm test -- --coverage`. Với pnpm 12, dấu `--` được chuyển nguyên cho Vitest nên cờ `--coverage` không có tác dụng, và CI chưa kiểm ngưỡng coverage. Đã xác nhận cục bộ rằng `pnpm test --coverage` chạy đúng và vượt ngưỡng; việc đổi lệnh trong `ci.yml` đang chờ.

### Quy mô mã nguồn

Đếm trên commit `54d2f00`.

| Chỉ số | Số lượng |
|---|---|
| Migration SQL | 26 |
| Bảng | 38, RLS bật 38/38 |
| Policy RLS | 71 (65 trên bảng `public`, 6 trên `storage.objects`) |
| Enum | 35 |
| Hàm SQL | 209 (174 hàm `security definer`, trong đó 82 RPC `public`) |
| RPC idempotent qua `p_client_op_id` | 35 |
| Trigger | 42 |
| Job pg_cron | 6 |
| Trang (`page.tsx`) | 57, gồm 4 trang `/dev/*` trả 404 trên production |
| Route handler | 5: 3 API (`/api/health`, `/api/jobs/dispatch`, `/api/public-impact`) và 2 auth (`/auth/callback`, `/auth/confirm`) |
| ADR | 13, cả 13 ở trạng thái Accepted |
| Commit | 52 (07/10 – 09/10/2026, đến `54d2f00`) |

## Công nghệ

| Nhóm | Công nghệ |
|---|---|
| Ứng dụng | Next.js 16.3 (App Router, Turbopack, Server Actions), React 19.2, TypeScript strict, pnpm 12 |
| Giao diện | Tailwind CSS 4, shadcn/ui trên Radix (`radix-ui`), lucide-react, sonner, react-hook-form + zod 4, input-otp, next-themes |
| Bản đồ | MapLibre GL 6 qua `react-map-gl`, Goong (tile, autocomplete, geocode, chỉ đường, ma trận khoảng cách), nền dự phòng OpenFreeMap |
| QR | `qrcode` để tạo mã, `@zxing/browser` để quét bằng camera |
| Dữ liệu | Supabase: Postgres + PostGIS, RLS, pg_cron, pg_net, Vault, Auth (TOTP MFA), Storage, Realtime |
| Email | Gmail SMTP qua nodemailer ([ADR-011](docs/adr/ADR-011-khong-domain-gmail-smtp.md)) |
| AI (tùy chọn) | OpenAI `gpt-5.4-mini`, structured output kiểm bằng zod ([ADR-010](docs/adr/ADR-010-ai-openai.md)). Chỉ dùng để điền sẵn form lô từ ảnh |
| Kiểm thử | Vitest 5 (coverage v8), fast-check, Playwright 1.63, `@axe-core/playwright`, pgTAP |
| Hạ tầng | Vercel (vùng `hnd1`), Supabase Cloud (Tokyo), GitHub Actions. Lộ trình sau giải: AWS ([docs/AWS-MIGRATION.md](docs/AWS-MIGRATION.md)) |

## Cấu trúc thư mục

```text
.
├── .github/workflows/   ci.yml, keepalive.yml
├── .claude/             skill, agent, hook cho Claude Code
├── docs/                PRD, kiến trúc, data model, design system, bảo mật, ESG, test, deploy, ADR, UAT
├── public/              brand/, images/, icons/, sw.js
├── scripts/             seed-demo, demo-reset, grant-admin, with-test-lock, lib/demo/
├── supabase/
│   ├── migrations/      26 migration SQL
│   ├── seed/            dữ liệu tham chiếu (cài đặt, danh mục, ngưỡng nhãn, hệ số tác động)
│   ├── templates/       template email của Supabase Auth
│   └── tests/           pgTAP: tables/, rpc/, regression/
├── tests/
│   └── e2e/             Playwright theo vai trò và theo luồng
└── src/
    ├── app/             (auth) (legal) store/ charity/ volunteer/ admin/ onboarding/ invite/ api/ auth/ offline/
    │                    dev/ (trang thử nghiệm, 404 trên production)
    ├── components/      ui/ layout/ map/ labels/ qr/ forms/ charts/ brand/ pwa/ illustrations/
    ├── core/            labels/ matching/ routing/ impact/ geo/ access/   (TypeScript thuần, không IO)
    ├── features/        24 domain: offers, needs, pickups, handover, impact, notifications, org-reviews, ...
    ├── server/          auth/ db/ email/ jobs/ providers/{ai,maps,notify}   ("server-only")
    ├── lib/             env.client, format, image, supabase client
    └── types/           database.types.ts (sinh từ Supabase)
```

## Bắt đầu nhanh

### Yêu cầu

| Công cụ | Phiên bản |
|---|---|
| Node.js | 22 hoặc 24 LTS (CI dùng Node 24) |
| pnpm | 12.4.2, bật qua Corepack (`corepack enable`). Trên Windows, chạy lệnh này trong PowerShell quyền Admin. Node 25 trở lên không còn kèm Corepack: chạy `npm i -g corepack` trước, hoặc cài thẳng pnpm 12.4.2 |
| Docker Desktop | Cấp ít nhất 4 GB RAM; trên Windows dùng backend WSL 2 |
| Supabase CLI | Có sẵn trong `devDependencies`, gọi bằng `pnpm supabase` |

### Cài đặt và chạy

```bash
git clone https://github.com/bminhnemhoi/FoodSave.git
cd FoodSave
corepack enable
pnpm install

pnpm db:start                 # Supabase local trên Docker
pnpm db:reset                 # chạy toàn bộ migration + seed dữ liệu tham chiếu
cp .env.example .env.local    # điền giá trị, xem mục Biến môi trường
pnpm seed:demo --local        # tùy chọn: tổ chức, lô, nhu cầu demo với tên hư cấu
pnpm dev                      # http://localhost:3000
```

`seed:demo` in mật khẩu ngẫu nhiên của các tài khoản demo **một lần** ở cuối lệnh. Muốn đặt cố định: `pnpm seed:demo --local --judge-password <mật-khẩu> --team-password <mật-khẩu>`. Email demo dùng miền `@foodsave.test` (không gửi được thư).

### Biến môi trường

Danh sách đầy đủ có trong [.env.example](.env.example). Nguồn chuẩn là schema zod ở `src/server/env.ts` (biến phía server) và `src/lib/env.client.ts` (biến `NEXT_PUBLIC_*`). Bảng biến trong `docs/DEPLOYMENT.md` §8.1 có phần chưa cập nhật. Tối thiểu để chạy local:

| Biến | Giá trị local |
|---|---|
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` |
| `NEXT_PUBLIC_APP_ENV` | `local` |
| `NEXT_PUBLIC_SUPABASE_URL` | `API_URL` trong kết quả `pnpm supabase status -o env` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `ANON_KEY` (hoặc `PUBLISHABLE_KEY`) trong cùng kết quả |
| `SUPABASE_SERVICE_ROLE_KEY` | `SERVICE_ROLE_KEY` (hoặc `SECRET_KEY`) trong cùng kết quả |
| `MAPS_PROVIDER` | `goong` (cần `GOONG_API_KEY` và `NEXT_PUBLIC_GOONG_MAPTILES_KEY`), hoặc `fake` khi chưa có key |
| `NOTIFY_PROVIDER` | `smtp`. Để thư rơi vào Mailpit local, đặt `SMTP_HOST=127.0.0.1`, `SMTP_PORT=54325` |
| `FEATURE_AI` | `false`, trừ khi có `OPENAI_API_KEY` |
| `JOBS_HMAC_SECRET` | Tùy chọn ở local. Chuỗi ≥ 16 ký tự (ví dụ `openssl rand -hex 32`), phải trùng secret Vault `jobs_hmac_secret`. Thiếu biến này thì `/api/jobs/dispatch` trả 503 |

Lưu ý:

- `NEXT_PUBLIC_*` lộ ra trình duyệt, chỉ đặt giá trị công khai. Không commit `.env.local`.
- **Không tạo `.env.production.local`** trên máy dev: `next start` tự nạp file này nên E2E có thể gọi nhầm Supabase cloud. Giá trị cloud để trong một file riêng và chỉ truyền tường minh cho script qua `--env-file`.
- Ở local, mặc định không có secret Vault nên thông báo trong app và email nằm ở trạng thái `pending` trong outbox. Muốn chạy thông báo: đặt `JOBS_HMAC_SECRET`, chạy app ở cổng 3000, rồi tạo hai secret Vault `jobs_dispatch_url` = `http://host.docker.internal:3000/api/jobs/dispatch` và `jobs_hmac_secret` (cùng giá trị). Hướng dẫn: [DEPLOYMENT §4.4](docs/DEPLOYMENT.md#44-secret-cho-job-vault--dispatcher-thông-báo-p2-14-chạy-một-lần-cho-mỗi-project-trong-sql-editor).
- Muốn vào `/admin`: đăng ký tài khoản, chạy `node scripts/grant-admin.mjs --email <email> --reason "<lý do>" --env-file .env.local`, rồi đăng ký TOTP khi đăng nhập `/admin` ([DEPLOYMENT §5.6](docs/DEPLOYMENT.md#56-cấp-quyền-admin-chạy-một-lần-cho-mỗi-project)).

### Địa chỉ local

| Dịch vụ | URL |
|---|---|
| Ứng dụng | <http://localhost:3000> |
| Supabase API | <http://127.0.0.1:54321> |
| Postgres | `127.0.0.1:54322` |
| Supabase Studio | <http://127.0.0.1:54323> |
| Mailpit (hộp thư local) | <http://127.0.0.1:54324> |

## Lệnh

| Lệnh | Việc |
|---|---|
| `pnpm dev` | Chạy Next.js dev server. `predev` tự chép worker MapLibre vào `public/` |
| `pnpm build`, `pnpm start` | Build và chạy bản production |
| `pnpm lint` | ESLint toàn repo |
| `pnpm typecheck` | `next typegen && tsc --noEmit` |
| `pnpm format`, `pnpm format:check` | Prettier ghi đè / chỉ kiểm |
| `pnpm test`, `pnpm test:watch` | Vitest: unit và property test |
| `pnpm test:e2e` | Playwright; tự build và chạy app nếu chưa đặt `E2E_BASE_URL` |
| `pnpm db:start`, `pnpm db:stop` | Bật / tắt Supabase local |
| `pnpm db:reset` | Áp lại toàn bộ migration và seed trên DB **local** |
| `pnpm db:test` | Chạy pgTAP (`supabase test db`) |
| `pnpm db:types` | Sinh `src/types/database.types.ts` từ DB local |
| `pnpm seed:demo --local` | Seed dữ liệu demo, chạy lại nhiều lần được |
| `pnpm demo:reset --local` | Xóa toàn bộ dữ liệu `is_demo` rồi seed lại; dữ liệu thật giữ nguyên |

Chạy trên cloud, `seed:demo` và `demo:reset` bắt buộc `--env-file <file> --yes`, và thêm `--allow-prod` nếu đích có tổ chức thật đã duyệt.

### Chạy kiểm thử

```bash
pnpm test                               # unit + property
pnpm test --coverage                    # kèm coverage và ngưỡng src/core
pnpm db:reset && pnpm db:test           # pgTAP: cần DB vừa reset, chưa seed demo
pnpm exec playwright install chromium   # một lần, trước lần chạy E2E đầu tiên
pnpm test:e2e                           # E2E, cần Supabase local đang chạy và đã db:reset
```

- Bộ pgTAP giả định DB trống (đếm toàn bảng, quét mọi dòng audit và outbox, kiểm "admin cuối cùng"). Chạy pgTAP sau `seed:demo` hoặc sau khi đã cấp quyền admin sẽ cho lỗi sai. Chạy xong muốn có lại dữ liệu demo thì chạy `pnpm seed:demo --local`.
- pgTAP và E2E dùng chung Supabase local, nên khi nhiều phiên làm việc song song, bọc lệnh bằng `scripts/with-test-lock.mjs` để mỗi lúc chỉ một lệnh chạy, ví dụ `node scripts/with-test-lock.mjs pnpm test:e2e tests/e2e/needs`.
- Spec cần key tile Goong tự skip khi không có key; nhãn Hoàng Sa, Trường Sa trên nền dự phòng vẫn được kiểm.
- Spec production (`tests/e2e/prod`) chỉ chạy khi đặt `E2E_PROD=1`, `E2E_BASE_URL` và `DEMO_JUDGE_PASSWORD`. Spec UAT production (`tests/e2e/uat/uat-prod.spec.ts`) cần `UAT_PROD=1`, hoặc `UAT_PUBLIC=1` cho phần trang công khai.

## CI/CD và triển khai

### CI (`.github/workflows/ci.yml`)

Chạy trên mọi pull request và mọi push vào `main` hoặc `release`:

| Job | Các bước |
|---|---|
| `Lint · Typecheck · Unit · Build` | Node 24, `pnpm install --frozen-lockfile` → `format:check` → `lint` → `typecheck` → `test -- --coverage` (cờ coverage hiện chưa có tác dụng) → `build` |
| `Migrations · pgTAP` | `supabase start` → `db reset` (migration + seed) → `db lint` cho schema `public` và `private` → `supabase test db` |

E2E chưa có trong CI, đang chạy trên máy với Supabase local. Kết quả lần chạy CI gần nhất: xem ghi chú ở mục [Chất lượng và kiểm thử](#chất-lượng-và-kiểm-thử).

### Triển khai đang chạy

| Thành phần | Cấu hình |
|---|---|
| Ứng dụng | Vercel, tích hợp Git: push vào `main` thì deploy production <https://foodsave-psi.vercel.app>. Vùng `hnd1` (Tokyo), cạnh Supabase. Cài và build bằng pnpm 12.4.2 (`vercel.json`) |
| Cơ sở dữ liệu | Một project Supabase Cloud ở Tokyo. Chưa có môi trường staging |
| Migration | Chỉ thêm migration mới, không sửa migration đã lên `main`. Quy trình: [DEPLOYMENT §6](docs/DEPLOYMENT.md#6-luồng-migration) |
| Keepalive | Vercel Cron gọi `/api/health` mỗi ngày theo lịch `17 1 * * *` (UTC) trong `vercel.json`. Route này đọc 1 dòng từ cơ sở dữ liệu nên giữ project Supabase gói Free không bị tạm dừng. Workflow GitHub Actions `keepalive.yml` đã có nhưng chưa cấu hình secret, nên hiện bỏ qua bước ping |
| Theo dõi | `/api/health` trả trạng thái kết nối cơ sở dữ liệu. Chưa tích hợp Sentry |

`docs/DEPLOYMENT.md` mô tả thêm thiết kế mục tiêu (staging riêng, phát hành qua nhánh `release` và tag). Phần đó chưa áp dụng.

## Tài liệu

| Tài liệu | Nội dung |
|---|---|
| [docs/HANDOVER-MINH.md](docs/HANDOVER-MINH.md) | Hướng dẫn bàn giao toàn quyền phát triển, cấu hình env, deploy Vercel / Supabase / VPS Hostinger |
| [docs/KE-HOACH-BUILD.md](docs/KE-HOACH-BUILD.md) | Kịch bản trình diễn 3 phút, kế hoạch Build 6 tháng và vận hành SePay / OTP |
| [docs/PRD.md](docs/PRD.md) | Yêu cầu sản phẩm, user story, acceptance criteria |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Kiến trúc, provider adapter, luồng request |
| [docs/adr/](docs/adr/) | 13 quyết định kiến trúc, ADR-001 đến ADR-013 |
| [docs/DATA-MODEL.md](docs/DATA-MODEL.md) | Schema, enum, state machine, RPC, ma trận RLS |
| [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) | Token, component, mẫu tương tác, văn phong tiếng Việt |
| [docs/SECURITY-PRIVACY.md](docs/SECURITY-PRIVACY.md) | Bảo mật, dữ liệu cá nhân, truy vết lỗi của bản cũ |
| [docs/ESG-METHODOLOGY.md](docs/ESG-METHODOLOGY.md) | Công thức và nguồn hệ số tác động |
| [docs/TESTING.md](docs/TESTING.md) | Chiến lược kiểm thử |
| [docs/uat/](docs/uat/) | Checklist UAT theo phase và kết quả |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Môi trường, biến môi trường, deploy, vận hành |
| [docs/AWS-MIGRATION.md](docs/AWS-MIGRATION.md) | Kế hoạch chuyển sang AWS sau giải |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Tiến độ, gate, danh sách cắt, sổ rủi ro |
| [docs/phase-reports/](docs/phase-reports/) | Báo cáo gate G0, G1 |
| [docs/pitch/so-lieu-cap-thiet.md](docs/pitch/so-lieu-cap-thiet.md), [ke-hoach-6-thang.md](docs/pitch/ke-hoach-6-thang.md), [mo-hinh-ben-vung.md](docs/pitch/mo-hinh-ben-vung.md) | Hồ sơ dự thi: số liệu cấp thiết, kế hoạch 6 tháng, mô hình bền vững |

Một số mục trong `TESTING.md` và `DEPLOYMENT.md` mô tả thiết kế mục tiêu chưa áp dụng. Khi tài liệu lệch với cấu hình, `package.json`, `.github/workflows/`, `playwright.config.ts` và schema env (`src/server/env.ts`, `src/lib/env.client.ts`) là chuẩn.

## Trạng thái và lộ trình

Tính đến ngày 17/10/2026. Nguồn: [docs/ROADMAP.md](docs/ROADMAP.md) và đối chiếu mã nguồn.

### Theo năng lực

| Trạng thái | Năng lực |
|---|---|
| **Đã chạy** | Đăng ký và onboarding có duyệt KYC; đăng lô với nhãn Xanh / Vàng / Đỏ; kho tặng và yêu cầu nhận; ghép đơn nhiều cửa hàng (E2E trên bản build local); chuyến lấy hàng với 1–2 TNV và theo dõi trực tiếp; bàn giao QR / mã 6 số; sổ tác động và bộ đếm công khai; thông báo trong app và email; AI điền form lô (sau feature flag); PWA cài được; bảng duyệt, giám sát và nhật ký của Admin |
| **Một phần** | Phản ánh / sự cố (chưa có màn xử lý cho Admin); cảnh báo cận hạn (chỉ có KPI trong app); công tắc AI (đọc từ cài đặt, chưa có giao diện); chia sẻ vị trí TNV, quét QR giữa 2 máy, check-in GPS, giữ màn hình sáng và mở Google Maps (đã có code và E2E giả lập, chưa có người thử trên thiết bị thật) |
| **Thiết kế, chưa làm** | Minh chứng ảnh làm mờ khuôn mặt phía client ([ADR-008](docs/adr/ADR-008-lam-mo-mat-phia-client.md), đã Accepted); báo cáo ESG theo tháng; trang tác động công khai; Web Push; hàng đợi thao tác offline; AI kiểm minh chứng và tóm tắt ESG; Sentry |
| **Chưa có** | Pilot thật với cửa hàng và tổ chức; quản lý tồn kho; trường an toàn thực phẩm có cấu trúc; chuyển nhanh vai trò cho tài khoản demo |

### Theo phase

ROADMAP ghi phase hiện tại là **P3 Ghép đơn và điều phối, khoảng 85%**. Cột "Task đã tick" đếm dấu `[x]` trong ROADMAP; một số task đã có code nhưng chưa được tick.

| Phase | Nội dung chính | Kế hoạch | Task đã tick | Ghi chú |
|---|---|---|---|---|
| P0 Nền móng | Scaffold, schema nền, CI, deploy, ADR | 07–11/10 | 14/23 | Gate G0: đạt có điều kiện |
| P1 Onboarding và tin cậy | Wizard, duyệt hồ sơ, MFA, lời mời | 12–15/10 | 10/13 | Gate G1: đạt kỹ thuật, chờ UAT người thật |
| P2 Vòng lõi | Lô, nhãn, yêu cầu, QR, sổ tác động, thông báo, dữ liệu demo | 16–27/10 | 11/19 | Phần lớn đã có code |
| P3 Ghép đơn và điều phối | Ghép đơn, chuyến, ứng dụng TNV, Realtime | 28/10–08/11 | 11/14 | P3-05 chờ review UX; P3-06 đã có code (đợt công bằng) nhưng chưa tick; còn gate G3 (P3-14) |
| P4 Minh bạch và ESG | Minh chứng làm mờ mặt, dashboard và báo cáo ESG, trang tác động, phản ánh | 09–17/11 | 0/12 | Chưa bắt đầu |
| P5 Hoàn thiện | Web Push, offline, AI minh chứng, Lighthouse CI, E2E trên CI, security review, Sentry | 18–22/11 | 0/14 | Chưa bắt đầu. Một số phần PWA đã có |
| P6 Chung kết | Sửa lỗi, dữ liệu demo cuối, tập dượt | 23/11 → chung kết | 0/7 | Chưa bắt đầu |

Chưa gate nào được đóng chính thức và chưa có tag phát hành. Mốc kế tiếp: **M1 ngày 27/10/2026**, G3 ngày 08/11, M2 ngày 17/11, đóng băng tính năng ngày 22/11. Chung kết dự kiến đầu tháng 12/2026.

## Đóng góp và quy ước

- **Nhánh:** hiện chỉ có một người phát triển nên commit được push thẳng `main`, và mỗi lần push là một lần deploy production (chỉ PR #1 đi qua pull request). Khi có thêm người đóng góp: làm trên nhánh `feat/<task-id>-<slug>`, mở pull request vào `main`, chờ CI xanh rồi mới merge; không force push.
- **Commit:** [Conventional Commits](https://www.conventionalcommits.org/) bằng tiếng Anh, có scope, ví dụ `feat(maps): shared friendly map kit for all seven maps (C1)`, `fix(onboarding): ...`, `docs(roadmap): ...`, `test(e2e): ...`, `chore: ...`.
- **Ngôn ngữ:** code, tên biến, route và commit bằng tiếng Anh. Mọi chữ hiển thị cho người dùng bằng tiếng Việt, theo văn phong ở [DESIGN-SYSTEM §16](docs/DESIGN-SYSTEM.md#16-hướng-dẫn-viết-tiếng-việt). Thuật ngữ chuẩn: lô tặng, nhu cầu, phương án ghép, chuyến lấy hàng, bàn giao, minh chứng, sổ tác động.
- **Cơ sở dữ liệu:** chỉ thay đổi bằng migration mới. Bảng mới phải bật RLS, có policy và pgTAP trong cùng migration. Chuyển trạng thái chỉ qua RPC `security definer`.
- **Definition of Done:** đúng acceptance criteria trong PRD; `pnpm typecheck`, `pnpm lint`, `pnpm test` xanh; có pgTAP nếu đụng DB và E2E nếu là luồng người dùng; đã xem screenshot desktop và mobile; tài liệu liên quan được cập nhật trong cùng thay đổi.
- **Claude Code:** repo kèm bộ công cụ cho Claude Code: [CLAUDE.md](CLAUDE.md) (luật dự án), [AGENTS.md](AGENTS.md), `.claude/` gồm 9 skill quy trình, 5 agent chuyên trách (thiết kế DB, E2E, review bảo mật, review UX, giám khảo thử) và các hook chặn lệnh nguy hiểm, cùng [.mcp.json](.mcp.json) (Supabase chỉ đọc, Playwright, Context7).

## Nhóm

- **Minh:** trưởng nhóm, phát triển chính.
- **Khanh:** kiểm thử, UAT.

## Bản quyền

© 2026 Nhóm FoodSave. Chưa áp dụng giấy phép mã nguồn mở; mọi quyền được bảo lưu.

## Ghi nguồn

- **Ảnh minh họa** trên landing và trang đăng nhập lấy từ Pexels theo Giấy phép Pexels. Người trong ảnh không phải đối tác hay người dùng FoodSave. Danh sách tác giả: trang `/credits` và [public/images/credits.json](public/images/credits.json).
- **Ảnh sản phẩm** trong README là ảnh chụp màn hình FoodSave với dữ liệu demo.
- **Hệ số tác động v1** ([ADR-009](docs/adr/ADR-009-esg-factors.md), [docs/ESG-METHODOLOGY.md](docs/ESG-METHODOLOGY.md)):
  - CO₂e: 2,0 kg CO₂e/kg thực phẩm. FAO (2013), *Food wastage footprint: Impacts on natural resources — Summary report*, tr. 6 và 11.
  - Nước: 150 lít/kg, chỉ tính nước tưới (nước xanh lam). FAO (2013), cùng tài liệu, tr. 6 và 11.
  - Suất ăn: 0,42 kg/suất. WRAP (2020), [*Reporting amounts of food surplus redistributed: weight and meal equivalents*](https://wrap.ngo/system/files/2020-09/WRAP-Expressing%20redistributed%20food%20surplus%20as%20meal%20equivalents%20%28WRAP%20guidance%29.pdf).
- **Số liệu bối cảnh:** UNEP Food Waste Index Report 2024; FAO SOFI qua Our World in Data. Chi tiết trong [docs/pitch/so-lieu-cap-thiet.md](docs/pitch/so-lieu-cap-thiet.md).
- **Bản đồ:** dữ liệu và tile của Goong Maps; nền dự phòng OpenFreeMap.
