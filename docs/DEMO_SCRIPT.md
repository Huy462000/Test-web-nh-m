# Kịch bản demo Trekaholic (10 phút)

_Viết 2026-12-27 (Phần 5). Dùng cho buổi thuyết trình trước lớp. Khớp với code tại commit Phần 4; Bước 7 (VNPay, email xác nhận) **chưa làm**._

## 1. Chuẩn bị (trước giờ demo 15 phút)
1. Bật MySQL trong XAMPP → mở terminal ở thư mục dự án → `npm run db:reset` → `npm run dev`.
   Dữ liệu mẫu có ngày khởi hành tính theo ngày chạy lệnh, nên chạy lại ngay trước buổi demo.
2. Mở **3 cửa sổ trình duyệt riêng** (mỗi cửa sổ một phiên đăng nhập), xếp cạnh nhau:
   - **A** – Chrome thường: `khach1@trekaholic.local`
   - **B** – Chrome ẩn danh: `khach2@trekaholic.local`
   - **C** – Edge (hoặc Firefox): nhân viên – đổi lần lượt `dieuhanh@`, `admin@`, `marketing@`
   Mật khẩu: giá trị `DEMO_PASSWORD` trong `.env` (mẫu `Trekaholic@2026`).
3. Mở sẵn terminal đang chạy `npm run dev` ở góc màn hình: email (kết quả hủy/dời, đặt lại mật khẩu) được **in ra terminal** vì chưa cấu hình Gmail.
4. Thu nhỏ trình duyệt về khoảng 1280px; chuẩn bị F12 → chế độ điện thoại 375px để khoe giao diện điện thoại.
5. **Dự phòng:** không có mạng thì Bootstrap và font tải từ CDN không hiện → mở trước các trang một lần khi còn mạng (trình duyệt lưu đệm), hoặc dùng ảnh chụp màn hình chuẩn bị sẵn.
6. Phân công: 1 người thao tác, 1 người nói. Người nói đọc cột "Nói" bên dưới.

## 2. Kịch bản

### Phần 1 – Khách xem và chọn tour (1,5 phút) – cửa sổ A
| Bấm | Nói |
|---|---|
| Trang chủ `/` → cuộn qua slider, "Tour nổi bật", "Cấp độ tour" | "Trekaholic chuẩn hóa thông tin cung đường: quãng đường, độ cao tích lũy và cấp độ Dễ / Trung bình / Khó tính tự động theo hai chỉ số này." |
| Bấm thẻ cấp độ **Dễ** → sang `/tours?cap_do=de`; tick thêm **Miền Nam**, chọn khoảng giá | "Bộ lọc kết hợp nhiều điều kiện; chỉ hiện tour thỏa tất cả." |
| Mở một tour → cuộn tới **Lịch khởi hành** | "Mỗi đợt có giá riêng và số chỗ trống thật, tính từ đơn đã xác nhận và đơn đang giữ chỗ." |
| F12 → 375px, mở menu ☰ | "Giao diện dùng lưới Bootstrap, kiểm tra ở 375 / 768 / 1280px, không thanh cuộn ngang." |

### Phần 2 – Đặt tour và giữ chỗ 15 phút (2,5 phút) – cửa sổ A và B
| Bấm | Nói |
|---|---|
| A: mở tour **Núi Bà Đen – đường Cột Điện**, chọn đợt có nhãn **"Còn 1 chỗ"**, 1 khách, thêm 1 gậy trekking → **Đặt tour** | "Giỏ hàng chỉ chứa 1 tour và trang bị thuê kèm. Giá luôn do server tính lại, trình duyệt chỉ hiển thị." |
| A: `/gio-hang` → chỉ vào dòng **"Ưu đãi khách cũ (5% tiền vé)"** | "khach1 đã có 1 chuyến hoàn thành nên được giảm 5% tiền vé, làm tròn xuống nghìn đồng." |
| A: **Tiếp tục đặt tour** → nhập người đi → thử bấm khi **chưa tick** miễn trừ → báo lỗi → tick → **Xác nhận đặt tour** | "Phải xác nhận điều khoản miễn trừ và đủ sức khỏe. Bấm xác nhận thì hệ thống giữ chỗ 15 phút." |
| A: trang `/xac-nhan-don` – chỉ đồng hồ đếm ngược và mã `TRK-XXXXXXXX` | "Mã đặt chỗ sinh ngẫu nhiên. Nút VNPay đang tắt – thanh toán là Bước 7 nhóm làm tiếp." |
| B: mở cùng tour đó → đợt vừa rồi hiện **Hết chỗ**, không chọn được | "Khách B thấy hết chỗ ngay. Lúc tạo đơn server khóa dòng đợt khởi hành trong transaction (`SELECT … FOR UPDATE`), hai người bấm cùng lúc chỉ một người được." |
| A: `/don-hang` → mở đơn → **Hủy đơn** → B tải lại trang → đợt còn 1 chỗ | "Hủy hoặc quá 15 phút không thanh toán thì chỗ được trả lại, không cần cronjob." |

### Phần 3 – Đơn hàng, hủy/dời, đánh giá của khách (1,5 phút) – cửa sổ B rồi A
| Bấm | Nói |
|---|---|
| B: `/don-hang` → đơn **Bidoup** (Đã xác nhận) → **Yêu cầu dời ngày** → chọn đợt khác, lý do ≥ 10 ký tự → **Gửi yêu cầu** | "Chỉ dời sang đợt cùng tour, còn đủ chỗ, trước ngày đi. Trong lúc chờ, đơn vẫn giữ chỗ." |
| A: `/lich-su-tour` → chuyến **Lảo Thẩn** → **Đánh giá chuyến đi** → 5 sao + nhận xét → **Gửi đánh giá** | "Chỉ đơn hoàn thành của chính mình mới đánh giá được, mỗi đơn một lần, không có đánh giá giả." |
| A: mở trang tour Lảo Thẩn → mục **Đánh giá** | "Tên người đánh giá được rút gọn, ví dụ 'An N.', không lộ email hay số điện thoại." |

### Phần 4 – Nhân viên điều hành (1,5 phút) – cửa sổ C, `dieuhanh@`
| Bấm | Nói |
|---|---|
| `/quan-tri/` → menu chỉ có nhóm **Vận hành** | "Mỗi vai trò chỉ thấy và chỉ gọi được API của mình; quyền do server kiểm tra, không phải do menu." |
| **Yêu cầu hủy/dời** → yêu cầu của khach2 → **Đồng ý** → chỉ terminal in email kết quả | "Duyệt dời thì server khóa cả hai đợt, kiểm tra lại chỗ rồi chuyển đơn sang đợt mới, giữ nguyên số tiền đã trả." |
| B tải lại chi tiết đơn → ngày khởi hành mới | – |
| **Đợt khởi hành** → một đợt → menu **Thêm** → **Tải danh sách khách (CSV)** | "Danh sách người đi chỉ gồm đơn đã xác nhận, mở được bằng Excel." |

### Phần 5 – Quản trị hệ thống (2 phút) – cửa sổ C, đăng xuất rồi `admin@`
| Bấm | Nói |
|---|---|
| **Tour** → sửa một tour → đổi quãng đường thành 25 km → cấp độ gợi ý đổi sang **Khó** (không lưu) | "Cấp độ không nhập tay mà tính theo BR-05: hai chỉ số khác mức thì lấy mức cao hơn." |
| **Đợt khởi hành** → **+ Thêm đợt** | "Đợt có số chỗ, số khách tối thiểu và giá riêng. Không giảm số chỗ thấp hơn số đã bán." |
| **Người dùng** → **+ Tạo tài khoản nhân viên** (vai trò Marketing) → mật khẩu tạm hiện 1 lần | "Nhân viên dùng tài khoản riêng; lần đầu đăng nhập bắt buộc đổi mật khẩu tạm." |
| **Thống kê** | "Doanh thu và số khách theo tháng, chỉ tính đơn đã xác nhận và hoàn thành." |

### Phần 6 – Marketing (1 phút) – cửa sổ C, `marketing@`
| Bấm | Nói |
|---|---|
| `/quan-tri/` → tự chuyển sang **Bài viết**; menu chỉ có nhóm **Nội dung** | – |
| **Banner trang chủ** → tắt 1 banner → A tải lại trang chủ: slide đó biến mất | "Banner có hẹn giờ hiển thị, chỉ liên kết trong website." |
| **Đánh giá** → ẩn đánh giá vừa gửi ở Phần 3 (nhập lý do) → A tải lại trang tour: đánh giá biến mất | "Đánh giá bị ẩn không tính vào điểm trung bình; chủ đánh giá vẫn thấy kèm lý do." |

**Kết (15 giây):** "Phần còn lại là thanh toán VNPay Sandbox và email xác nhận – Bước 7. Cảm ơn thầy cô và các bạn."

## 3. Câu hỏi hay gặp và chỗ trả lời
| Câu hỏi | Trả lời ngắn | Xem thêm |
|---|---|---|
| Làm sao không bán quá số chỗ khi nhiều người đặt cùng lúc? | Transaction + `SELECT … FOR UPDATE` khóa dòng đợt, tính lại chỗ trống trước khi tạo đơn | BR-01; `src/services/booking.service.js`; `scripts/test-booking-db.js` (thử 2 khách tranh chỗ cuối) |
| Giữ chỗ 15 phút hết hạn thế nào khi không có cronjob? | Câu tính chỗ trống bỏ qua đơn quá hạn; middleware `expireOrders` chuyển đơn sang "Hết hạn" khi có người mở trang liên quan | BR-01; `src/middlewares/expireOrders.js` |
| Khách sửa giá trong trình duyệt được không? | Không: server tính lại toàn bộ từ CSDL, bỏ qua giá gửi lên | BR-03; `scripts/test-e2e-http.js` mục 2 |
| Chống SQL Injection / XSS? | Mọi SQL dùng dấu `?`; dữ liệu đưa lên trang bằng `textContent`, không dùng `innerHTML` | `docs/ARCHITECTURE.md` mục 6 |
| Chống CSRF thế nào khi không có token? | Cookie `sameSite: lax` + API ghi chỉ nhận JSON + kiểm tra Origin | `docs/ARCHITECTURE.md` mục 6; `src/middlewares/checkOrigin.js` |
| Mật khẩu lưu thế nào? Quên mật khẩu? | bcrypt; link đặt lại hết hạn 30 phút, dùng 1 lần, chỉ lưu SHA-256 của token; giới hạn số lần gửi | BR-09 |
| Sai mật khẩu nhiều lần? | Mỗi tài khoản sai 5 lần khóa 15 phút; mỗi máy tối đa 20 lần sai / 15 phút | BR-09 |
| Nhân viên điều hành có xóa tour được không? | Không: API trả 403; chỉ Quản trị | `docs/user-roles.md` |
| Trạng thái đơn đi theo quy trình nào? | Một hàm duy nhất `changeOrderStatus` kiểm tra bảng bước chuyển và ghi nhật ký | BR-02 |
| Thanh toán đâu? | Bước 7 – VNPay Sandbox, kiểm tra chữ ký, đối chiếu số tiền, IPN xử lý trùng chỉ 1 lần | `docs/ARCHITECTURE.md` mục 7 |
| Dùng AI thế nào? | Theo nguyên tắc trong AGENTS.md, ghi lại ở AI_USAGE_LOG.md | `AGENTS.md`, `AI_USAGE_LOG.md` |

## 4. Nếu có sự cố
- Trang báo lỗi 500 hoặc trống dữ liệu: xem terminal; thường do chưa `npm run db:reset` sau khi kéo code mới.
- Gửi form báo "Yêu cầu không hợp lệ": đang mở `127.0.0.1` thay vì `localhost` (phải trùng `APP_URL`).
- Bị 429 vì thử nhiều lần: khởi động lại `npm run dev`.
- Đợt "Còn 1 chỗ" đã bị đặt trong lúc tập: `npm run db:reset` để về dữ liệu mẫu ban đầu (mọi người đăng nhập lại).
