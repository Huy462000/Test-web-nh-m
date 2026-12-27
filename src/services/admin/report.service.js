// Nghiệp vụ trang Thống kê (F25) – CHỈ Quản trị.
// Doanh thu = tổng tong_tien của đơn 'da_xac_nhan' + 'hoan_thanh', gom theo tháng của ngày đặt.
// Tỉ lệ lấp đầy = chỗ đã đặt (đã bán + đang giữ chỗ, BR-01) / tổng số chỗ của các đợt sắp tới.
// Không đọc req/res; SQL nằm trong src/models/.
const reportModel = require('../../models/report.model');
const consultationModel = require('../../models/consultation.model');
const changeRequestModel = require('../../models/changeRequest.model');
const { todayVN } = require('../tour.service');
const { appError, toIntInRange, has } = require('./helpers');

const ORDER_STATUSES = [
  'cho_thanh_toan', 'da_xac_nhan', 'het_han', 'da_huy',
  'yeu_cau_huy_doi', 'can_hoan_tien', 'da_hoan_tien', 'hoan_thanh',
];

/** Năm cần xem (mặc định năm hiện tại). */
function parseYear(value, currentYear = Number(todayVN().slice(0, 4))) {
  if (!has(value)) return currentYear;
  const year = toIntInRange(value, 2020, currentYear + 1);
  if (!year) throw appError(400, 'Năm không hợp lệ');
  return year;
}

/** Đủ 12 tháng (tháng không có đơn = 0) + tổng cả năm. */
function buildMonthly(rows) {
  const byMonth = new Map(rows.map((r) => [r.thang, r]));
  const months = [];
  for (let m = 1; m <= 12; m += 1) {
    const r = byMonth.get(m) || {};
    months.push({ thang: m, so_don: r.so_don || 0, so_khach: r.so_khach || 0, doanh_thu: r.doanh_thu || 0 });
  }
  const sum = (k) => months.reduce((s, x) => s + x[k], 0);
  return { months, tong: { so_don: sum('so_don'), so_khach: sum('so_khach'), doanh_thu: sum('doanh_thu') } };
}

/** Đủ 8 trạng thái đơn (BR-02), trạng thái không có đơn = 0. */
function buildStatusCounts(rows) {
  const byStatus = new Map(rows.map((r) => [r.trang_thai, r.so_don]));
  return ORDER_STATUSES.map((s) => ({ trang_thai: s, so_don: byStatus.get(s) || 0 }));
}

/** Phần trăm làm tròn 1 chữ số (0 chỗ → 0). */
function percent(part, total) {
  return total > 0 ? Math.round((part / total) * 1000) / 10 : 0;
}

async function getSummary(query = {}) {
  const year = parseYear(query.nam);
  const [revenueRows, statusRows, top, upcoming, totals, soTuVanMoi, firstYear] = await Promise.all([
    reportModel.revenueByMonth(year),
    reportModel.countOrdersByStatus(year),
    reportModel.topTours(year, 5),
    reportModel.upcomingDepartures(10),
    reportModel.upcomingTotals(),
    consultationModel.countNew(),
    reportModel.firstOrderYear(),
  ]);
  const currentYear = Number(todayVN().slice(0, 4));
  const monthly = buildMonthly(revenueRows);
  return {
    nam: year,
    cac_nam: Array.from({ length: currentYear - Math.min(firstYear || currentYear, currentYear) + 1 },
      (_, i) => currentYear - i),
    doanh_thu_theo_thang: monthly.months,
    tong_nam: monthly.tong,
    don_theo_trang_thai: buildStatusCounts(statusRows),
    top_tour: top,
    lap_day: {
      so_dot: totals.so_dot,
      tong_cho: totals.tong_cho,
      tong_da_dat: totals.tong_da_dat,
      ti_le: percent(totals.tong_da_dat, totals.tong_cho),
      dot_gan_nhat: upcoming.map((d) => ({ ...d, ti_le: percent(d.so_da_dat, d.so_cho) })),
    },
    so_tu_van_moi: soTuVanMoi,
  };
}

/** Số liệu nhỏ cho trang Tổng quan (cả 2 vai trò): số tư vấn mới. */
async function getDashboardCounts() {
  const [tuVan, yeuCau] = await Promise.all([consultationModel.countNew(), changeRequestModel.countPending()]);
  return { so_tu_van_moi: tuVan, so_yeu_cau_cho_xu_ly: yeuCau };
}

module.exports = { parseYear, buildMonthly, buildStatusCounts, percent, getSummary, getDashboardCounts };
