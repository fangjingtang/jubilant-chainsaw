const express = require('express');
const router = express.Router();
const pool = require('../config/database');

const getCurrentUserId = (req) => {
  return Number.isInteger(req.user?.id) && req.user.id > 0 ? req.user.id : null;
};

// 中间件：检查是否为管理员
const isAdmin = async (req, res, next) => {
  try {
    if (req.user?.role === 'admin' || req.user?.role === 'super_admin') return next();
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        code: 401,
        message: '未提供token'
      });
    }

    // 从token中提取用户ID（简单实现，实际项目中应该使用JWT）
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        code: 401,
        message: '无效的token'
      });
    }

    // 检查用户是否为管理员
    const [users] = await pool.execute(
      'SELECT is_admin FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0 || !users[0].is_admin) {
      return res.status(403).json({
        code: 403,
        message: '无权限访问'
      });
    }

    next();
  } catch (error) {
    console.error('管理员权限检查错误:', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
};

// 获取用户列表（管理员功能）
router.get('/users', isAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '' } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT id, username, phone, campus, is_admin, role, created_at FROM users';
    let countQuery = 'SELECT COUNT(*) as count FROM users';
    const params = [];

    if (search) {
      query += ' WHERE username LIKE ? OR phone LIKE ?';
      countQuery += ' WHERE username LIKE ? OR phone LIKE ?';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [users] = await pool.execute(query, params);
    const [countResult] = await pool.execute(countQuery, search ? [`%${search}%`, `%${search}%`] : []);

    const formattedUsers = users.map(user => ({
      id: user.id,
      username: user.username,
      phone: user.phone,
      campus: user.campus,
      isAdmin: Boolean(user.is_admin),
      role: user.role || (user.is_admin ? 'admin' : 'user'),
      createdAt: user.created_at
    }));

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        list: formattedUsers,
        total: countResult[0].count,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('获取用户列表错误:', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
});

// 获取商品列表（管理员功能）
router.get('/goods', isAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', status = '' } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM products';
    let countQuery = 'SELECT COUNT(*) as count FROM products';
    const params = [];

    if (search || status) {
      query += ' WHERE';
      countQuery += ' WHERE';
      const conditions = [];

      if (search) {
        conditions.push(' (product_name LIKE ? OR description LIKE ?)');
        params.push(`%${search}%`, `%${search}%`);
      }

      if (status) {
        conditions.push(' is_active = ?');
        params.push(status === 'on_sale' ? 1 : 0);
      }

      query += conditions.join(' AND');
      countQuery += conditions.join(' AND');
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [goods] = await pool.execute(query, params);
    const [countResult] = await pool.execute(countQuery, params.slice(0, -2));

    // 处理 address 字段，单条异常不影响整个列表
    const formattedGoods = goods.map(item => {
      let address = item.address;
      if (typeof address === 'string') {
        try {
          address = JSON.parse(address);
        } catch (error) {
          // 保留原始地址文本
        }
      }
      return {
        ...item,
        id: item.id,
        title: item.product_name,
        createdAt: item.created_at || item.create_time,
        address
      };
    });

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        list: formattedGoods,
        total: countResult[0].count,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('获取商品列表错误:', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
});

// 获取统计数据（管理员功能）
router.get('/stats', isAdmin, async (req, res) => {
  try {
    const [userStats] = await pool.execute(`
      SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN DATE(created_at) = CURDATE() THEN 1 END) as today,
        COUNT(CASE WHEN DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN 1 END) as thisWeek
      FROM users
    `);

    const [goodsStats] = await pool.execute(`
      SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN is_active = 1 THEN 1 END) as onSale,
        COUNT(CASE WHEN is_active = 0 THEN 1 END) as sold
      FROM products
    `);

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        userStats: userStats[0],
        goodsStats: goodsStats[0]
      }
    });
  } catch (error) {
    console.error('获取统计数据错误:', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
});

// 删除用户（管理员功能）
router.delete('/users/:id', isAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // 不能删除自己
    const currentUserId = req.user?.id;

    if (parseInt(id) === parseInt(currentUserId)) {
      return res.status(400).json({
        code: 400,
        message: '不能删除自己'
      });
    }

    const [targets] = await pool.execute('SELECT id, is_admin FROM users WHERE id = ?', [id]);
    if (targets.length === 0) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }
    if (targets[0].is_admin) {
      return res.status(403).json({ code: 403, message: '不能删除管理员' });
    }

    await pool.execute('DELETE FROM users WHERE id = ?', [id]);

    res.json({
      code: 200,
      message: '删除成功'
    });
  } catch (error) {
    console.error('删除用户错误:', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
});

// 获取单个商品详情（管理员功能）
router.get('/goods/:id', isAdmin, async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ code: 400, message: '商品ID无效' });
    }

    const [goods] = await pool.execute('SELECT * FROM products WHERE id = ? LIMIT 1', [id]);
    if (goods.length === 0) {
      return res.status(404).json({ code: 404, message: '商品不存在' });
    }

    const item = goods[0];
    let images = [];
    if (Array.isArray(item.image_url)) {
      images = item.image_url;
    } else if (typeof item.image_url === 'string') {
      images = item.image_url.split(',');
    }
    images = images.filter(image => typeof image === 'string' && image.trim()).map(image => image.trim());

    let address = item.address || null;
    if (typeof address === 'string' && address.trim()) {
      try {
        address = JSON.parse(address);
      } catch (error) {
        // 历史文本地址保留原样展示
      }
    }

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        id: item.id,
        title: item.product_name || '未命名商品',
        category: item.category || '其他',
        price: Number(item.price || 0),
        description: item.description || '',
        images,
        address,
        sellerId: item.seller_id,
        sellerName: item.seller_name || '未知卖家',
        createdAt: item.created_at || item.create_time || '',
        updatedAt: item.update_time || '',
        isActive: Number(item.is_active) === 1,
        stock: Number(item.stock || 0),
        favoriteCount: Number(item.favorite_count || 0),
        deliveryMethod: Number(item.delivery_method || 0)
      }
    });
  } catch (error) {
    console.error('获取商品详情错误:', error);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 获取官方消息列表（管理员功能）
router.get('/notifications', isAdmin, async (req, res) => {
  try {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
    const status = req.query.status || '';
    const offset = (page - 1) * limit;
    const params = [];
    let where = '';

    if (status) {
      if (!['published', 'withdrawn'].includes(status)) {
        return res.status(400).json({ code: 400, message: '消息状态无效' });
      }
      where = ' WHERE n.status = ?';
      params.push(status);
    }

    const [rows] = await pool.execute(
      `SELECT n.id, n.title, n.content, n.author, n.publish_time, n.is_important, n.status, n.created_by
       FROM notifications n${where} ORDER BY n.publish_time DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [totalRows] = await pool.execute(
      `SELECT COUNT(*) AS total FROM notifications n${where}`,
      params
    );

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        list: rows.map(item => ({
          id: item.id,
          title: item.title,
          content: item.content,
          author: item.author,
          time: item.publish_time,
          isImportant: Boolean(item.is_important),
          status: item.status || 'published',
          createdBy: item.created_by
        })),
        total: totalRows[0].total,
        page,
        limit
      }
    });
  } catch (error) {
    console.error('获取官方消息错误:', error);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 发布官方消息（管理员功能）
router.post('/notifications', isAdmin, async (req, res) => {
  try {
    const title = String(req.body.title || '').trim();
    const content = String(req.body.content || '').trim();
    const isImportant = Boolean(req.body.isImportant);
    const userId = getCurrentUserId(req);

    if (!title || title.length > 100) {
      return res.status(400).json({ code: 400, message: '标题需为1-100个字符' });
    }
    if (!content || content.length > 5000) {
      return res.status(400).json({ code: 400, message: '正文需为1-5000个字符' });
    }
    if (!userId) {
      return res.status(401).json({ code: 401, message: '无效的token' });
    }

    const [users] = await pool.execute('SELECT username FROM users WHERE id = ? LIMIT 1', [userId]);
    if (!users[0]) {
      return res.status(401).json({ code: 401, message: '用户不存在' });
    }
    const author = users[0].username || '平台管理员';
    const [result] = await pool.execute(
      `INSERT INTO notifications (title, content, author, publish_time, is_important, status, created_by)
       VALUES (?, ?, ?, NOW(), ?, 'published', ?)`,
      [title, content, author, isImportant ? 1 : 0, userId]
    );

    res.json({ code: 200, message: '发布成功', data: { id: result.insertId } });
  } catch (error) {
    console.error('发布官方消息错误:', error);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 撤回官方消息（管理员功能）
router.put('/notifications/:id/withdraw', isAdmin, async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ code: 400, message: '消息ID无效' });
    }
    const [result] = await pool.execute(
      "UPDATE notifications SET status = 'withdrawn' WHERE id = ? AND status = 'published'",
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ code: 404, message: '消息不存在或已撤回' });
    }
    res.json({ code: 200, message: '已撤回' });
  } catch (error) {
    console.error('撤回官方消息错误:', error);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 删除商品（管理员功能）
router.delete('/goods/:id', isAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [targets] = await pool.execute('SELECT id FROM products WHERE id = ?', [id]);
    if (targets.length === 0) {
      return res.status(404).json({ code: 404, message: '商品不存在' });
    }

    await pool.execute('DELETE FROM products WHERE id = ?', [id]);

    res.json({
      code: 200,
      message: '删除成功'
    });
  } catch (error) {
    console.error('删除商品错误:', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
});

module.exports = router;
