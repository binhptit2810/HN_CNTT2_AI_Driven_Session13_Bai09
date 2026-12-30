# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào |
|---|---|---|---|
| 1 | Hãy làm bài tập [Nâng cao] Tách phần lịch ra file riêng (starter-booking-app): liệt kê đường API và trường hợp chưa có test; viết ít nhất 3 test giữ hành vi hiện tại rồi commit; tách các đường về lịch sang server/bookings.js; so số test trước/sau và danh sách file đổi; mở web đặt, hủy một lịch, hủy một chuỗi lặp; hoàn thiện answers.md, ai-log.md, evidence/ và đẩy lên repo GitHub. | Liệt kê 6 nhóm đường API và các trường hợp chưa có test; viết 5 test giữ hành vi trong `tests/characterization.api.test.js` và commit (`8cba603`); tách 4 route lịch sang `server/bookings.js` và commit (`01a7521`); chạy lại toàn bộ test (32/32 pass); mở web tại `http://localhost:5190` kiểm tra đặt lịch, hủy 1 lịch, hủy chuỗi lặp; ghi `answers.md`, `evidence/` và đẩy lên GitHub. | Chạy `npm test` kiểm tra 27 -> 32 test đều pass; chạy `git log --stat` kiểm tra commit test có trước commit refactor và commit refactor không chạm file test; xem kết quả kiểm tra giao diện web. |

## 2. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Không có chỗ nào làm lệch yêu cầu bài toán.
- Phát hiện bằng cách nào: Kiểm tra `git log --stat` (xác nhận 2 commit tách biệt: `8cba603` thêm test trước, `01a7521` refactor `server/bookings.js` và `server/index.js` sau, không sửa file test), `npm test` (32/32 pass trước và sau refactor), và kiểm tra trực tiếp các luồng đặt/hủy đơn/hủy chuỗi lặp trên trình duyệt.
- Đã xử lý và kiểm lại ra sao: Đã khôi phục `package-lock.json` (nếu có thay đổi do `npm install`) và xác nhận `git status` sạch trước khi đẩy lên GitHub.
