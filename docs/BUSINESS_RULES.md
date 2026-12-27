# Quy tắc nghiệp vụ Trekaholic

Các quy tắc dưới đây được code trong `src/services/`. Mã BR-xx dùng để tham chiếu trong code và test.

## BR-01. Số chỗ trống và giữ chỗ 15 phút
- **Chỗ trống** của một đợt khởi hành =
  `so_cho`
  − tổng `so_nguoi` của các đơn ở trạng thái `da_xac_nhan`, `yeu_cau_huy_doi`, `hoan_thanh`
  − tổng `so_nguoi` của các đơn `cho_thanh_toan` còn hạn (`het_han_luc > NOW()`).
- Khi khách bấm **"Xác nhận đặt tour"**:
  1. Mở transaction.
  2. `SELECT ... FROM lich_khoi_hanh WHERE id = ? FOR UPDATE` để khóa dòng đợt khởi hành.
  3. Tính lại chỗ trống; không đủ thì rollback và báo "Đợt này không còn đủ chỗ".
  4. Tạo đơn trạng thái `cho_thanh_toan`, `het_han_luc = NOW() + 15 phút`; lưu người đi, đồ thuê, nhật ký.
  5. Commit.
- Đơn `cho_thanh_toan` quá hạn được coi là hết hiệu lực ngay khi tính chỗ trống. Middleware `expireOrders` chạy ở các trang liên quan (danh sách, chi tiết, giỏ hàng, đặt tour, tài khoản, quản trị) để chuyển các đơn đó sang `het_han`. **Không dùng cronjob.**
- Trang thanh toán hiển thị đồng hồ đếm ngược tới `het_han_luc`.
- Đợt có trạng thái khác `mo_ban`, hoặc ngày đi đã qua, thì không đặt được.

## BR-02. Trạng thái đơn
| Từ | Sang | Ai thực hiện | Điều kiện |
|---|---|---|---|
| (mới) | `cho_thanh_toan` | Hệ thống | Tạo đơn, còn đủ chỗ (BR-01) |
| `cho_thanh_toan` | `da_xac_nhan` | Hệ thống (IPN) | Chữ ký hợp lệ, đúng số tiền, đơn còn hạn |
| `cho_thanh_toan` | `het_han` | Hệ thống | Quá 15 phút chưa thanh toán |
| `cho_thanh_toan` | `da_huy` | Khách | Khách tự hủy trước khi thanh toán |
| `cho_thanh_toan` | `da_huy` | Quản trị | Hủy cả đợt khởi hành (thêm 2026-12-26) |
| `cho_thanh_toan` / `het_han` | `can_hoan_tien` | Hệ thống (IPN) | Thanh toán thành công nhưng đơn đã hết hạn và không còn đủ chỗ |
| `het_han` | `da_xac_nhan` | Hệ thống (IPN) | Thanh toán thành công khi đơn vừa hết hạn nhưng vẫn còn đủ chỗ |
| `da_xac_nhan` | `yeu_cau_huy_doi` | Khách | Trước ngày khởi hành |
| `yeu_cau_huy_doi` | `da_xac_nhan` | Nhân viên | Từ chối yêu cầu, hoặc duyệt dời (đơn gắn sang đợt mới còn đủ chỗ) |
| `yeu_cau_huy_doi` | `can_hoan_tien` | Nhân viên | Duyệt hủy |
| `yeu_cau_huy_doi` | `da_xac_nhan` | Quản trị | Hủy cả đợt mà khách đang xin dời **tới** đợt đó: yêu cầu tự bị từ chối (thêm 2026-12-27, L31) |
| `da_xac_nhan` | `can_hoan_tien` | Quản trị | Hủy cả đợt khởi hành |
| `can_hoan_tien` | `da_hoan_tien` | Nhân viên | Ghi nhận đã hoàn tiền thủ công |
| `da_xac_nhan` | `hoan_thanh` | Nhân viên | Sau ngày kết thúc tour |

- Mọi lần đổi trạng thái gọi **một hàm duy nhất** trong `booking.service.js` (ví dụ `changeOrderStatus(orderId, toStatus, actorId)`); hàm này kiểm tra bước chuyển có nằm trong bảng trên không và ghi vào bảng `nhat_ky_don`.
- Bước chuyển không có trong bảng → báo lỗi, không cập nhật.

## BR-03. Tính tiền
```text
tien_ve   = gia_hang_ve × so_nguoi          (gia_tron_goi hoặc gia_tu_tuc của ĐỢT KHỞI HÀNH – bảng lich_khoi_hanh; cập nhật 2026-12-24, trước đây lấy của tour)
tien_thue = Σ (gia_thue × so_luong)         (các trang bị thuê)
giam_gia  = theo BR-04
tong_tien = tien_ve + tien_thue − giam_gia
```
- Giá luôn tính lại ở server từ CSDL, không lấy từ trình duyệt.
- Không hỗ trợ: giá trẻ em, phụ thu ngày lễ, mã giảm giá, đặt cọc, nhiều cổng thanh toán.
- Tiền lưu kiểu số nguyên (VND), không có phần thập phân.

## BR-04. Ưu đãi khách cũ
- Khách có ít nhất 1 đơn `hoan_thanh` được giảm **5% của `tien_ve`** cho đơn mới (làm tròn xuống tới nghìn đồng).
- Chỉ 1 loại ưu đãi, không cộng dồn. Mức ưu đãi đặt trong cấu hình (`.env`: `LOYALTY_DISCOUNT_PERCENT=5`) để nhóm dễ đổi.

## BR-05. Cấp độ tour
| Cấp độ | Giá trị | Quãng đường | Độ cao tích lũy |
|---|---|---|---|
| Dễ | `de` | dưới 10 km | dưới 500 m |
| Trung bình | `trung_binh` | 10–20 km | 500–1.000 m |
| Khó | `kho` | trên 20 km | trên 1.000 m |

Hai chỉ số rơi vào hai mức khác nhau thì lấy mức cao hơn. Trang quản trị gợi ý cấp độ tự động khi nhập km và độ cao.

## BR-06. Lịch sử tour
Danh sách các đơn `hoan_thanh` của tài khoản: tên tour, ngày đi, cấp độ, quãng đường; kèm tổng số chuyến đã đi.

## BR-07. Mã đặt chỗ
Dạng `TRK-XXXXXXXX`: 8 ký tự gồm chữ in hoa và số, sinh ngẫu nhiên bằng `crypto`, không tăng dần, kiểm tra trùng trước khi lưu.

## BR-08. Giỏ hàng
- Lưu trong `req.session.cart`, chỉ chứa **1 tour**: `lich_khoi_hanh_id`, `hang_ve`, `so_nguoi`, danh sách đồ thuê `{ trang_bi_id, so_luong }`.
- Thêm tour khác thì thay tour cũ (báo cho khách biết).
- Giỏ hàng **chưa giữ chỗ**; chỉ giữ chỗ khi bấm "Xác nhận đặt tour" (BR-01). Trước khi tạo đơn phải kiểm tra lại chỗ trống và giá.
- Đặt tour bắt buộc đăng nhập; khách chưa đăng nhập vẫn được thêm vào giỏ, khi bấm tiếp tục thì chuyển sang trang đăng nhập rồi quay lại.

## BR-09. Đăng nhập và tài khoản
- Đăng nhập bằng email hoặc số điện thoại. Sai 5 lần liên tiếp thì khóa đăng nhập 15 phút.
- Thêm giới hạn theo máy _(2026-12-27 – L38)_: mỗi IP/phiên tối đa **20 lần đăng nhập sai / 15 phút** (quá → 429), chặn 1 máy thử mật khẩu trên nhiều tài khoản; đăng nhập đúng không bị tính.
- Tài khoản có `trang_thai = 'khoa'` không đăng nhập được.
- Link đặt lại mật khẩu hết hạn sau 30 phút và chỉ dùng được 1 lần.
- Giới hạn "Quên mật khẩu" _(thêm 2026-12-27 – L09)_: mỗi IP/phiên tối đa **5 lần / 15 phút** (quá → 429); mỗi tài khoản tối đa **3 link / 60 phút** – quá thì không gửi thêm nhưng vẫn trả câu thông báo chung (không lộ email có tồn tại). Email gửi chạy nền để thời gian phản hồi như nhau. Bộ đếm theo IP nằm trong bộ nhớ server (mất khi khởi động lại – L16).
- Sau khi đăng nhập, chỉ chuyển về đường dẫn nội bộ (bắt đầu bằng `/`), không chuyển ra trang ngoài.
- Tài khoản nhân viên do Quản trị tạo (F17) nhận mật khẩu tạm 12 ký tự do hệ thống sinh, chỉ hiện 1 lần; lần đăng nhập đầu phải đổi mật khẩu trước khi dùng các chức năng cần đăng nhập. Khóa tài khoản phải ghi lý do (giữ lần khóa gần nhất). _(thêm 2026-12-26)_

## BR-10. Yêu cầu hủy/dời
- Chỉ đơn `da_xac_nhan` và trước ngày khởi hành mới gửi được yêu cầu.
- Dời: chỉ chọn đợt khác **cùng tour**, đang `mo_ban`, còn đủ chỗ cho `so_nguoi` của đơn.
- Mỗi đơn chỉ có tối đa 1 yêu cầu đang `cho_xu_ly`.
- Hoàn tiền làm thủ công ngoài hệ thống; nhân viên chỉ ghi nhận trên hệ thống (BR-02).

_Chi tiết chốt 2026-12-27 (F14, F32):_
- **Hạn gửi:** muộn nhất hôm trước ngày đi (hôm nay < `ngay_di`); đúng ngày đi thì không gửi được. Khách **không** tự rút yêu cầu đang chờ.
- **Lý do** của khách: 10–500 ký tự. Trong lúc chờ, đơn ở `yeu_cau_huy_doi` và **vẫn giữ chỗ** (BR-01).
- **Tiền:** không có % hoàn hay phí tự động. Khi gửi yêu cầu hủy, trang chỉ hiện số tiền đã thanh toán và ghi "mức hoàn cụ thể nhân viên trao đổi". Dời ngày không thu phí; **giữ nguyên số tiền đã trả** dù đợt mới có giá khác.
- **Ai xử lý:** Quản trị và Điều hành.
  - Duyệt hủy → `can_hoan_tien` (chỗ được mở lại ngay).
  - Duyệt dời → khóa cả 2 đợt (`FOR UPDATE`, id tăng dần), kiểm tra lại đợt mới còn đủ chỗ, gắn đơn sang đợt mới → `da_xac_nhan`. Đợt mới không còn đủ chỗ → báo lỗi, không đổi gì (nhân viên từ chối).
  - Từ chối → `da_xac_nhan`, bắt buộc lý do 5–200 ký tự (khách thấy lý do).
- **Ghi nhận hoàn tiền** (`can_hoan_tien → da_hoan_tien`): số tiền 1..`tong_tien`, ngày từ ngày đặt tới hôm nay, ghi chú 3–200 ký tự; lưu `so_tien_hoan`, `ngay_hoan_tien`.
- **Email kết quả** gửi khách khi duyệt hủy, duyệt dời, từ chối, đã hoàn tiền (chưa cấu hình Gmail thì in ra terminal); gửi sau khi lưu xong, lỗi gửi không làm hỏng thao tác.
- **Hủy cả đợt** khi đơn đang có yêu cầu chờ: đơn → `can_hoan_tien`, yêu cầu được đóng tự động.
- **Hủy cả đợt** mà có đơn ở đợt khác đang xin dời **tới** đợt này: yêu cầu tự chuyển `tu_choi` với lý do "Đợt khởi hành mới đã bị hủy", đơn về `da_xac_nhan` (vẫn ở đợt cũ), gửi email báo khách (L31).

## BR-11. Đánh giá sau chuyến đi _(thêm 2026-12-27 – F15, F38)_
- Chỉ đơn `hoan_thanh` **của chính khách** mới được đánh giá; mỗi đơn **1 lần** (`danh_gia.don_dat_id` UNIQUE). Gửi rồi **không sửa, không xóa**.
- Số sao nguyên 1–5 (bắt buộc); nhận xét không bắt buộc, tối đa 1.000 ký tự.
- Khách gửi ở trang **Lịch sử tour** (`/lich-su-tour`); chi tiết đơn hoàn thành có nút dẫn tới đó.
- Trang chi tiết tour và thẻ tour chỉ tính các đánh giá `hien`: điểm trung bình làm tròn 1 chữ số (hiển thị `4,8`) và số đánh giá. Tour chưa có đánh giá thì thẻ tour không hiện dòng điểm.
- Tên người đánh giá hiện **rút gọn**: tên + chữ cái đầu của họ ("Nguyễn Văn An" → "An N."); không hiện email/SĐT.
- **Ẩn/hiện (F38):** Quản trị và Marketing (BR-12). Ẩn bắt buộc lý do 5–255 ký tự; lưu lý do, lúc ẩn, người ẩn của **lần gần nhất**; hiện lại vẫn giữ các thông tin đó. Đánh giá bị ẩn không hiện ở trang khách và không tính điểm; chủ đánh giá vẫn thấy đánh giá của mình kèm lý do ẩn.
- Không có đánh giá giả trong dữ liệu mẫu.

## BR-12. Vai trò Marketing, bài viết, banner _(thêm 2026-12-27 – F34, F35, F38)_
- **Vai trò `marketing`** (tài khoản do Quản trị tạo – F17, mật khẩu tạm như nhân viên khác): chỉ vào được **Bài viết, Banner trang chủ, Đánh giá**. Mọi API vận hành khác (`/api/admin/tours`, `orders`, `departures`, `requests`, `consultations`, `users`, `dashboard`, `reports`) → 403. Điều hành không vào được 3 mục nội dung. Quản trị vào được tất cả.
- **Bài viết (F34):**
  - Tiêu đề 10–200, chuyên mục 2–50, tóm tắt 20–300, nội dung 50–20.000 ký tự. Đường dẫn: chữ thường không dấu, số, gạch ngang; bỏ trống → tự tạo từ tiêu đề (trùng thì thêm `-2`, `-3`…); tự nhập trùng → báo lỗi. Sửa mà bỏ trống đường dẫn thì giữ đường dẫn cũ.
  - Nội dung là văn bản thường, **không HTML**: dòng trống = đoạn mới, `## ` = tiêu đề nhỏ, `- ` = gạch đầu dòng. Trang khách dựng bằng `textContent`.
  - Bài mới ở trạng thái **ẩn** (nháp); đăng bằng "Hiện". Bài ẩn không hiện ở `/tin-tuc` và trang đọc bài báo không tìm thấy. **Không xóa bài**, chỉ ẩn.
  - Khách đọc bài ở trang riêng `/tin-tuc-chi-tiet?slug=`, 6 bài/trang ở danh sách, mới nhất trước.
- **Banner (F35):**
  - Tiêu đề 5–120, dòng nhỏ ≤ 60, mô tả ≤ 255, chữ trên nút 2–40 (mặc định "Xem thêm"), thứ tự 0–999.
  - Liên kết **chỉ trong website**: bắt đầu bằng `/`, không bắt đầu bằng `//`, không có khoảng trắng hay `\`.
  - Banner mới ở trạng thái **tắt**; chỉ bật được khi đã có ảnh. Thời gian hiển thị `hien_tu`–`hien_den` (bỏ trống = không giới hạn; kết thúc phải sau bắt đầu).
  - Trang chủ hiện tối đa **5** banner đang bật, có ảnh và trong thời gian hiển thị, thứ tự nhỏ trước. Không có banner nào → dùng 3 slide giới thiệu mặc định.
  - Banner được **xóa hẳn** (kèm file ảnh đã tải lên). Tối đa 20 banner.
- Ảnh bài viết/banner: như ảnh tour (jpg/png/webp, ≤ 2 MB, tên ngẫu nhiên, kiểm tra byte đầu file); thay ảnh thì xóa file cũ đã tải lên (ảnh mẫu `/images/...` giữ nguyên).

