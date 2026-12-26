// Test hàm thuần của services/admin/report.service.js (không cần MySQL).
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseYear, buildMonthly, buildStatusCounts, percent } = require('../src/services/admin/report.service');

test('Năm: mặc định năm hiện tại; ngoài 2020..năm sau → 400', () => {
  assert.equal(parseYear(undefined, 2026), 2026);
  assert.equal(parseYear('2025', 2026), 2025);
  assert.throws(() => parseYear('2019', 2026), { status: 400 });
  assert.throws(() => parseYear('2028', 2026), { status: 400 });
  assert.throws(() => parseYear('abc', 2026), { status: 400 });
});

test('Doanh thu theo tháng: đủ 12 tháng, tháng trống = 0, tổng đúng', () => {
  const { months, tong } = buildMonthly([
    { thang: 3, so_don: 2, so_khach: 5, doanh_thu: 6000000 },
    { thang: 12, so_don: 1, so_khach: 2, doanh_thu: 3290000 },
  ]);
  assert.equal(months.length, 12);
  assert.equal(months[0].doanh_thu, 0);
  assert.equal(months[2].doanh_thu, 6000000);
  assert.deepEqual(tong, { so_don: 3, so_khach: 7, doanh_thu: 9290000 });
});

test('Số đơn theo trạng thái: đủ 8 trạng thái BR-02', () => {
  const rows = buildStatusCounts([{ trang_thai: 'hoan_thanh', so_don: 4 }]);
  assert.equal(rows.length, 8);
  assert.equal(rows.find((r) => r.trang_thai === 'hoan_thanh').so_don, 4);
  assert.equal(rows.find((r) => r.trang_thai === 'da_huy').so_don, 0);
});

test('Phần trăm làm tròn 1 chữ số, chia cho 0 = 0', () => {
  assert.equal(percent(1, 3), 33.3);
  assert.equal(percent(16, 16), 100);
  assert.equal(percent(5, 0), 0);
});
