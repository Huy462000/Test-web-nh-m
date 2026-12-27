-- =====================================================================
-- Trekaholic – tạo database và 18 bảng theo docs/DATABASE.md
--   (17 bảng nghiệp vụ + bảng sessions lưu phiên đăng nhập)
-- Tương thích MariaDB 10.4 (XAMPP) và MySQL 8.
-- Chạy bằng: npm run db:schema
-- CHÚ Ý: file này XÓA và tạo lại các bảng của database trekaholic
--        (mất dữ liệu cũ trong trekaholic). Không đụng tới database khác.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS trekaholic
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE trekaholic;

SET NAMES utf8mb4;

-- Tạm tắt kiểm tra khóa ngoại để xóa bảng theo thứ tự bất kỳ
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS banner;
DROP TABLE IF EXISTS bai_viet;
DROP TABLE IF EXISTS danh_gia;
DROP TABLE IF EXISTS dat_lai_mat_khau;
DROP TABLE IF EXISTS tu_van;
DROP TABLE IF EXISTS nhat_ky_don;
DROP TABLE IF EXISTS yeu_cau_huy_doi;
DROP TABLE IF EXISTS thanh_toan;
DROP TABLE IF EXISTS don_trang_bi;
DROP TABLE IF EXISTS nguoi_di;
DROP TABLE IF EXISTS don_dat;
DROP TABLE IF EXISTS trang_bi;
DROP TABLE IF EXISTS lich_khoi_hanh;
DROP TABLE IF EXISTS anh_tour;
DROP TABLE IF EXISTS lich_trinh;
DROP TABLE IF EXISTS tour;
DROP TABLE IF EXISTS nguoi_dung;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- 2.1. nguoi_dung – tài khoản khách và nhân viên
-- ---------------------------------------------------------------------
CREATE TABLE nguoi_dung (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  ho_ten           VARCHAR(100) NOT NULL,
  email            VARCHAR(150) NOT NULL,
  so_dien_thoai    VARCHAR(15)  NOT NULL,
  mat_khau         VARCHAR(255) NOT NULL,                 -- chuỗi bcrypt
  vai_tro          ENUM('khach','dieu_hanh','quan_tri','marketing') NOT NULL DEFAULT 'khach',
  lien_he_khan_cap VARCHAR(150) NULL,
  trang_thai       ENUM('hoat_dong','khoa') NOT NULL DEFAULT 'hoat_dong',
  so_lan_sai       TINYINT UNSIGNED NOT NULL DEFAULT 0,   -- BR-09
  khoa_den         DATETIME NULL,
  phai_doi_mat_khau TINYINT(1) NOT NULL DEFAULT 0,        -- 1 = đang dùng mật khẩu tạm do quản trị cấp (F17)
  ly_do_khoa       VARCHAR(255) NULL,                     -- lý do lần khóa gần nhất (F24), giữ lại khi mở khóa
  khoa_luc         DATETIME NULL,                         -- thời điểm lần khóa gần nhất
  nguoi_khoa_id    INT UNSIGNED NULL,                     -- quản trị viên khóa lần gần nhất
  ngay_tao         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_nguoi_dung_email (email),
  UNIQUE KEY uq_nguoi_dung_sdt (so_dien_thoai),
  CONSTRAINT fk_nguoi_dung_nguoi_khoa FOREIGN KEY (nguoi_khoa_id) REFERENCES nguoi_dung (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2.2. tour – thông tin cung đường
-- ---------------------------------------------------------------------
CREATE TABLE tour (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug              VARCHAR(160) NOT NULL,
  ten_tour          VARCHAR(150) NOT NULL,
  tinh              VARCHAR(60)  NOT NULL,
  mien              ENUM('bac','trung','nam') NOT NULL,
  loai_hinh         ENUM('trekking','hiking','camping') NOT NULL,
  cap_do            ENUM('de','trung_binh','kho') NOT NULL,  -- BR-05
  thoi_luong        VARCHAR(10)  NOT NULL,                   -- '1N', '2N1Đ', '3N2Đ'...
  so_ngay           TINYINT UNSIGNED NOT NULL,
  quang_duong_km    DECIMAL(5,1) NOT NULL,
  do_cao_tich_luy_m SMALLINT UNSIGNED NOT NULL,
  dinh_cao_nhat_m   SMALLINT UNSIGNED NOT NULL,
  gia_tron_goi      INT UNSIGNED NOT NULL,                   -- giá gốc mặc định
  gia_tu_tuc        INT UNSIGNED NOT NULL,                   -- giá gốc mặc định
  mo_ta_ngan        VARCHAR(255) NOT NULL,
  mo_ta             TEXT NOT NULL,
  diem_noi_bat      TEXT NULL,
  bao_gom           TEXT NULL,
  khong_bao_gom     TEXT NULL,
  chuan_bi          TEXT NULL,
  anh_dai_dien      VARCHAR(255) NULL,
  noi_bat           TINYINT(1) NOT NULL DEFAULT 0,
  trang_thai        ENUM('hien','an') NOT NULL DEFAULT 'hien',
  ngay_tao          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tour_slug (slug),
  KEY idx_tour_cap_do (cap_do),
  KEY idx_tour_mien (mien),
  KEY idx_tour_tinh (tinh),
  KEY idx_tour_trang_thai (trang_thai)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2.3. lich_trinh – lịch trình theo ngày
-- ---------------------------------------------------------------------
CREATE TABLE lich_trinh (
  id       INT UNSIGNED NOT NULL AUTO_INCREMENT,
  tour_id  INT UNSIGNED NOT NULL,
  ngay_thu TINYINT UNSIGNED NOT NULL,
  tieu_de  VARCHAR(150) NOT NULL,
  noi_dung TEXT NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_lich_trinh_tour_ngay (tour_id, ngay_thu),
  CONSTRAINT fk_lich_trinh_tour FOREIGN KEY (tour_id) REFERENCES tour (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2.4. anh_tour – ảnh thư viện của tour
-- ---------------------------------------------------------------------
CREATE TABLE anh_tour (
  id        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  tour_id   INT UNSIGNED NOT NULL,
  duong_dan VARCHAR(255) NOT NULL,
  thu_tu    TINYINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  CONSTRAINT fk_anh_tour_tour FOREIGN KEY (tour_id) REFERENCES tour (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2.5. lich_khoi_hanh – các đợt khởi hành (giá theo đợt)
-- ---------------------------------------------------------------------
CREATE TABLE lich_khoi_hanh (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  tour_id            INT UNSIGNED NOT NULL,
  ngay_di            DATE NOT NULL,
  ngay_ve            DATE NOT NULL,
  so_cho             SMALLINT UNSIGNED NOT NULL,
  so_khach_toi_thieu SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  gia_tron_goi       INT UNSIGNED NOT NULL,   -- giá/người của đợt này (BR-03)
  gia_tu_tuc         INT UNSIGNED NOT NULL,
  trang_thai         ENUM('mo_ban','dong','hoan','huy') NOT NULL DEFAULT 'mo_ban',
  ngay_tao           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_lkh_tour_ngay (tour_id, ngay_di),
  -- Không CASCADE: tour đã có đợt/đơn thì không xóa được, chỉ ẩn (F20)
  CONSTRAINT fk_lkh_tour FOREIGN KEY (tour_id) REFERENCES tour (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2.6. trang_bi – trang bị cho thuê
-- ---------------------------------------------------------------------
CREATE TABLE trang_bi (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  ten        VARCHAR(100) NOT NULL,
  gia_thue   INT UNSIGNED NOT NULL,          -- giá cho cả chuyến
  mo_ta      VARCHAR(255) NULL,
  trang_thai ENUM('hien','an') NOT NULL DEFAULT 'hien',
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2.7. don_dat – đơn đặt tour
-- ---------------------------------------------------------------------
CREATE TABLE don_dat (
  id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  ma_don              CHAR(12) NOT NULL,           -- TRK-XXXXXXXX (BR-07)
  nguoi_dung_id       INT UNSIGNED NOT NULL,
  lich_khoi_hanh_id   INT UNSIGNED NOT NULL,
  hang_ve             ENUM('tron_goi','tu_tuc') NOT NULL,
  so_nguoi            SMALLINT UNSIGNED NOT NULL,
  don_gia_ve          INT UNSIGNED NOT NULL,
  tien_ve             INT UNSIGNED NOT NULL,
  tien_thue           INT UNSIGNED NOT NULL DEFAULT 0,
  giam_gia            INT UNSIGNED NOT NULL DEFAULT 0,
  tong_tien           INT UNSIGNED NOT NULL,
  so_tien_hoan        INT UNSIGNED NULL,           -- số tiền đã hoàn thủ công (nhân viên ghi nhận – F32)
  ngay_hoan_tien      DATE NULL,                   -- ngày hoàn tiền thủ công
  trang_thai          ENUM('cho_thanh_toan','da_xac_nhan','het_han','da_huy','yeu_cau_huy_doi',
                           'can_hoan_tien','da_hoan_tien','hoan_thanh') NOT NULL DEFAULT 'cho_thanh_toan',
  het_han_luc         DATETIME NOT NULL,           -- hết giữ chỗ (BR-01)
  dong_y_mien_tru_luc DATETIME NOT NULL,
  ghi_chu             VARCHAR(255) NULL,
  ngay_tao            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ngay_cap_nhat       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_don_dat_ma_don (ma_don),
  KEY idx_don_lkh_trang_thai (lich_khoi_hanh_id, trang_thai),
  KEY idx_don_nguoi_dung (nguoi_dung_id),
  KEY idx_don_trang_thai_het_han (trang_thai, het_han_luc),
  CONSTRAINT fk_don_nguoi_dung FOREIGN KEY (nguoi_dung_id) REFERENCES nguoi_dung (id),
  CONSTRAINT fk_don_lkh FOREIGN KEY (lich_khoi_hanh_id) REFERENCES lich_khoi_hanh (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2.8. nguoi_di – từng người đi trong đơn (không lưu sức khỏe, CCCD)
-- ---------------------------------------------------------------------
CREATE TABLE nguoi_di (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  don_dat_id       INT UNSIGNED NOT NULL,
  ho_ten           VARCHAR(100) NOT NULL,
  nam_sinh         SMALLINT UNSIGNED NOT NULL,
  so_dien_thoai    VARCHAR(15) NULL,
  lien_he_khan_cap VARCHAR(150) NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_nguoi_di_don FOREIGN KEY (don_dat_id) REFERENCES don_dat (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2.9. don_trang_bi – trang bị thuê trong đơn (khóa chính 2 cột)
-- ---------------------------------------------------------------------
CREATE TABLE don_trang_bi (
  don_dat_id  INT UNSIGNED NOT NULL,
  trang_bi_id INT UNSIGNED NOT NULL,
  so_luong    SMALLINT UNSIGNED NOT NULL,
  don_gia     INT UNSIGNED NOT NULL,         -- giá thuê tại thời điểm đặt
  PRIMARY KEY (don_dat_id, trang_bi_id),
  CONSTRAINT fk_dtb_don FOREIGN KEY (don_dat_id) REFERENCES don_dat (id) ON DELETE CASCADE,
  CONSTRAINT fk_dtb_trang_bi FOREIGN KEY (trang_bi_id) REFERENCES trang_bi (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2.10. thanh_toan – các lần thanh toán qua VNPay
-- ---------------------------------------------------------------------
CREATE TABLE thanh_toan (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  don_dat_id   INT UNSIGNED NOT NULL,
  ma_giao_dich VARCHAR(50) NULL,             -- vnp_TransactionNo, chống xử lý trùng IPN
  so_tien      INT UNSIGNED NOT NULL,
  ket_qua      ENUM('thanh_cong','that_bai') NOT NULL,
  ma_phan_hoi  VARCHAR(10) NULL,
  ngan_hang    VARCHAR(20) NULL,
  du_lieu      JSON NULL,                    -- MariaDB: LONGTEXT + JSON_VALID
  ngay_tao     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_thanh_toan_ma_gd (ma_giao_dich),
  CONSTRAINT fk_thanh_toan_don FOREIGN KEY (don_dat_id) REFERENCES don_dat (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2.11. yeu_cau_huy_doi – yêu cầu hủy hoặc dời tour
-- ---------------------------------------------------------------------
CREATE TABLE yeu_cau_huy_doi (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  don_dat_id     INT UNSIGNED NOT NULL,
  loai           ENUM('huy','doi') NOT NULL,
  ly_do          VARCHAR(500) NOT NULL,
  lich_moi_id    INT UNSIGNED NULL,          -- chỉ dùng khi loai = 'doi'
  trang_thai     ENUM('cho_xu_ly','dong_y','tu_choi') NOT NULL DEFAULT 'cho_xu_ly',
  ghi_chu_xu_ly  VARCHAR(255) NULL,
  nguoi_xu_ly_id INT UNSIGNED NULL,
  ngay_tao       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ngay_xu_ly     DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_ycd_don_trang_thai (don_dat_id, trang_thai),
  KEY idx_ycd_trang_thai_ngay (trang_thai, ngay_tao),
  CONSTRAINT fk_ycd_don FOREIGN KEY (don_dat_id) REFERENCES don_dat (id),
  CONSTRAINT fk_ycd_lich_moi FOREIGN KEY (lich_moi_id) REFERENCES lich_khoi_hanh (id),
  CONSTRAINT fk_ycd_nguoi_xu_ly FOREIGN KEY (nguoi_xu_ly_id) REFERENCES nguoi_dung (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2.12. nhat_ky_don – lịch sử đổi trạng thái đơn
-- ---------------------------------------------------------------------
CREATE TABLE nhat_ky_don (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  don_dat_id         INT UNSIGNED NOT NULL,
  tu_trang_thai      VARCHAR(30) NULL,       -- NULL khi mới tạo đơn
  sang_trang_thai    VARCHAR(30) NOT NULL,
  nguoi_thuc_hien_id INT UNSIGNED NULL,      -- NULL = hệ thống
  ghi_chu            VARCHAR(255) NULL,
  ngay_tao           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_nkd_don FOREIGN KEY (don_dat_id) REFERENCES don_dat (id) ON DELETE CASCADE,
  CONSTRAINT fk_nkd_nguoi FOREIGN KEY (nguoi_thuc_hien_id) REFERENCES nguoi_dung (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2.13. tu_van – yêu cầu tư vấn
-- ---------------------------------------------------------------------
CREATE TABLE tu_van (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  ho_ten           VARCHAR(100) NOT NULL,
  so_dien_thoai    VARCHAR(15)  NOT NULL,
  email            VARCHAR(150) NULL,
  tour_id          INT UNSIGNED NULL,
  so_nguoi_du_kien SMALLINT UNSIGNED NULL,
  ngay_du_kien     DATE NULL,
  noi_dung         TEXT NOT NULL,
  trang_thai       ENUM('moi','dang_xu_ly','da_xu_ly') NOT NULL DEFAULT 'moi',
  ghi_chu_noi_bo   VARCHAR(1000) NULL,
  nguoi_xu_ly_id   INT UNSIGNED NULL,
  ngay_tao         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_tu_van_tour FOREIGN KEY (tour_id) REFERENCES tour (id),
  CONSTRAINT fk_tu_van_nguoi_xu_ly FOREIGN KEY (nguoi_xu_ly_id) REFERENCES nguoi_dung (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2.14. dat_lai_mat_khau – token quên mật khẩu (lưu SHA-256)
-- ---------------------------------------------------------------------
CREATE TABLE dat_lai_mat_khau (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nguoi_dung_id INT UNSIGNED NOT NULL,
  token_hash    CHAR(64) NOT NULL,
  het_han       DATETIME NOT NULL,           -- 30 phút (BR-09)
  da_dung       TINYINT(1) NOT NULL DEFAULT 0,
  ngay_tao      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_dlmk_token (token_hash),
  CONSTRAINT fk_dlmk_nguoi_dung FOREIGN KEY (nguoi_dung_id) REFERENCES nguoi_dung (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2.15. danh_gia – đánh giá sau chuyến đi (Nên có)
-- ---------------------------------------------------------------------
CREATE TABLE danh_gia (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  don_dat_id INT UNSIGNED NOT NULL,
  so_sao     TINYINT UNSIGNED NOT NULL,      -- 1–5 (kiểm tra ở service)
  noi_dung   TEXT NULL,
  trang_thai ENUM('hien','an') NOT NULL DEFAULT 'hien',
  ly_do_an    VARCHAR(255) NULL,             -- lý do lần ẩn gần nhất (F38); hiện lại vẫn giữ
  an_luc      DATETIME NULL,                 -- lúc ẩn gần nhất
  nguoi_an_id INT UNSIGNED NULL,             -- người ẩn gần nhất
  ngay_tao   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_danh_gia_don (don_dat_id),   -- mỗi đơn 1 đánh giá
  KEY idx_danh_gia_trang_thai_ngay (trang_thai, ngay_tao),
  CONSTRAINT fk_danh_gia_don FOREIGN KEY (don_dat_id) REFERENCES don_dat (id),
  CONSTRAINT fk_danh_gia_nguoi_an FOREIGN KEY (nguoi_an_id) REFERENCES nguoi_dung (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2.16. sessions – phiên đăng nhập (thư viện express-mysql-session đọc/ghi)
-- Tên bảng/cột tiếng Anh vì theo đúng mặc định của thư viện (ngoại lệ quy ước đặt tên).
-- Cấu trúc giống file schema.sql của thư viện (để thư viện không phải tự tạo bảng).
-- ---------------------------------------------------------------------
CREATE TABLE sessions (
  session_id VARCHAR(128) COLLATE utf8mb4_bin NOT NULL,   -- mã phiên (nằm trong cookie trekaholic.sid)
  expires    INT UNSIGNED NOT NULL,                       -- thời điểm hết hạn (Unix time, giây)
  data       MEDIUMTEXT COLLATE utf8mb4_bin NULL,         -- nội dung req.session dạng JSON (user, cart)
  PRIMARY KEY (session_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- ---------------------------------------------------------------------
-- 2.17. bai_viet – bài viết kinh nghiệm (F34, thêm 2026-12-27)
-- noi_dung: văn bản thường; dòng trống = đoạn mới, "- " = gạch đầu dòng, "## " = tiêu đề nhỏ.
-- Không xóa bài, chỉ ẩn/hiện. Bài mới mặc định 'an' (nháp).
-- ---------------------------------------------------------------------
CREATE TABLE bai_viet (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug          VARCHAR(160) NOT NULL,
  tieu_de       VARCHAR(200) NOT NULL,
  chuyen_muc    VARCHAR(50) NOT NULL,
  tom_tat       VARCHAR(300) NOT NULL,
  noi_dung      TEXT NOT NULL,
  anh_dai_dien  VARCHAR(255) NULL,
  trang_thai    ENUM('hien','an') NOT NULL DEFAULT 'an',
  nguoi_tao_id  INT UNSIGNED NULL,
  ngay_tao      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ngay_cap_nhat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_bai_viet_slug (slug),
  KEY idx_bai_viet_trang_thai_ngay (trang_thai, ngay_tao),
  CONSTRAINT fk_bai_viet_nguoi_tao FOREIGN KEY (nguoi_tao_id) REFERENCES nguoi_dung (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2.18. banner – slide trang chủ (F35, thêm 2026-12-27)
-- Trang chủ chỉ hiện banner 'bat', đã có ảnh và đang trong khoảng hien_tu..hien_den (NULL = không giới hạn).
-- lien_ket chỉ nhận đường dẫn nội bộ ("/...", không "//"). Banner được xóa hẳn.
-- ---------------------------------------------------------------------
CREATE TABLE banner (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  tieu_de    VARCHAR(120) NOT NULL,
  phu_de     VARCHAR(60) NULL,
  mo_ta      VARCHAR(255) NULL,
  anh        VARCHAR(255) NULL,
  lien_ket   VARCHAR(255) NOT NULL,
  chu_nut    VARCHAR(40) NOT NULL DEFAULT 'Xem thêm',
  thu_tu     SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  trang_thai ENUM('bat','tat') NOT NULL DEFAULT 'tat',
  hien_tu    DATETIME NULL,
  hien_den   DATETIME NULL,
  ngay_tao   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_banner_trang_thai_thu_tu (trang_thai, thu_tu)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
