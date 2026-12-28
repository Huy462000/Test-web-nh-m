# Thiết kế cơ sở dữ liệu Trekaholic

- Hệ quản trị: MySQL 8 (hoặc MariaDB đi kèm XAMPP), engine **InnoDB**, bảng mã **utf8mb4 / utf8mb4_unicode_ci**.
- **Tương thích MariaDB 10.4** (bản trong XAMPP của nhóm): không dùng tính năng chỉ có ở MySQL 8 (ví dụ `SKIP LOCKED`, `NOWAIT`). Kiểu `JSON` trên MariaDB thực chất là `LONGTEXT` kèm kiểm tra `JSON_VALID`.
- Tên CSDL: `trekaholic`.
- Tên bảng, cột: tiếng Việt không dấu, snake_case. Mọi bảng có khóa chính `id` (INT UNSIGNED AUTO_INCREMENT), trừ khi ghi khác.
- Thời gian: kiểu `DATETIME`, theo giờ Việt Nam (pool kết nối đặt `timezone: '+07:00'`).
- Tiền: `INT UNSIGNED` (đơn vị đồng).
- File tạo bảng: `database/schema.sql` (chạy bằng `npm run db:schema`). Dữ liệu mẫu: `scripts/seed.js` + `scripts/seed-data/` (chạy bằng `npm run db:seed`, dùng bcrypt để mã hóa mật khẩu demo). `npm run db:reset` chạy cả hai. _(Cập nhật 2026-12-24: trước đây ghi `database/trekaholic.sql` và `database/seed.sql`.)_

## 1. Sơ đồ quan hệ (ERD)

```mermaid
erDiagram
    nguoi_dung ||--o{ don_dat : "đặt"
    nguoi_dung ||--o{ dat_lai_mat_khau : "yêu cầu"
    nguoi_dung ||--o{ bai_viet : "viết"
    tour ||--o{ lich_trinh : "có"
    tour ||--o{ anh_tour : "có"
    tour ||--o{ lich_khoi_hanh : "mở"
    tour ||--o{ tu_van : "được hỏi"
    lich_khoi_hanh ||--o{ don_dat : "thuộc"
    don_dat ||--|{ nguoi_di : "gồm"
    don_dat ||--o{ don_trang_bi : "thuê"
    trang_bi ||--o{ don_trang_bi : "được thuê"
    don_dat ||--o{ thanh_toan : "có"
    don_dat ||--o{ yeu_cau_huy_doi : "có"
    don_dat ||--o{ nhat_ky_don : "ghi"
    don_dat ||--o| danh_gia : "được đánh giá"
```

## 2. Các bảng

### 2.1. `nguoi_dung` – tài khoản khách và nhân viên
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| id | INT UNSIGNED | PK | |
| ho_ten | VARCHAR(100) | NOT NULL | |
| email | VARCHAR(150) | NOT NULL, UNIQUE | |
| so_dien_thoai | VARCHAR(15) | NOT NULL, UNIQUE | |
| mat_khau | VARCHAR(255) | NOT NULL | chuỗi bcrypt |
| vai_tro | ENUM('khach','dieu_hanh','quan_tri','marketing') | NOT NULL, DEFAULT 'khach' | thêm `marketing` 2026-12-27 (F34, F35, F38) |
| lien_he_khan_cap | VARCHAR(150) | NULL | họ tên + SĐT người thân |
| trang_thai | ENUM('hoat_dong','khoa') | NOT NULL, DEFAULT 'hoat_dong' | |
| so_lan_sai | TINYINT UNSIGNED | NOT NULL, DEFAULT 0 | BR-09 |
| khoa_den | DATETIME | NULL | khóa đăng nhập tới thời điểm này |
| phai_doi_mat_khau | TINYINT(1) | NOT NULL, DEFAULT 0 | 1 = đang dùng mật khẩu tạm do quản trị cấp, phải đổi trước khi dùng tiếp (F17, thêm 2026-12-26) |
| ly_do_khoa | VARCHAR(255) | NULL | lý do lần khóa gần nhất (F24); mở khóa vẫn giữ lại để xem lịch sử (thêm 2026-12-26) |
| khoa_luc | DATETIME | NULL | thời điểm lần khóa gần nhất (thêm 2026-12-26) |
| nguoi_khoa_id | INT UNSIGNED | NULL, FK → nguoi_dung.id, ON DELETE SET NULL | quản trị viên khóa lần gần nhất (thêm 2026-12-26) |
| ngay_tao | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP | |

- Chỉ lưu **lần khóa gần nhất** (quyết định 2026-12-26), không có bảng lịch sử khóa.
- Mật khẩu tạm chỉ lưu dạng bcrypt như mật khẩu thường; đổi mật khẩu (trang đổi mật khẩu hoặc "Quên mật khẩu") thì `phai_doi_mat_khau` về 0.

Máy đã có CSDL cũ (chưa chạy lại `npm run db:reset`) thì chạy (thêm 2026-12-26):
```sql
ALTER TABLE nguoi_dung
  ADD COLUMN phai_doi_mat_khau TINYINT(1) NOT NULL DEFAULT 0 AFTER khoa_den,
  ADD COLUMN ly_do_khoa VARCHAR(255) NULL AFTER phai_doi_mat_khau,
  ADD COLUMN khoa_luc DATETIME NULL AFTER ly_do_khoa,
  ADD COLUMN nguoi_khoa_id INT UNSIGNED NULL AFTER khoa_luc,
  ADD CONSTRAINT fk_nguoi_dung_nguoi_khoa FOREIGN KEY (nguoi_khoa_id) REFERENCES nguoi_dung (id) ON DELETE SET NULL;
```

### 2.2. `tour` – thông tin cung đường
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| id | INT UNSIGNED | PK | |
| slug | VARCHAR(160) | NOT NULL, UNIQUE | dùng trên URL `/tour-chi-tiet?slug=...` và API `/api/tours/:slug` |
| ten_tour | VARCHAR(150) | NOT NULL | |
| tinh | VARCHAR(60) | NOT NULL | |
| mien | ENUM('bac','trung','nam') | NOT NULL | |
| loai_hinh | ENUM('trekking','hiking','camping') | NOT NULL | |
| cap_do | ENUM('de','trung_binh','kho') | NOT NULL | BR-05 |
| thoi_luong | VARCHAR(10) | NOT NULL | '1N', '2N1Đ', '2N2Đ', '3N2Đ' |
| so_ngay | TINYINT UNSIGNED | NOT NULL | dùng để lọc, sắp xếp |
| quang_duong_km | DECIMAL(5,1) | NOT NULL | |
| do_cao_tich_luy_m | SMALLINT UNSIGNED | NOT NULL | |
| dinh_cao_nhat_m | SMALLINT UNSIGNED | NOT NULL | |
| gia_tron_goi | INT UNSIGNED | NOT NULL | giá/người, có xe đưa đón |
| gia_tu_tuc | INT UNSIGNED | NOT NULL | giá/người, tự di chuyển |
| mo_ta_ngan | VARCHAR(255) | NOT NULL | hiện trên thẻ tour |
| mo_ta | TEXT | NOT NULL | |
| diem_noi_bat | TEXT | NULL | mỗi dòng 1 ý |
| bao_gom | TEXT | NULL | mỗi dòng 1 ý |
| khong_bao_gom | TEXT | NULL | mỗi dòng 1 ý |
| chuan_bi | TEXT | NULL | đồ cần mang, mỗi dòng 1 ý |
| anh_dai_dien | VARCHAR(255) | NULL | đường dẫn trong `public/` |
| noi_bat | TINYINT(1) | NOT NULL, DEFAULT 0 | hiện ở trang chủ |
| trang_thai | ENUM('hien','an') | NOT NULL, DEFAULT 'hien' | |
| ngay_tao | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP | |

Chỉ mục: (`cap_do`), (`mien`), (`tinh`), (`trang_thai`).

### 2.3. `lich_trinh` – lịch trình theo ngày
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| id | INT UNSIGNED | PK | |
| tour_id | INT UNSIGNED | FK → tour.id, ON DELETE CASCADE | |
| ngay_thu | TINYINT UNSIGNED | NOT NULL | 1, 2, 3… |
| tieu_de | VARCHAR(150) | NOT NULL | |
| noi_dung | TEXT | NOT NULL | |

UNIQUE (`tour_id`, `ngay_thu`).

### 2.4. `anh_tour` – ảnh thư viện của tour
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| id | INT UNSIGNED | PK | |
| tour_id | INT UNSIGNED | FK → tour.id, ON DELETE CASCADE | |
| duong_dan | VARCHAR(255) | NOT NULL | |
| thu_tu | TINYINT UNSIGNED | NOT NULL, DEFAULT 0 | |

### 2.5. `lich_khoi_hanh` – các đợt khởi hành
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| id | INT UNSIGNED | PK | |
| tour_id | INT UNSIGNED | FK → tour.id | |
| ngay_di | DATE | NOT NULL | |
| ngay_ve | DATE | NOT NULL | |
| so_cho | SMALLINT UNSIGNED | NOT NULL | tổng số chỗ |
| so_khach_toi_thieu | SMALLINT UNSIGNED | NOT NULL, DEFAULT 1 | |
| gia_tron_goi | INT UNSIGNED | NOT NULL | giá/người của đợt này, có xe đưa đón (thêm 2026-12-24) |
| gia_tu_tuc | INT UNSIGNED | NOT NULL | giá/người của đợt này, tự di chuyển (thêm 2026-12-24) |
| trang_thai | ENUM('mo_ban','dong','hoan','huy') | NOT NULL, DEFAULT 'mo_ban' | |
| ngay_tao | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP | |

Chỉ mục: (`tour_id`, `ngay_di`). Số chỗ trống **không lưu**, luôn tính theo BR-01.

**Giá theo đợt (quyết định 2026-12-24):** giá vé tính theo `gia_tron_goi` / `gia_tu_tuc` của **đợt khởi hành** (BR-03). Hai cột cùng tên ở bảng `tour` là **giá gốc mặc định**: form quản trị điền sẵn khi tạo đợt mới, và dùng để hiển thị "giá từ" khi tour chưa có đợt nào.

### 2.6. `trang_bi` – trang bị cho thuê
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| id | INT UNSIGNED | PK | |
| ten | VARCHAR(100) | NOT NULL | gậy trekking, balo 40L, lều riêng… |
| gia_thue | INT UNSIGNED | NOT NULL | giá cho cả chuyến |
| mo_ta | VARCHAR(255) | NULL | |
| trang_thai | ENUM('hien','an') | NOT NULL, DEFAULT 'hien' | |

### 2.7. `don_dat` – đơn đặt tour
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| id | INT UNSIGNED | PK | |
| ma_don | CHAR(12) | NOT NULL, UNIQUE | TRK-XXXXXXXX (BR-07) |
| nguoi_dung_id | INT UNSIGNED | FK → nguoi_dung.id | người đặt |
| lich_khoi_hanh_id | INT UNSIGNED | FK → lich_khoi_hanh.id | |
| hang_ve | ENUM('tron_goi','tu_tuc') | NOT NULL | |
| so_nguoi | SMALLINT UNSIGNED | NOT NULL | |
| don_gia_ve | INT UNSIGNED | NOT NULL | giá vé/người tại thời điểm đặt |
| tien_ve | INT UNSIGNED | NOT NULL | BR-03 |
| tien_thue | INT UNSIGNED | NOT NULL, DEFAULT 0 | |
| giam_gia | INT UNSIGNED | NOT NULL, DEFAULT 0 | BR-04 |
| tong_tien | INT UNSIGNED | NOT NULL | |
| so_tien_hoan | INT UNSIGNED | NULL | số tiền nhân viên đã hoàn thủ công (1..`tong_tien`), ghi khi chuyển `can_hoan_tien → da_hoan_tien` (F32, thêm 2026-12-27) |
| ngay_hoan_tien | DATE | NULL | ngày hoàn tiền thủ công (thêm 2026-12-27); ghi chú hoàn tiền nằm trong `nhat_ky_don` |
| trang_thai | ENUM('cho_thanh_toan','da_xac_nhan','het_han','da_huy','yeu_cau_huy_doi','can_hoan_tien','da_hoan_tien','hoan_thanh') | NOT NULL, DEFAULT 'cho_thanh_toan' | BR-02 |
| het_han_luc | DATETIME | NOT NULL | thời điểm hết giữ chỗ (BR-01) |
| dong_y_mien_tru_luc | DATETIME | NOT NULL | lúc tick đồng ý miễn trừ và xác nhận đủ sức khỏe |
| ghi_chu | VARCHAR(255) | NULL | |
| ngay_tao | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP | |
| ngay_cap_nhat | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | |

Chỉ mục: (`lich_khoi_hanh_id`, `trang_thai`), (`nguoi_dung_id`), (`trang_thai`, `het_han_luc`).

- Duyệt dời (F32) chỉ đổi `lich_khoi_hanh_id`; `don_gia_ve`, `tong_tien` **giữ nguyên** dù đợt mới có giá khác (quyết định 2026-12-27).

Máy đã có CSDL cũ (chưa chạy lại `npm run db:reset`) thì chạy (thêm 2026-12-27):
```sql
ALTER TABLE don_dat
  ADD COLUMN so_tien_hoan INT UNSIGNED NULL AFTER tong_tien,
  ADD COLUMN ngay_hoan_tien DATE NULL AFTER so_tien_hoan;
ALTER TABLE yeu_cau_huy_doi
  ADD KEY idx_ycd_don_trang_thai (don_dat_id, trang_thai),
  ADD KEY idx_ycd_trang_thai_ngay (trang_thai, ngay_tao);
```

### 2.8. `nguoi_di` – thông tin từng người đi trong đơn
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| id | INT UNSIGNED | PK | |
| don_dat_id | INT UNSIGNED | FK → don_dat.id, ON DELETE CASCADE | |
| ho_ten | VARCHAR(100) | NOT NULL | |
| nam_sinh | SMALLINT UNSIGNED | NOT NULL | |
| so_dien_thoai | VARCHAR(15) | NULL | |
| lien_he_khan_cap | VARCHAR(150) | NULL | |

Không lưu thông tin sức khỏe, CCCD.

### 2.9. `don_trang_bi` – trang bị thuê trong đơn
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| don_dat_id | INT UNSIGNED | PK (cùng trang_bi_id), FK → don_dat.id, ON DELETE CASCADE | |
| trang_bi_id | INT UNSIGNED | PK (cùng don_dat_id), FK → trang_bi.id | |
| so_luong | SMALLINT UNSIGNED | NOT NULL | |
| don_gia | INT UNSIGNED | NOT NULL | giá thuê tại thời điểm đặt |

### 2.10. `thanh_toan` – các lần thanh toán qua VNPay
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| id | INT UNSIGNED | PK | |
| don_dat_id | INT UNSIGNED | FK → don_dat.id | |
| ma_giao_dich | VARCHAR(50) | NULL, UNIQUE | `vnp_TransactionNo` – dùng chống xử lý trùng IPN |
| so_tien | INT UNSIGNED | NOT NULL | |
| ket_qua | ENUM('thanh_cong','that_bai') | NOT NULL | |
| ma_phan_hoi | VARCHAR(10) | NULL | `vnp_ResponseCode` |
| ngan_hang | VARCHAR(20) | NULL | `vnp_BankCode` |
| du_lieu | JSON | NULL | toàn bộ tham số VNPay trả về (không có khóa bí mật) |
| ngay_tao | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP | |

### 2.11. `yeu_cau_huy_doi` – yêu cầu hủy hoặc dời tour
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| id | INT UNSIGNED | PK | |
| don_dat_id | INT UNSIGNED | FK → don_dat.id | |
| loai | ENUM('huy','doi') | NOT NULL | |
| ly_do | VARCHAR(500) | NOT NULL | |
| lich_moi_id | INT UNSIGNED | NULL, FK → lich_khoi_hanh.id | chỉ dùng khi loai = 'doi' |
| trang_thai | ENUM('cho_xu_ly','dong_y','tu_choi') | NOT NULL, DEFAULT 'cho_xu_ly' | |
| ghi_chu_xu_ly | VARCHAR(255) | NULL | |
| nguoi_xu_ly_id | INT UNSIGNED | NULL, FK → nguoi_dung.id | |
| ngay_tao | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP | |
| ngay_xu_ly | DATETIME | NULL | |

Chỉ mục (thêm 2026-12-27): (`don_dat_id`, `trang_thai`) – kiểm tra "mỗi đơn tối đa 1 yêu cầu `cho_xu_ly`"; (`trang_thai`, `ngay_tao`) – danh sách quản trị.

- `ghi_chu_xu_ly`: ghi chú khi duyệt, hoặc lý do từ chối (bắt buộc) – **khách thấy** ở chi tiết đơn và trong email kết quả.
- Hủy cả đợt: yêu cầu `cho_xu_ly` của các đơn trong đợt được đóng tự động (`huy` → `dong_y`, `doi` → `tu_choi`, ghi chú "Đợt khởi hành bị hủy: …").
- Hủy cả đợt: yêu cầu dời `cho_xu_ly` có `lich_moi_id` = đợt bị hủy → `tu_choi`, ghi chú "Đợt khởi hành mới đã bị hủy" (L31, 2026-12-27).

### 2.12. `nhat_ky_don` – lịch sử đổi trạng thái đơn
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| id | INT UNSIGNED | PK | |
| don_dat_id | INT UNSIGNED | FK → don_dat.id, ON DELETE CASCADE | |
| tu_trang_thai | VARCHAR(30) | NULL | NULL khi mới tạo đơn |
| sang_trang_thai | VARCHAR(30) | NOT NULL | |
| nguoi_thuc_hien_id | INT UNSIGNED | NULL, FK → nguoi_dung.id | NULL = hệ thống |
| ghi_chu | VARCHAR(255) | NULL | |
| ngay_tao | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP | |

### 2.13. `tu_van` – yêu cầu tư vấn (kể cả doanh nghiệp đặt tour riêng)
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| id | INT UNSIGNED | PK | |
| ho_ten | VARCHAR(100) | NOT NULL | |
| so_dien_thoai | VARCHAR(15) | NOT NULL | |
| email | VARCHAR(150) | NULL | |
| tour_id | INT UNSIGNED | NULL, FK → tour.id | tour quan tâm |
| so_nguoi_du_kien | SMALLINT UNSIGNED | NULL | |
| ngay_du_kien | DATE | NULL | ngày khách dự kiến đi, khách tự chọn ở form tư vấn (thêm 2026-12-26) |
| noi_dung | TEXT | NOT NULL | |
| trang_thai | ENUM('moi','dang_xu_ly','da_xu_ly') | NOT NULL, DEFAULT 'moi' | Mới / Đang xử lý / Đã xong (thêm `dang_xu_ly` 2026-12-26) |
| ghi_chu_noi_bo | VARCHAR(1000) | NULL | ghi chú của nhân viên, khách không thấy (thêm 2026-12-26) |
| nguoi_xu_ly_id | INT UNSIGNED | NULL, FK → nguoi_dung.id | nhân viên cập nhật gần nhất |
| ngay_tao | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP | |

Máy đã có CSDL cũ (chưa chạy lại `npm run db:reset`) thì chạy (thêm 2026-12-26):
```sql
ALTER TABLE tu_van
  MODIFY trang_thai ENUM('moi','dang_xu_ly','da_xu_ly') NOT NULL DEFAULT 'moi',
  ADD COLUMN ghi_chu_noi_bo VARCHAR(1000) NULL AFTER trang_thai;
```

### 2.14. `dat_lai_mat_khau` – token quên mật khẩu
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| id | INT UNSIGNED | PK | |
| nguoi_dung_id | INT UNSIGNED | FK → nguoi_dung.id, ON DELETE CASCADE | |
| token_hash | CHAR(64) | NOT NULL, UNIQUE | lưu SHA-256 của token, không lưu token gốc |
| het_han | DATETIME | NOT NULL | 30 phút (BR-09) |
| da_dung | TINYINT(1) | NOT NULL, DEFAULT 0 | |
| ngay_tao | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP | |

### 2.15. `danh_gia` – đánh giá sau chuyến đi (mức "Nên có")
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| id | INT UNSIGNED | PK | |
| don_dat_id | INT UNSIGNED | FK → don_dat.id, UNIQUE | mỗi đơn 1 đánh giá |
| so_sao | TINYINT UNSIGNED | NOT NULL | 1–5 |
| noi_dung | TEXT | NULL | |
| trang_thai | ENUM('hien','an') | NOT NULL, DEFAULT 'hien' | |
| ly_do_an | VARCHAR(255) | NULL | lý do lần ẩn gần nhất (F38, bắt buộc 5–255 ký tự khi ẩn); hiện lại vẫn giữ để tra cứu – khách thấy khi đánh giá đang ẩn (thêm 2026-12-27) |
| an_luc | DATETIME | NULL | thời điểm lần ẩn gần nhất (thêm 2026-12-27) |
| nguoi_an_id | INT UNSIGNED | NULL, FK → nguoi_dung.id, ON DELETE SET NULL | người ẩn lần gần nhất (thêm 2026-12-27) |
| ngay_tao | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP | |

Chỉ mục (thêm 2026-12-27): (`trang_thai`, `ngay_tao`) – danh sách quản trị và đánh giá đang hiện.

- Không có cột `tour_id`: tour lấy qua `don_dat → lich_khoi_hanh → tour` (đơn dời đợt vẫn cùng tour – BR-10).
- Không sửa, không xóa đánh giá (quyết định 2026-12-27); chỉ ẩn/hiện. Seed **không** tạo đánh giá mẫu (không dùng đánh giá giả).

Máy đã có CSDL cũ (chưa chạy lại `npm run db:reset`) thì chạy (thêm 2026-12-27):
```sql
ALTER TABLE danh_gia
  ADD COLUMN ly_do_an VARCHAR(255) NULL AFTER trang_thai,
  ADD COLUMN an_luc DATETIME NULL AFTER ly_do_an,
  ADD COLUMN nguoi_an_id INT UNSIGNED NULL AFTER an_luc,
  ADD KEY idx_danh_gia_trang_thai_ngay (trang_thai, ngay_tao),
  ADD CONSTRAINT fk_danh_gia_nguoi_an FOREIGN KEY (nguoi_an_id) REFERENCES nguoi_dung (id) ON DELETE SET NULL;
```

### 2.16. `sessions` – phiên đăng nhập (thêm 2026-12-24)
Bảng do thư viện `express-mysql-session` đọc/ghi; code của nhóm **không** viết SQL vào bảng này. Tên bảng/cột tiếng Anh theo mặc định của thư viện (ngoại lệ quy ước đặt tên). Không có cột `id`.

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| session_id | VARCHAR(128) COLLATE utf8mb4_bin | PK | mã phiên, nằm trong cookie `trekaholic.sid` |
| expires | INT UNSIGNED | NOT NULL | thời điểm hết hạn (Unix time, giây) = hạn của cookie: 7 ngày kể từ lần phiên được ghi gần nhất (cập nhật 2026-12-26, trước đây 1 ngày) |
| data | MEDIUMTEXT COLLATE utf8mb4_bin | NULL | nội dung `req.session` dạng JSON: `user` `{id, ho_ten, vai_tro}`, `cart` (BR-08) |

- Thư viện tự xóa phiên hết hạn mỗi 15 phút; đăng xuất thì xóa dòng của phiên đó.
- Máy chưa chạy lại `npm run db:schema` thì thư viện tự tạo bảng khi server khởi động (cùng cấu trúc).
- `npm run db:seed` xóa sạch bảng này (id người dùng được đánh lại nên phiên cũ có thể trỏ nhầm người).

### 2.17. `bai_viet` – bài viết kinh nghiệm (F34, thêm 2026-12-27)
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| id | INT UNSIGNED | PK | |
| slug | VARCHAR(160) | NOT NULL, UNIQUE | URL `/tin-tuc-chi-tiet?slug=...`; bỏ trống thì tự tạo từ tiêu đề, trùng thêm "-2" |
| tieu_de | VARCHAR(200) | NOT NULL | 10–200 ký tự |
| chuyen_muc | VARCHAR(50) | NOT NULL | chữ tự do: "Chuẩn bị", "An toàn"… |
| tom_tat | VARCHAR(300) | NOT NULL | hiện trên thẻ bài |
| noi_dung | TEXT | NOT NULL | văn bản thường theo quy ước BR-12 (không lưu HTML) |
| anh_dai_dien | VARCHAR(255) | NULL | `/uploads/posts/...` hoặc ảnh mẫu `/images/...` |
| trang_thai | ENUM('hien','an') | NOT NULL, DEFAULT 'an' | bài mới là nháp (ẩn) |
| nguoi_tao_id | INT UNSIGNED | NULL, FK → nguoi_dung.id, ON DELETE SET NULL | |
| ngay_tao | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP | ngày hiện trên trang khách |
| ngay_cap_nhat | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | |

Chỉ mục: (`trang_thai`, `ngay_tao`). Không xóa bài, chỉ ẩn/hiện (quyết định 2026-12-27).

### 2.18. `banner` – slide trang chủ (F35, thêm 2026-12-27)
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| id | INT UNSIGNED | PK | |
| tieu_de | VARCHAR(120) | NOT NULL | 5–120 ký tự |
| phu_de | VARCHAR(60) | NULL | dòng nhỏ phía trên tiêu đề |
| mo_ta | VARCHAR(255) | NULL | |
| anh | VARCHAR(255) | NULL | `/uploads/banners/...` hoặc `/images/...`; chưa có ảnh thì không bật được |
| lien_ket | VARCHAR(255) | NOT NULL | chỉ đường dẫn nội bộ: bắt đầu "/" và không bắt đầu "//" |
| chu_nut | VARCHAR(40) | NOT NULL, DEFAULT 'Xem thêm' | |
| thu_tu | SMALLINT UNSIGNED | NOT NULL, DEFAULT 0 | nhỏ hiện trước |
| trang_thai | ENUM('bat','tat') | NOT NULL, DEFAULT 'tat' | |
| hien_tu | DATETIME | NULL | NULL = hiện ngay |
| hien_den | DATETIME | NULL | NULL = không hết hạn; phải sau `hien_tu` |
| ngay_tao | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP | |

Chỉ mục: (`trang_thai`, `thu_tu`). Banner được **xóa hẳn** (không bảng nào tham chiếu), xóa kèm file ảnh đã tải lên.

Máy đã có CSDL cũ (chưa chạy lại `npm run db:reset`) thì chạy (thêm 2026-12-27) – nên chạy `npm run db:reset` để có luôn bài viết, banner và tài khoản mẫu:
```sql
ALTER TABLE nguoi_dung
  MODIFY vai_tro ENUM('khach','dieu_hanh','quan_tri','marketing') NOT NULL DEFAULT 'khach';
-- rồi chạy 2 câu CREATE TABLE bai_viet, banner trong database/schema.sql (mục 2.17, 2.18)
```

## 3. Câu truy vấn tính chỗ trống (BR-01)
```sql
SELECT lk.so_cho - COALESCE(SUM(
         CASE
           WHEN d.trang_thai IN ('da_xac_nhan','yeu_cau_huy_doi','hoan_thanh') THEN d.so_nguoi
           WHEN d.trang_thai = 'cho_thanh_toan' AND d.het_han_luc > NOW() THEN d.so_nguoi
           ELSE 0
         END), 0) AS so_cho_trong
FROM lich_khoi_hanh lk
LEFT JOIN don_dat d ON d.lich_khoi_hanh_id = lk.id
WHERE lk.id = ?
GROUP BY lk.id, lk.so_cho;
```

## 4. Dữ liệu mẫu (`scripts/seed.js`)
- Ngày khởi hành tính **tương đối theo ngày chạy seed**, nên chạy lại lúc nào cũng có đợt ở tương lai. Riêng đơn `hoan_thanh` mẫu nằm ở 1 đợt đã qua (trạng thái `dong`).
- Mật khẩu demo lấy từ biến `DEMO_PASSWORD` trong `.env` (giá trị ghi ở README), không ghi trong code.
- **30 tour** tự viết nội dung (không sao chép website khác): 10 miền Bắc, 8 miền Trung/Tây Nguyên, 12 miền Nam; đủ 3 cấp độ, 3 loại hình; số liệu km/độ cao hợp lý và khớp BR-05; mỗi tour 2–3 ngày lịch trình.
- **6 tour có ảnh thật** (trường `anh` trong `scripts/seed-data/tours.js`, nguồn ở `public/images/CREDITS.md`); 24 tour còn lại dùng hình vẽ theo loại hình (thêm 2026-12-28).
- Mỗi tour **3–4 đợt khởi hành** trong 3 tháng tới, 12–20 chỗ mỗi đợt; có ít nhất 1 đợt gần hết chỗ để thử giữ chỗ.
- **6 trang bị:** gậy trekking, balo 40L, lều riêng, túi ngủ, đèn đội đầu, áo mưa.
- **Tài khoản demo** (mật khẩu băm bằng bcrypt, chỉ dùng trên máy):
  - `admin@trekaholic.local` – vai trò `quan_tri`
  - `dieuhanh@trekaholic.local` – vai trò `dieu_hanh`
  - `marketing@trekaholic.local` – vai trò `marketing` (thêm 2026-12-27)
  - `khach1@trekaholic.local`, `khach2@trekaholic.local` – vai trò `khach`
- **Vài đơn mẫu** ở các trạng thái khác nhau, trong đó `khach1` có 1 đơn `hoan_thanh` để thử lịch sử tour và ưu đãi khách cũ.
- 3 đơn `da_xac_nhan` (mỗi đơn có 1 dòng `thanh_toan` thành công): khach1 – Tà Năng, khach2 – Bà Đen (11 người), khach2 – Bidoup 2 người (thêm 2026-12-27, tour có nhiều đợt để thử hủy/dời F14). Không có yêu cầu hủy/dời mẫu – tạo bằng thao tác thật khi demo.
- **4 bài viết** (đang hiện) và **3 banner** (đang bật) – nội dung trước đây viết cứng trong `tin-tuc.html` và slider `index.html`, chuyển vào `scripts/seed-data/content.js` (thêm 2026-12-27).
- Dữ liệu cá nhân trong seed là dữ liệu giả.

## 5. Ghi chú
- Phiên đăng nhập (`express-session`) dùng bộ nhớ mặc định khi phát triển; nếu cần giữ phiên sau khi khởi động lại server thì đề xuất thêm bảng `sessions` trước khi làm.
  _(Cập nhật 2026-12-24: nhóm đã đồng ý – phiên lưu trong bảng `sessions`, xem mục 2.16.)_
- Chức năng Marketing (bài viết, banner) thuộc mức "Nên có"; khi làm sẽ thêm bảng `bai_viet`, `banner` và cập nhật file này.
  _(Cập nhật 2026-12-27: đã thêm – mục 2.17, 2.18; vai trò `marketing` ở mục 2.1.)_
