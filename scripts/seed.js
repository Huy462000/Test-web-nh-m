// Chèn dữ liệu mẫu (GIẢ) vào database trekaholic.
// Cách chạy: npm run db:seed   (hoặc npm run db:reset để tạo lại bảng rồi seed)
// - Xóa sạch dữ liệu cũ trong 17 bảng nghiệp vụ của trekaholic rồi chèn lại (chạy lại bao nhiêu lần cũng được).
// - Mật khẩu demo lấy từ DEMO_PASSWORD trong .env, mã hóa bằng bcrypt trước khi lưu.
// - Ngày khởi hành tính theo ngày chạy script nên luôn nằm ở tương lai.
// Đây là công cụ chạy tay (không thuộc ứng dụng) nên được viết SQL trực tiếp tại đây.
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const env = require('../src/config/env');
const { generateBookingCode } = require('../src/utils/bookingCode');
const { levelOf } = require('../src/utils/level'); // BR-05 dùng chung với trang quản trị
const { tours, defaults } = require('./seed-data/tours');
const { gear, users, consultations } = require('./seed-data/others');
const { posts, banners } = require('./seed-data/content');

const TABLES = [
  'banner', 'bai_viet', 'danh_gia', 'dat_lai_mat_khau', 'tu_van', 'nhat_ky_don', 'yeu_cau_huy_doi', 'thanh_toan',
  'don_trang_bi', 'nguoi_di', 'don_dat', 'trang_bi', 'lich_khoi_hanh', 'anh_tour',
  'lich_trinh', 'tour', 'nguoi_dung',
];

// ---------- Hàm tiện ích ngày giờ (giờ máy = giờ Việt Nam) ----------
const pad = (n) => String(n).padStart(2, '0');
const toDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toDateTime = (d) => `${toDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
function addDays(d, days) {
  const r = new Date(d);
  r.setDate(r.getDate() + days);
  return r;
}
const addMinutes = (d, m) => new Date(d.getTime() + m * 60000);
// Ngày gần nhất (từ d trở đi) rơi vào thứ weekday (0 = CN, 5 = thứ 6, 6 = thứ 7)
function nextWeekday(d, weekday) {
  return addDays(d, (weekday - d.getDay() + 7) % 7);
}

// Làm tròn tới nghìn đồng
const roundThousand = (n) => Math.round(n / 1000) * 1000;

async function main() {
  // 1. Kiểm tra mật khẩu demo
  const password = env.demoPassword;
  if (!password || password.length < 8) {
    console.error('Thiếu DEMO_PASSWORD (ít nhất 8 ký tự) trong file .env.');
    console.error('→ Mở .env, thêm dòng DEMO_PASSWORD=... (giá trị mẫu xem trong .env.example hoặc README), rồi chạy lại.');
    process.exit(1);
  }

  // 2. Kiểm tra dữ liệu tour trước khi đụng tới CSDL
  for (const t of tours) {
    const expected = levelOf(t.quang_duong_km, t.do_cao_tich_luy_m);
    if (expected !== t.cap_do) {
      throw new Error(`Tour "${t.slug}" ghi cấp độ ${t.cap_do} nhưng theo BR-05 phải là ${expected}`);
    }
    if (t.anh && !fs.existsSync(path.join(__dirname, '..', 'public', t.anh))) {
      throw new Error(`Tour "${t.slug}" ghi ảnh ${t.anh} nhưng không có file này trong public/`);
    }
    if (t.lich_trinh.length !== t.so_ngay) {
      throw new Error(`Tour "${t.slug}" có ${t.lich_trinh.length} ngày lịch trình, khác so_ngay = ${t.so_ngay}`);
    }
  }

  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
    charset: 'utf8mb4',
  });

  try {
    // 3. Xóa dữ liệu cũ (chỉ các bảng của trekaholic). TRUNCATE đưa id về 1.
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const table of TABLES) {
      await conn.query(`TRUNCATE TABLE \`${table}\``); // tên bảng lấy từ danh sách cố định ở trên
    }
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    // Xóa luôn các phiên đăng nhập cũ: id người dùng được đánh lại từ 1 nên phiên cũ có thể trỏ nhầm người.
    // Máy chưa chạy lại db:schema thì chưa có bảng sessions → bỏ qua.
    await conn.query('TRUNCATE TABLE sessions').catch((err) => {
      if (err.code !== 'ER_NO_SUCH_TABLE') throw err;
    });

    await conn.beginTransaction();
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // 4. Trang bị
    const gearIds = {};
    for (const g of gear) {
      const [r] = await conn.execute(
        'INSERT INTO trang_bi (ten, gia_thue, mo_ta) VALUES (?, ?, ?)',
        [g.ten, g.gia_thue, g.mo_ta]
      );
      gearIds[g.ten] = { id: r.insertId, gia_thue: g.gia_thue };
    }

    // 5. Tài khoản demo (mỗi tài khoản một chuỗi bcrypt riêng, cost 10)
    const userIds = {};
    for (const u of users) {
      const hash = await bcrypt.hash(password, 10);
      const [r] = await conn.execute(
        `INSERT INTO nguoi_dung (ho_ten, email, so_dien_thoai, mat_khau, vai_tro, lien_he_khan_cap)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [u.ho_ten, u.email, u.so_dien_thoai, hash, u.vai_tro, u.lien_he_khan_cap]
      );
      userIds[u.key] = r.insertId;
    }

    // 6. Tour + lịch trình + ảnh + đợt khởi hành
    const tourInfo = {}; // slug → { id, so_ngay, gia_tron_goi, gia_tu_tuc, departures: [...] }
    for (let i = 0; i < tours.length; i++) {
      const t = tours[i];
      const image = t.anh || `/images/tours/${t.loai_hinh}.svg`; // chưa có ảnh thật thì dùng hình vẽ theo loại hình
      const [r] = await conn.execute(
        `INSERT INTO tour (slug, ten_tour, tinh, mien, loai_hinh, cap_do, thoi_luong, so_ngay,
           quang_duong_km, do_cao_tich_luy_m, dinh_cao_nhat_m, gia_tron_goi, gia_tu_tuc,
           mo_ta_ngan, mo_ta, diem_noi_bat, bao_gom, khong_bao_gom, chuan_bi, anh_dai_dien, noi_bat)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          t.slug, t.ten_tour, t.tinh, t.mien, t.loai_hinh, t.cap_do, t.thoi_luong, t.so_ngay,
          t.quang_duong_km, t.do_cao_tich_luy_m, t.dinh_cao_nhat_m, t.gia_tron_goi, t.gia_tu_tuc,
          t.mo_ta_ngan, t.mo_ta,
          t.diem_noi_bat.join('\n'),
          (t.bao_gom || defaults.bao_gom[t.loai_hinh]).join('\n'),
          (t.khong_bao_gom || defaults.khong_bao_gom).join('\n'),
          (t.chuan_bi || defaults.chuan_bi[t.loai_hinh]).join('\n'),
          image, t.noi_bat,
        ]
      );
      const tourId = r.insertId;
      tourInfo[t.slug] = { id: tourId, ...t, departures: [] };

      for (let d = 0; d < t.lich_trinh.length; d++) {
        await conn.execute(
          'INSERT INTO lich_trinh (tour_id, ngay_thu, tieu_de, noi_dung) VALUES (?, ?, ?, ?)',
          [tourId, d + 1, t.lich_trinh[d].tieu_de, t.lich_trinh[d].noi_dung]
        );
      }
      await conn.execute('INSERT INTO anh_tour (tour_id, duong_dan, thu_tu) VALUES (?, ?, 0)', [tourId, image]);

      // 3–4 đợt, cách nhau 3 tuần, trong khoảng 3 tháng tới.
      // Tour 2 ngày đi thứ 7, tour 3 ngày đi thứ 6.
      const count = 3 + (i % 2);
      const firstDay = nextWeekday(addDays(today, 7 + (i % 7)), t.so_ngay === 3 ? 5 : 6);
      for (let j = 0; j < count; j++) {
        const ngayDi = addDays(firstDay, j * 21);
        const ngayVe = addDays(ngayDi, t.so_ngay - 1);
        let soCho = 12 + ((i * 3 + j * 5) % 9); // 12–20 chỗ
        if (t.slug === 'ba-den-cot-dien' && j === 0) soCho = 12; // đợt sẽ còn 1 chỗ (xem đơn mẫu)
        // Đợt thứ 2 là cuối tuần cao điểm: giá +10% (giá theo đợt)
        const heSo = j === 1 ? 1.1 : 1;
        let trangThai = 'mo_ban';
        if (t.slug === 'bach-moc-luong-tu' && j === count - 1) trangThai = 'hoan';
        if (t.slug === 'nhiu-co-san' && j === count - 1) trangThai = 'dong';
        const dep = {
          ngay_di: toDate(ngayDi), ngay_ve: toDate(ngayVe), so_cho: soCho,
          gia_tron_goi: roundThousand(t.gia_tron_goi * heSo),
          gia_tu_tuc: roundThousand(t.gia_tu_tuc * heSo),
          trang_thai: trangThai,
        };
        dep.id = await insertDeparture(conn, tourId, dep);
        tourInfo[t.slug].departures.push(dep);
      }
    }

    // Một đợt ĐÃ QUA của Lảo Thẩn (trạng thái 'dong') cho đơn hoàn thành của khach1
    const laoThan = tourInfo['lao-than-y-ty'];
    const pastDep = {
      ngay_di: toDate(addDays(today, -30)), ngay_ve: toDate(addDays(today, -29)), so_cho: 15,
      gia_tron_goi: laoThan.gia_tron_goi, gia_tu_tuc: laoThan.gia_tu_tuc, trang_thai: 'dong',
    };
    pastDep.id = await insertDeparture(conn, laoThan.id, pastDep);

    // 7. Đơn mẫu
    const usedCodes = new Set();
    const ctx = { conn, usedCodes, gearIds, userIds };

    // khach1 – đơn hoàn thành (đợt đã qua), chưa có ưu đãi vì là đơn đầu tiên
    await createOrder(ctx, {
      user: 'khach1', dep: pastDep, hang_ve: 'tron_goi', so_nguoi: 2, gear: [], loyalty: false,
      createdAt: addDays(today, -50), statuses: ['da_xac_nhan', 'hoan_thanh'],
      travelers: [['Nguyễn Văn An', 1998], ['Lê Thị Hoa', 1999]],
    });
    // khach1 – đơn đã xác nhận, có thuê trang bị; đã có đơn hoàn thành nên được giảm BR-04
    await createOrder(ctx, {
      user: 'khach1', dep: tourInfo['ta-nang-phan-dung'].departures[0], hang_ve: 'tu_tuc', so_nguoi: 1,
      gear: [['Gậy trekking', 1], ['Túi ngủ', 1]], loyalty: true,
      createdAt: addDays(now, -3), statuses: ['da_xac_nhan'],
      travelers: [['Nguyễn Văn An', 1998]],
    });
    // khach2 – đơn 11 người ở đợt 12 chỗ → đợt còn đúng 1 chỗ (thử giữ chỗ F40)
    const groupTravelers = [['Trần Thị Cúc', 1996]];
    for (let k = 2; k <= 11; k++) groupTravelers.push([`Thành viên đoàn ${k}`, 1990 + k]);
    await createOrder(ctx, {
      user: 'khach2', dep: tourInfo['ba-den-cot-dien'].departures[0], hang_ve: 'tron_goi', so_nguoi: 11,
      gear: [['Đèn đội đầu', 3]], loyalty: false,
      createdAt: addDays(now, -5), statuses: ['da_xac_nhan'], travelers: groupTravelers,
    });
    // khach2 – đơn đã xác nhận 2 người, tour có nhiều đợt sắp tới → thử yêu cầu hủy/dời (F14, F32)
    await createOrder(ctx, {
      user: 'khach2', dep: tourInfo['bidoup-nui-ba'].departures[0], hang_ve: 'tron_goi', so_nguoi: 2,
      gear: [['Gậy trekking', 2]], loyalty: false,
      createdAt: addDays(now, -2), statuses: ['da_xac_nhan'],
      travelers: [['Trần Thị Cúc', 1996], ['Phạm Gia Huy', 1994]],
    });
    // khach2 – đơn đã hết hạn giữ chỗ (không thanh toán trong 15 phút)
    await createOrder(ctx, {
      user: 'khach2', dep: tourInfo['camping-bien-ho-coc'].departures[0], hang_ve: 'tu_tuc', so_nguoi: 2,
      gear: [], loyalty: false,
      createdAt: addDays(now, -1), statuses: ['het_han'],
      travelers: [['Trần Thị Cúc', 1996], ['Võ Minh Tâm', 1995]],
    });

    // 8. Yêu cầu tư vấn
    for (const c of consultations) {
      await conn.execute(
        `INSERT INTO tu_van (ho_ten, so_dien_thoai, email, tour_id, so_nguoi_du_kien, noi_dung, trang_thai, nguoi_xu_ly_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          c.ho_ten, c.so_dien_thoai, c.email, c.tour_slug ? tourInfo[c.tour_slug].id : null,
          c.so_nguoi_du_kien, c.noi_dung, c.trang_thai,
          c.trang_thai === 'da_xu_ly' ? userIds.dieuhanh : null,
        ]
      );
    }

    // 9. Bài viết + banner (F34, F35) – nội dung nhóm tự viết, đang hiện / đang bật
    for (let i = 0; i < posts.length; i++) {
      const p = posts[i];
      await conn.execute(
        `INSERT INTO bai_viet (slug, tieu_de, chuyen_muc, tom_tat, noi_dung, anh_dai_dien, trang_thai, nguoi_tao_id, ngay_tao)
         VALUES (?, ?, ?, ?, ?, ?, 'hien', ?, ?)`,
        [p.slug, p.tieu_de, p.chuyen_muc, p.tom_tat, p.noi_dung, p.anh_dai_dien, userIds.marketing,
          toDateTime(addDays(now, i - 10))]
      );
    }
    for (const b of banners) {
      await conn.execute(
        `INSERT INTO banner (tieu_de, phu_de, mo_ta, anh, lien_ket, chu_nut, thu_tu, trang_thai)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'bat')`,
        [b.tieu_de, b.phu_de, b.mo_ta, b.anh, b.lien_ket, b.chu_nut, b.thu_tu]
      );
    }

    await conn.commit();

    // 10. In số dòng mỗi bảng
    console.log('Đã chèn dữ liệu mẫu vào database "trekaholic":');
    for (const table of [...TABLES].reverse()) {
      const [rows] = await conn.query(`SELECT COUNT(*) AS n FROM \`${table}\``);
      console.log(`  ${table.padEnd(18)} ${rows[0].n}`);
    }
    console.log('Tài khoản demo: admin@, dieuhanh@, marketing@, khach1@, khach2@trekaholic.local (mật khẩu = DEMO_PASSWORD).');
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    await conn.end();
  }
}

async function insertDeparture(conn, tourId, dep) {
  const [r] = await conn.execute(
    `INSERT INTO lich_khoi_hanh (tour_id, ngay_di, ngay_ve, so_cho, gia_tron_goi, gia_tu_tuc, trang_thai)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [tourId, dep.ngay_di, dep.ngay_ve, dep.so_cho, dep.gia_tron_goi, dep.gia_tu_tuc, dep.trang_thai]
  );
  return r.insertId;
}

// Tạo 1 đơn mẫu kèm người đi, đồ thuê, thanh toán và nhật ký trạng thái.
// statuses: các trạng thái đơn lần lượt đi qua sau 'cho_thanh_toan' (theo bảng BR-02).
async function createOrder(ctx, o) {
  const { conn, usedCodes, gearIds, userIds } = ctx;

  // Mã đơn không trùng (BR-07)
  let maDon;
  do { maDon = generateBookingCode(); } while (usedCodes.has(maDon));
  usedCodes.add(maDon);

  // Tính tiền theo BR-03 (giá lấy theo đợt) và BR-04
  const donGiaVe = o.hang_ve === 'tron_goi' ? o.dep.gia_tron_goi : o.dep.gia_tu_tuc;
  const tienVe = donGiaVe * o.so_nguoi;
  const items = o.gear.map(([ten, soLuong]) => ({ ...gearIds[ten], so_luong: soLuong }));
  const tienThue = items.reduce((sum, g) => sum + g.gia_thue * g.so_luong, 0);
  const giamGia = o.loyalty ? Math.floor((tienVe * env.loyaltyDiscountPercent) / 100 / 1000) * 1000 : 0;
  const tongTien = tienVe + tienThue - giamGia;

  const finalStatus = o.statuses[o.statuses.length - 1];
  const createdAt = toDateTime(o.createdAt);
  const [r] = await conn.execute(
    `INSERT INTO don_dat (ma_don, nguoi_dung_id, lich_khoi_hanh_id, hang_ve, so_nguoi, don_gia_ve,
       tien_ve, tien_thue, giam_gia, tong_tien, trang_thai, het_han_luc, dong_y_mien_tru_luc, ngay_tao)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      maDon, userIds[o.user], o.dep.id, o.hang_ve, o.so_nguoi, donGiaVe,
      tienVe, tienThue, giamGia, tongTien, finalStatus,
      toDateTime(addMinutes(o.createdAt, env.holdMinutes)), createdAt, createdAt,
    ]
  );
  const orderId = r.insertId;

  for (const [hoTen, namSinh] of o.travelers) {
    await conn.execute('INSERT INTO nguoi_di (don_dat_id, ho_ten, nam_sinh) VALUES (?, ?, ?)', [orderId, hoTen, namSinh]);
  }
  for (const g of items) {
    await conn.execute(
      'INSERT INTO don_trang_bi (don_dat_id, trang_bi_id, so_luong, don_gia) VALUES (?, ?, ?, ?)',
      [orderId, g.id, g.so_luong, g.gia_thue]
    );
  }

  // Đã thanh toán thành công → có 1 dòng thanh_toan (dữ liệu VNPay giả)
  if (o.statuses.includes('da_xac_nhan')) {
    const maGiaoDich = String(14000000 + orderId);
    await conn.execute(
      `INSERT INTO thanh_toan (don_dat_id, ma_giao_dich, so_tien, ket_qua, ma_phan_hoi, ngan_hang, du_lieu, ngay_tao)
       VALUES (?, ?, ?, 'thanh_cong', '00', 'NCB', ?, ?)`,
      [
        orderId, maGiaoDich, tongTien,
        JSON.stringify({ vnp_TxnRef: maDon, vnp_Amount: tongTien * 100, vnp_ResponseCode: '00', vnp_TransactionNo: maGiaoDich, ghi_chu: 'Dữ liệu mẫu' }),
        toDateTime(addMinutes(o.createdAt, 5)),
      ]
    );
  }

  // Nhật ký: tạo đơn → các bước chuyển trạng thái
  await conn.execute(
    'INSERT INTO nhat_ky_don (don_dat_id, tu_trang_thai, sang_trang_thai, ghi_chu, ngay_tao) VALUES (?, NULL, ?, ?, ?)',
    [orderId, 'cho_thanh_toan', 'Tạo đơn, giữ chỗ', createdAt]
  );
  let from = 'cho_thanh_toan';
  for (const to of o.statuses) {
    const byStaff = to === 'hoan_thanh';
    const when = to === 'hoan_thanh' ? toDateTime(addDays(new Date(o.dep.ngay_ve), 1))
      : to === 'het_han' ? toDateTime(addMinutes(o.createdAt, env.holdMinutes))
      : toDateTime(addMinutes(o.createdAt, 5));
    const note = { da_xac_nhan: 'Thanh toán VNPay thành công', hoan_thanh: 'Tour đã kết thúc', het_han: 'Quá thời gian giữ chỗ' }[to];
    await conn.execute(
      'INSERT INTO nhat_ky_don (don_dat_id, tu_trang_thai, sang_trang_thai, nguoi_thuc_hien_id, ghi_chu, ngay_tao) VALUES (?, ?, ?, ?, ?, ?)',
      [orderId, from, to, byStaff ? userIds.dieuhanh : null, note, when]
    );
    from = to;
  }
}

main().catch((err) => {
  console.error('Seed thất bại:', err.code || '', err.message);
  if (err.code === 'ER_BAD_DB_ERROR' || err.code === 'ER_NO_SUCH_TABLE') {
    console.error('→ Chưa có database/bảng. Chạy "npm run db:schema" trước (hoặc "npm run db:reset").');
  } else if (err.code === 'ECONNREFUSED') {
    console.error('→ MySQL chưa chạy. Mở XAMPP Control Panel và bấm Start ở dòng MySQL.');
  }
  process.exit(1);
});
