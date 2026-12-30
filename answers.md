# Bài 09: Tách phần lịch ra file riêng (`server/bookings.js`)

## 1. Bảng liệt kê đường API và trường hợp chưa có test

| Đường API | Hành vi hiện tại | Trường hợp chưa có test ban đầu | Đã chọn viết test bổ sung? |
|---|---|---|---|
| `GET /api/health` | Trả `200 {ok: true}` | Đã được test gián tiếp qua helper & safety test | Không |
| `GET /api/rooms` (không có `?date`) | Trả danh sách 3 phòng theo `id`, **không** có trường `bookedSlots` | Chưa có test kiểm tra trường hợp không truyền `date` | **Có** (Test 1) |
| `GET /api/bookings` (không có `?owner`) | Trả toàn bộ lịch của mọi người đặt, sắp xếp theo `date ASC, start_time ASC, id ASC` | Chưa có test kiểm tra lấy đủ nhiều `owner` và thứ tự sắp xếp | **Có** (Test 2) |
| `POST /api/bookings` (lặp tuần) | `weeks` ngoài `[2..12]` hoặc không nguyên trả `400`; trùng toàn bộ tuần trả `409` kể cả khi `skipConflicts: true` | Chưa test `weeks > 12`, `weeks` số thực (`2.5`), và trường hợp trùng tất cả các tuần | **Có** (Test 3) |
| `POST /api/bookings/:id/cancel` | Hỗ trợ cả method `POST` (ngoài `PATCH`); body rỗng mặc định `scope: 'single'`; hủy lại lịch tương lai đã hủy trả `200` với `cancelledIds: []` | Chưa test method `POST`, body rỗng, và tính lũy đẳng khi hủy lại lịch tương lai đã hủy | **Có** (Test 4) |
| `PATCH /api/bookings/:id/reschedule` & fallback `/api/*` | JSON hỏng ở `/reschedule` trả `400`; route `/api/*` không tồn tại trả `404 {error: 'Không tìm thấy'}` | Chưa test JSON hỏng ở `/reschedule` và route `/api/*` không tồn tại | **Có** (Test 5) |
| `PATCH /api/bookings/:id/cancel` (`scope: 'following'` trên lịch đơn) | Khi lịch không có `seriesId`, rơi về nhánh hủy đơn | Chưa có test | Không |

Tất cả 5 test bổ sung được viết trong `tests/characterization.api.test.js` và commit trước khi refactor (`8cba603`).

## 2. Tách phần lịch sang `server/bookings.js`

- Đã tách toàn bộ các đường API về lịch (`GET /api/bookings`, `POST /api/bookings`, `PATCH|POST /api/bookings/:id/cancel`, `PATCH /api/bookings/:id/reschedule`) từ `server/index.js` sang `server/bookings.js` (hàm `handleBookingRoutes`).
- `server/index.js` chỉ còn giữ `/api/health`, `/api/rooms`, gọi `handleBookingRoutes`, xử lý fallback `404` cho `/api/*`, và phục vụ giao diện tĩnh (`serveFrontend`).
- Trong commit refactor (`01a7521`), **không sửa bất kỳ file test nào**.

## 3. So sánh số test trước và sau & danh sách file đổi

| Mốc | Số suite | Số test | Kết quả |
|---|---|---|---|
| Ban đầu (`chore: starting point`, `6bb41a5`) | 3 | 27 | 27 pass, 0 fail |
| Sau khi thêm test giữ hành vi (`8cba603`) | 4 | 32 | 32 pass, 0 fail |
| Sau khi refactor sang `server/bookings.js` (`01a7521`) | 4 | 32 | 32 pass, 0 fail |

**Danh sách file đổi trong commit refactor (`01a7521`):**
- `server/bookings.js` (tạo mới, +231 dòng)
- `server/index.js` (sửa, +3 / -205 dòng)

## 4. Hành vi lạ ghi nhận (không sửa trong commit refactor)

1. **Hủy lại lịch đã hủy ở quá khứ vs tương lai:** Trong `cancelBooking`, `isBookingNotStarted(existing, current)` được kiểm tra trước `existing.status === 'booked'`. Vì vậy nếu hủy lại một lịch đã `cancelled` ở tương lai thì trả `200` (`cancelledIds: []`), còn ở quá khứ lại trả `409`.
2. **Kiểu `roomId` trong `POST /api/bookings`:** Kiểm tra tồn tại phòng dùng `Number(roomId) || 0`, nhưng câu lệnh kiểm tra trùng và `INSERT` lại truyền trực tiếp `roomId` gốc.
3. **Cho phép đặt lịch quá khứ ở API:** `POST /api/bookings` không chặn ngày quá khứ (các test có tạo lịch ngày quá khứ để test nhánh hủy/đổi giờ `409`).
4. **Trên giao diện đặt phòng (khi kiểm tra tự động trên trình duyệt):** Ô ngày/giờ trên form có thể giữ giá trị mặc định nếu không kích hoạt đúng sự kiện change của React, cần chú ý khi thao tác hoặc test UI.

## 5. Kiểm tra trên web (`http://localhost:5190`)

- **Đặt một lịch:** Đặt thành công lịch đơn (`Test đặt đơn`, `Phòng Sen`), hiện thông báo `"Đã đặt phòng"` và xuất hiện trong `Lịch của tôi` với trạng thái `Đã đặt`.
- **Hủy một lịch:** Bấm `Hủy lịch` -> hiện hộp thoại xác nhận `"Xác nhận hủy lịch"` -> bấm `"Xác nhận hủy"` -> trạng thái đổi thành `Đã hủy` và ẩn nút `Hủy lịch`.
- **Đặt & hủy một chuỗi lặp:** Đặt chuỗi lặp 3 tuần (`Test chuỗi lặp`, `Phòng Trúc`), hiện `"Đã đặt 3 buổi hằng tuần"`. Bấm `Hủy lịch` ở buổi đầu -> chọn `"Hủy các buổi còn lại"` -> cả 3 buổi đều chuyển sang `Đã hủy`.
