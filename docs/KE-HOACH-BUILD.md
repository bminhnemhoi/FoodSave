# FoodSave · Bản demo 6/12/2026 và kế hoạch Build sáu tháng

Bản trình diễn dùng một trình duyệt trên localhost. Chuyển vai ở thanh điều hướng. Các tab cùng trình duyệt chia sẻ tồn kho, đơn, hồ sơ và quỹ. OTP, thanh toán và tiền trong ví là dữ liệu mô phỏng. Trang Điều phối thực phẩm dẫn về sản phẩm tặng lô hiện có.

## Trình diễn trong ba phút

1. Ở Quán, đăng 5 bánh mì, dành 2 suất treo. Kiểm tra giá vốn 16.000 đ và giá gốc 40.000 đ cho giá bán 20.000 đ, quán nhận 18.000 đ sau phí.
2. Ở Khám phá, mở món mới, chọn 1 suất và góp 1.000 đ. Dùng tài khoản mẫu, xác nhận thanh toán mô phỏng. Sao chép mã nhận món. Sang Quán, giao suất và kiểm tra ví.
3. Ở Tổ chức, gửi hồ sơ bằng ký hiệu và khu vực. Admin duyệt. Sao chép mã về Hồ sơ, kích hoạt chế độ nhận hỗ trợ, chọn cùng món và nhận suất 0 đ.
4. Quán giao suất treo. Admin đối chiếu quỹ còn 185.000 đ từ số dư đầu 200.000 đ, một lượt góp 1.000 đ và một lần hoàn giá vốn 16.000 đ. Ví quán có 34.000 đ. Khôi phục dữ liệu ở Admin trước lần diễn tiếp theo.

## Dự toán Build · nhóm tự phát triển

| Thời gian | Bàn giao | Điều kiện nghiệm thu | Trần chi |
|---|---|---|---:|
| Tháng 1–2 | Danh mục, tìm/lọc, tài khoản đối tác, kho và đơn trong Supabase. Tách dữ liệu suất ăn khỏi lô tặng, áp RLS theo vai, giữ tồn bằng giao dịch DB. | Hai khách tranh suất cuối chỉ một đơn thành công. Đơn hết hạn trả lại kho đúng một lần. | 8.000.000 đ |
| Tháng 3–4 | Webhook SePay xác thực, xử lý lặp, hàng chờ đối soát. Ví, sổ quỹ, mã giới thiệu, quyền nhận theo ngày Việt Nam và báo cáo tháng. | Đối chiếu giao dịch ngân hàng, đơn, phí, khoản góp và tiền quán. Hai thiết bị cùng nhận chỉ phát một suất. | 10.000.000 đ |
| Tháng 5–6 | OTP thật, thông báo, rút và hoàn tiền, duyệt rút hai bước, báo cáo và thí điểm cùng đối tác. | Nghiệm thu phân quyền, giao dịch lệch/đến muộn, quá giờ nhận, xử lý rút trong 24 giờ làm việc và hồi quy tặng lô. | 6.300.000 đ |
| Dự phòng | Tích hợp, hạ tầng kiểm thử và lỗi thí điểm. Ghi nhận khoản phát sinh trước khi dùng. | Có hạng mục và chi phí được nhóm duyệt. | 2.000.000 đ |
| **Tổng** | **Hạ tầng và phát triển hệ thống** | | **26.300.000 đ** |

Trước khi kết nối tiền thật, nhóm chốt mức rút tối thiểu, thời gian giữ đơn, quy tắc hoàn tiền và đơn giá hoàn cho quán. Giả định demo là giữ đơn 10 phút, phí bán 10%, giá giải cứu bằng mức cao hơn giữa nửa giá gốc và giá vốn, quỹ trả giá vốn sau khi giao suất treo. Pháp lý, marketing và vận hành thường xuyên được dự toán riêng.

## Chạy phiên bản sử dụng Supabase

Trang chính dùng dữ liệu chia sẻ giữa các tài khoản. Bản trình diễn đổi vai lưu trên trình duyệt ở `/demo` khi chạy local. Sau `pnpm db:start`, chạy `pnpm exec supabase migration up --local`. Nếu đã nạp các tổ chức demo của dự án, `node scripts/seed-market-local.mjs` tạo món tại ba quán mẫu cho phiên thử trong năm giờ. Đối tác thực hiện đăng ký, duyệt và nhận quyền tại `/doi-tac`. Quyền Admin yêu cầu phiên MFA mức AAL2 qua `/admin/mfa`.

- SePay cần mã ngân hàng, số tài khoản đích và khóa webhook theo tên biến trong `.env.example`. Tạo webhook JSON cho tiền vào tại `/api/market/sepay`, dùng kiểu xác thực API Key. Giao dịch trùng ID chỉ được ghi một lần. Admin kiểm tra giao dịch không khớp trong Đơn và đối soát. Giao dịch hoàn và rút tiền được chuyển qua ngân hàng trước khi Admin nhập mã xác nhận.
- OTP điện thoại dùng Supabase Auth. Bật Phone Auth và cấu hình nhà cung cấp SMS của dự án trước khi gửi mã đến số thật. Đăng nhập email dùng cấu hình xác thực sẵn có. Thông báo được lưu theo tài khoản trong Supabase cả khi đóng ứng dụng. Mở mục Thông báo của PWA để xem lại và đánh dấu đã đọc.
- Trình duyệt di động cần HTTPS hoặc localhost để sử dụng camera, vị trí và giữ màn hình sáng khi xem QR. Trình duyệt hỗ trợ Screen Wake Lock sẽ giữ màn hình bật. Độ sáng phần cứng do hệ điều hành quản lý.
- Ngày nhận suất tính theo giờ Việt Nam. Mặc định rút tối thiểu 10.000 đồng, giữ đơn 10 phút, hiệu lực mã 3 tháng. Admin chỉnh các giá trị này trong Cấu hình. Hạn rút là 24 giờ tính từ khi gửi, bỏ qua thứ Bảy và Chủ nhật.
