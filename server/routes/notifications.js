const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { requireAuth } = require('../middleware/auth');
const { pagination } = require('../validators/common');

// 获取通知列表
router.get('/list', async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, title, author, publish_time as time, content FROM notifications ORDER BY publish_time DESC'
    );

    // 格式化时间
    const notifications = rows.map(item => ({
      id: item.id,
      title: item.title,
      author: item.author,
      time: formatDate(item.time),
      content: item.content
    }));

    res.json({
      code: 200,
      message: '获取成功',
      data: notifications
    });

  } catch (error) { next(error); }
});

// 获取通知详情
router.get('/detail/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.execute(
      'SELECT id, title, author, publish_time as time, content FROM notifications WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '通知不存在'
      });
    }

    const notification = rows[0];

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        id: notification.id,
        title: notification.title,
        author: notification.author,
        time: formatDate(notification.time),
        content: notification.content
      }
    });

  } catch (error) { next(error); }
});

router.get('/subscription', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT enabled FROM notification_subscriptions WHERE user_id = ? LIMIT 1', [req.user.id]);
    res.json({ code: 200, message: '获取成功', data: { enabled: Boolean(rows[0]?.enabled) } });
  } catch (error) { next(error); }
});

router.put('/subscription', requireAuth, async (req, res, next) => {
  try {
    if (typeof req.body?.enabled !== 'boolean') return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '订阅状态无效' });
    const enabled = req.body.enabled ? 1 : 0;
    await pool.execute(`INSERT INTO notification_subscriptions (user_id, enabled, subscribed_at) VALUES (?, ?, IF(?, NOW(), NULL)) ON DUPLICATE KEY UPDATE enabled = VALUES(enabled), subscribed_at = IF(VALUES(enabled), COALESCE(subscribed_at, NOW()), NULL)`, [req.user.id, enabled, enabled]);
    res.json({ code: 200, message: enabled ? '订阅成功' : '已取消订阅', data: { enabled: Boolean(enabled) } });
  } catch (error) { next(error); }
});

router.get('/inbox', requireAuth, async (req, res, next) => {
  try {
    const { page, pageSize, offset } = pagination(req.query);
    const [subscriptions] = await pool.execute('SELECT enabled, subscribed_at FROM notification_subscriptions WHERE user_id = ? LIMIT 1', [req.user.id]);
    const subscription = subscriptions[0];
    if (!subscription?.enabled || !subscription.subscribed_at) return res.json({ code: 200, message: '获取成功', data: { list: [], total: 0, page, pageSize, subscribed: false } });
    const [rows] = await pool.execute(`SELECT n.id, n.title, n.author, n.publish_time AS time, n.is_important AS isImportant, LEFT(n.content, 80) AS summary, IF(r.notification_id IS NULL, 0, 1) AS isRead FROM notifications n LEFT JOIN notification_reads r ON r.notification_id = n.id AND r.user_id = ? WHERE n.status = 'published' AND n.publish_time >= ? ORDER BY n.publish_time DESC LIMIT ? OFFSET ?`, [req.user.id, subscription.subscribed_at, pageSize, offset]);
    const [total] = await pool.execute("SELECT COUNT(*) AS total FROM notifications WHERE status = 'published' AND publish_time >= ?", [subscription.subscribed_at]);
    res.json({ code: 200, message: '获取成功', data: { list: rows.map(row => ({ ...row, isImportant: Boolean(row.isImportant), isRead: Boolean(row.isRead) })), total: total[0].total, page, pageSize, subscribed: true } });
  } catch (error) { next(error); }
});

router.get('/unread-count', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT COUNT(*) AS count FROM notifications n LEFT JOIN notification_reads r ON r.notification_id = n.id AND r.user_id = ? WHERE n.status = \'published\' AND r.notification_id IS NULL', [req.user.id]);
    res.json({ code: 200, message: '获取成功', data: { count: rows[0].count } });
  } catch (error) { next(error); }
});

// 格式化日期
function formatDate(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

module.exports = router;
