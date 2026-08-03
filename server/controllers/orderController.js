const pool = require('../config/database');
const { positiveInt } = require('../validators/common');
const { canTransition, normalizeStatus, ORDER_STATUS_LABELS } = require('../services/orderService');

async function updateStatus(req, res, next) {
  try {
    const orderId = positiveInt(req.params.id);
    const nextStatus = normalizeStatus(req.body?.status);
    if (!orderId || !Object.prototype.hasOwnProperty.call(ORDER_STATUS_LABELS, nextStatus)) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '订单状态无效' });
    const [rows] = await pool.execute('SELECT id, buyer_id, seller_id, status FROM orders WHERE id = ? LIMIT 1', [orderId]);
    const order = rows[0];
    if (!order) return res.status(404).json({ code: 404, error: 'ORDER_NOT_FOUND', message: '订单不存在' });
    if (req.user.role === 'user' && ![order.buyer_id, order.seller_id].includes(req.user.id)) return res.status(403).json({ code: 403, error: 'FORBIDDEN', message: '无权操作此订单' });
    if (!canTransition(order.status, nextStatus)) return res.status(409).json({ code: 409, error: 'ORDER_TRANSITION_INVALID', message: `订单不能从${ORDER_STATUS_LABELS[order.status] || order.status}变更为${ORDER_STATUS_LABELS[nextStatus]}` });
    await pool.execute('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [nextStatus, orderId]);
    return res.json({ code: 200, message: '订单状态已更新', data: { id: orderId, status: nextStatus, statusLabel: ORDER_STATUS_LABELS[nextStatus] } });
  } catch (error) { return next(error); }
}

module.exports = { updateStatus };
