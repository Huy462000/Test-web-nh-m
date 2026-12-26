// API thống kê (F25) – /api/admin/reports/... và số liệu trang Tổng quan
const reportService = require('../../services/admin/report.service');
const { sendOk } = require('../../utils/response');
const wrap = require('./wrap');

// GET /api/admin/reports/summary?nam=2026  (chỉ quan_tri)
const summary = wrap(async (req, res) => sendOk(res, await reportService.getSummary(req.query)));

// GET /api/admin/dashboard  (cả 2 vai trò)
const dashboard = wrap(async (req, res) => sendOk(res, await reportService.getDashboardCounts()));

module.exports = { summary, dashboard };
