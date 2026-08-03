const pool = require('../config/database');
const { env } = require('../config/env');
const { hashPassword, comparePassword, issueToken, roleForUser } = require('../services/authService');
const { pagination, positiveInt } = require('../validators/common');
const { ORDER_STATUS_LABELS, normalizeStatus } = require('../services/orderService');

const SECURITY_QUESTIONS = new Set([
  '你的第一所学校名称是什么？',
  '你最喜欢的校园地点是什么？',
  '你最喜欢的课程是什么？',
  '你的家乡城市是什么？'
]);
const recoveryAttempts = new Map();

function recoveryKey(req, account) {
  return `${req.ip || 'unknown'}:${String(account).trim().toLowerCase()}`;
}

function canAttemptRecovery(key) {
  const now = Date.now();
  const recent = (recoveryAttempts.get(key) || []).filter(time => now - time < 15 * 60 * 1000);
  if (recent.length >= 5) {
    recoveryAttempts.set(key, recent);
    return false;
  }
  recent.push(now);
  recoveryAttempts.set(key, recent);
  return true;
}

function clearRecoveryAttempts(key) {
  recoveryAttempts.delete(key);
}

function validateRecoveryQuestion(question) {
  return typeof question === 'string' && SECURITY_QUESTIONS.has(question);
}

const CATEGORY_MAP = Object.freeze({ electronics: '数码电子', books: '图书教材', clothes: '服装鞋帽', sports: '运动户外', daily: '生活用品', others: '其他' });
const CATEGORY_CODES = new Set(Object.keys(CATEGORY_MAP));

function imageList(value) {
  if (!value) return [];
  return String(value).split(',').map(item => item.trim()).filter(Boolean).map(item => item.startsWith('http') || item.startsWith('/') || item.startsWith('cloud://') ? item : `http://${env.host}:${env.port}/uploads/${item}`);
}

function parseAddress(value) {
  if (!value) return null;
  if (typeof value === 'object') return value;
  try { return JSON.parse(value); } catch (_) { return { address: value }; }
}

function productView(item) {
  const { image_url, ...rest } = item;
  return { ...rest, title: item.product_name, product_name: item.product_name, images: imageList(image_url), address: parseAddress(item.address), sellerName: item.seller_name, categoryName: item.category, originalPrice: item.original_price };
}

function orderView(item) {
  const { image_url, ...rest } = item;
  const status = normalizeStatus(item.status);
  return { ...rest, title: item.product_name, images: imageList(image_url), status, statusLabel: ORDER_STATUS_LABELS[status] || status, sellerName: item.seller_name };
}

function validateProduct(body) {
  const title = String(body.title || '').trim();
  const price = Number(body.price);
  const images = body.images || body.imageUrls || [];
  if (title.length < 2 || title.length > 100 || !CATEGORY_CODES.has(body.category) || !Number.isFinite(price) || price <= 0 || price > 1000000 || !Array.isArray(images) || images.length > 9) return null;
  return { title, price, images: images.map(String), category: body.category, description: String(body.description || '').slice(0, 5000), address: body.location || body.address || body.tradeAddress || null };
}

function currentUser(req) { return req.user; }

async function login(req, res, next) {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '账号和密码不能为空' });
    const [rows] = await pool.execute('SELECT id, username, phone, campus, avatar, password, is_admin, role, status FROM users WHERE username = ? OR phone = ? LIMIT 1', [String(username).trim(), String(username).trim()]);
    const user = rows[0];
    if (!user || !(await comparePassword(password, user.password))) return res.status(401).json({ code: 401, error: 'AUTH_INVALID', message: '账号或密码错误' });
    if (user.status && user.status !== 'active') return res.status(403).json({ code: 403, error: 'AUTH_USER_DISABLED', message: '账号已停用' });
    return res.json({ code: 200, message: '登录成功', data: { token: issueToken(user.id), userInfo: { id: user.id, username: user.username, phone: user.phone, campus: user.campus, avatar: user.avatar, role: roleForUser(user, env), isAdmin: Boolean(user.is_admin) } } });
  } catch (error) { next(error); }
}

async function register(req, res, next) {
  try {
    const { username, phone, password, campus, securityQuestion, securityAnswer } = req.body || {};
    if (typeof username !== 'string' || username.trim().length < 2 || username.trim().length > 20 || !/^1[3-9]\d{9}$/.test(String(phone || '')) || typeof password !== 'string' || password.length < 8 || password.length > 128 || !validateRecoveryQuestion(securityQuestion) || typeof securityAnswer !== 'string' || securityAnswer.trim().length < 2 || securityAnswer.trim().length > 50) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '用户名、手机号、密码或安全问题格式无效' });
    const [existing] = await pool.execute('SELECT id FROM users WHERE username = ? OR phone = ? LIMIT 1', [username.trim(), phone]);
    if (existing.length) return res.status(409).json({ code: 409, error: 'USER_EXISTS', message: '用户名或手机号已注册' });
    const [result] = await pool.execute('INSERT INTO users (username, phone, password, campus, security_question, security_answer_hash, role) VALUES (?, ?, ?, ?, ?, ?, ?)', [username.trim(), phone, await hashPassword(password), String(campus || '滁州学院会峰校区').slice(0, 50), securityQuestion, await hashPassword(securityAnswer.trim()), 'user']);
    return res.status(201).json({ code: 200, message: '注册成功', data: { token: issueToken(result.insertId), userInfo: { id: result.insertId, username: username.trim(), phone, campus: campus || '滁州学院会峰校区', role: 'user' } } });
  } catch (error) { next(error); }
}

async function passwordRecoveryQuestion(req, res, next) {
  try {
    const account = String(req.query.account || '').trim();
    if (account.length < 2 || account.length > 50) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '请输入用户名或手机号' });
    const [rows] = await pool.execute('SELECT security_question FROM users WHERE username = ? OR phone = ? LIMIT 1', [account, account]);
    return res.json({ code: 200, message: '查询成功', data: { question: rows[0]?.security_question || '', configured: Boolean(rows[0]?.security_question) } });
  } catch (error) { next(error); }
}

async function resetPassword(req, res, next) {
  try {
    const { account, phone, securityAnswer, newPassword } = req.body || {};
    const normalizedAccount = String(account || '').trim();
    const key = recoveryKey(req, normalizedAccount);
    if (!canAttemptRecovery(key)) return res.status(429).json({ code: 429, error: 'RECOVERY_RATE_LIMITED', message: '尝试次数过多，请15分钟后再试' });
    if (normalizedAccount.length < 2 || normalizedAccount.length > 50 || !/^1[3-9]\d{9}$/.test(String(phone || '')) || typeof securityAnswer !== 'string' || securityAnswer.trim().length < 2 || typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '请完整填写账号、手机号、安全答案和新密码' });
    const [rows] = await pool.execute('SELECT id, security_question, security_answer_hash FROM users WHERE (username = ? OR phone = ?) AND phone = ? LIMIT 1', [normalizedAccount, normalizedAccount, phone]);
    const user = rows[0];
    const valid = user && user.security_question && user.security_answer_hash && await comparePassword(securityAnswer.trim(), user.security_answer_hash);
    if (!valid) return res.status(401).json({ code: 401, error: 'RECOVERY_INVALID', message: '账号、手机号或安全答案不正确' });
    await pool.execute('UPDATE users SET password = ? WHERE id = ?', [await hashPassword(newPassword), user.id]);
    clearRecoveryAttempts(key);
    return res.json({ code: 200, message: '密码重置成功', data: { changed: true } });
  } catch (error) { next(error); }
}

async function profile(req, res, next) {
  try {
    const [rows] = await pool.execute('SELECT id, username, phone, campus, avatar, bio, security_question, role, is_admin FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    if (!rows[0]) return res.status(404).json({ code: 404, error: 'USER_NOT_FOUND', message: '用户不存在' });
    return res.json({ code: 200, message: '获取成功', data: { ...rows[0], role: roleForUser(rows[0], env), isAdmin: Boolean(rows[0].is_admin) } });
  } catch (error) { next(error); }
}

async function updateProfile(req, res, next) {
  try {
    const { username, phone, campus, avatar, bio, securityQuestion, securityAnswer } = req.body || {};
    if (typeof username !== 'string' || username.trim().length < 2 || username.trim().length > 20 || !/^1[3-9]\d{9}$/.test(String(phone || ''))) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '资料格式无效' });
    if (securityQuestion && !validateRecoveryQuestion(securityQuestion)) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '安全问题选项无效' });
    if (securityAnswer !== undefined && securityAnswer !== null && String(securityAnswer).trim().length > 50) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '安全答案不能超过50个字符' });
    const [currentRows] = await pool.execute('SELECT security_question, security_answer_hash FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    const current = currentRows[0] || {};
    let nextQuestion = current.security_question || null;
    let nextAnswerHash = current.security_answer_hash || null;
    if (securityQuestion) {
      if (securityQuestion !== current.security_question && (!securityAnswer || String(securityAnswer).trim().length < 2)) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '更换安全问题时请填写答案' });
      nextQuestion = securityQuestion;
      if (securityAnswer && String(securityAnswer).trim()) nextAnswerHash = await hashPassword(String(securityAnswer).trim());
    }
    await pool.execute('UPDATE users SET username = ?, phone = ?, campus = ?, avatar = ?, bio = ?, security_question = ?, security_answer_hash = ? WHERE id = ?', [username.trim(), phone, String(campus || '').slice(0, 50), String(avatar || '').slice(0, 500), String(bio || '').slice(0, 1000), nextQuestion, nextAnswerHash, req.user.id]);
    return res.json({ code: 200, message: '更新成功', data: { changed: true } });
  } catch (error) { next(error); }
}

async function profileHistory(req, res, next) {
  try {
    const [rows] = await pool.execute('SELECT id, changed_fields, changed_at, ip_address FROM user_profile_history WHERE user_id = ? ORDER BY changed_at DESC LIMIT 50', [req.user.id]);
    return res.json({ code: 200, message: '获取成功', data: rows.map(row => ({ ...row, changed_fields: JSON.parse(row.changed_fields || '{}') })) });
  } catch (error) { next(error); }
}

async function rollbackProfile(req, res, next) {
  try {
    const historyId = positiveInt(req.body?.historyId); if (!historyId) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '历史记录ID无效' });
    const [rows] = await pool.execute('SELECT changed_fields FROM user_profile_history WHERE id = ? AND user_id = ? LIMIT 1', [historyId, req.user.id]);
    if (!rows[0]) return res.status(404).json({ code: 404, error: 'HISTORY_NOT_FOUND', message: '历史记录不存在' });
    const changes = JSON.parse(rows[0].changed_fields || '{}'); const allowed = ['username', 'phone', 'campus', 'avatar', 'bio']; const fields = allowed.filter(field => changes[field]?.from !== undefined);
    if (!fields.length) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '历史记录不可回滚' });
    const values = fields.map(field => changes[field].from); await pool.execute(`UPDATE users SET ${fields.map(field => `\`${field}\` = ?`).join(', ')} WHERE id = ?`, [...values, req.user.id]);
    return res.json({ code: 200, message: '回滚成功', data: { historyId, fields } });
  } catch (error) { next(error); }
}

async function listGoods(req, res, next) {
  try {
    const { page, pageSize, offset } = pagination(req.query);
    const { category, keyword } = req.query;
    let where = 'WHERE p.is_active = 1'; const params = [];
    if (category && CATEGORY_CODES.has(category)) { where += ' AND p.category = ?'; params.push(CATEGORY_MAP[category]); }
    if (keyword) { where += ' AND (p.product_name LIKE ? OR p.description LIKE ?)'; params.push(`%${String(keyword).slice(0, 80)}%`, `%${String(keyword).slice(0, 80)}%`); }
    const [count] = await pool.execute(`SELECT COUNT(*) AS total FROM products p ${where}`, params);
    const [rows] = await pool.execute(`SELECT p.* FROM products p ${where} ORDER BY p.create_time DESC LIMIT ? OFFSET ?`, [...params, pageSize, offset]);
    return res.json({ code: 200, message: '获取成功', data: { list: rows.map(productView), items: rows.map(productView), total: count[0].total, page, pageSize } });
  } catch (error) { next(error); }
}

async function detailGoods(req, res, next) {
  try {
    const id = positiveInt(req.params.id); if (!id) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '商品ID无效' });
    const [rows] = await pool.execute('SELECT p.*, u.avatar AS seller_avatar, u.phone AS seller_phone FROM products p LEFT JOIN users u ON u.id = p.seller_id WHERE p.id = ? LIMIT 1', [id]);
    if (!rows[0]) return res.status(404).json({ code: 404, error: 'PRODUCT_NOT_FOUND', message: '商品不存在' });
    return res.json({ code: 200, message: '获取成功', data: productView(rows[0]) });
  } catch (error) { next(error); }
}

async function publishGoods(req, res, next) {
  try {
    const product = validateProduct(req.body || {}); if (!product) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '商品标题、分类、价格或图片参数无效' });
    const [users] = await pool.execute('SELECT username FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    if (!users[0]) return res.status(401).json({ code: 401, error: 'AUTH_USER_INVALID', message: '用户不存在' });
    const address = product.address ? JSON.stringify(product.address) : '';
    const [result] = await pool.execute('INSERT INTO products (product_name, category, price, image_url, description, address, seller_id, seller_name, create_time, is_active, stock, favorite_count, delivery_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, 1, 1, 0, 0)', [product.title, CATEGORY_MAP[product.category], product.price, product.images.join(','), product.description, address, req.user.id, users[0].username]);
    for (const [index, url] of product.images.entries()) await pool.execute('INSERT INTO product_images (product_id, url, sort_order) VALUES (?, ?, ?)', [result.insertId, url, index]);
    return res.status(201).json({ code: 200, message: '发布成功', data: { id: result.insertId } });
  } catch (error) { next(error); }
}

async function myGoods(req, res, next) {
  try { const [rows] = await pool.execute('SELECT * FROM products WHERE seller_id = ? ORDER BY create_time DESC', [req.user.id]); return res.json({ code: 200, message: '获取成功', data: { list: rows.map(productView), total: rows.length } }); } catch (error) { next(error); }
}

async function editGoods(req, res, next) {
  try {
    const id = positiveInt(req.params.id); const product = validateProduct(req.body || {}); if (!id || !product) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '商品参数无效' });
    const [result] = await pool.execute('UPDATE products SET product_name = ?, category = ?, price = ?, image_url = ?, description = ?, address = ? WHERE id = ? AND seller_id = ?', [product.title, CATEGORY_MAP[product.category], product.price, product.images.join(','), product.description, product.address ? JSON.stringify(product.address) : '', id, req.user.id]);
    if (!result.affectedRows) return res.status(404).json({ code: 404, error: 'PRODUCT_NOT_FOUND', message: '商品不存在或无权限' });
    return res.json({ code: 200, message: '编辑成功', data: { id } });
  } catch (error) { next(error); }
}

async function deleteGoods(req, res, next) {
  try { const id = positiveInt(req.params.id); if (!id) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '商品ID无效' }); const [result] = await pool.execute('UPDATE products SET is_active = 0 WHERE id = ? AND seller_id = ?', [id, req.user.id]); if (!result.affectedRows) return res.status(404).json({ code: 404, error: 'PRODUCT_NOT_FOUND', message: '商品不存在或无权限' }); return res.json({ code: 200, message: '删除成功' }); } catch (error) { next(error); }
}

async function createOrder(req, res, next) {
  let conn;
  try {
    conn = await pool.getConnection();
    const goodsId = positiveInt(req.body?.goodsId || req.body?.productId); if (!goodsId) { conn.release(); return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '商品ID无效' }); }
    await conn.beginTransaction();
    const [products] = await conn.execute('SELECT * FROM products WHERE id = ? AND is_active = 1 FOR UPDATE', [goodsId]);
    if (!products[0]) { await conn.rollback(); conn.release(); return res.status(404).json({ code: 404, error: 'PRODUCT_NOT_FOUND', message: '商品不存在或已下架' }); }
    const product = products[0]; const orderNo = `ORD${Date.now()}${Math.floor(Math.random() * 10000)}`;
    const [result] = await conn.execute('INSERT INTO orders (order_no, product_id, buyer_id, seller_id, price, status, delivery_address, delivery_phone, delivery_name, remark) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [orderNo, goodsId, req.user.id, product.seller_id, product.price, 'pending_contact', String(req.body.deliveryAddress || '').slice(0, 500), String(req.body.deliveryPhone || ''), String(req.body.deliveryName || '').slice(0, 50), String(req.body.remark || '').slice(0, 500)]);
    await conn.execute('UPDATE products SET is_active = 0 WHERE id = ?', [goodsId]); await conn.commit(); conn.release();
    return res.status(201).json({ code: 200, message: '订单创建成功', data: { orderId: result.insertId, orderNo } });
  } catch (error) { if (conn) await conn.rollback().catch(() => {}); if (conn) conn.release(); next(error); }
}

async function listOrders(req, res, next) {
  try { const { page, pageSize, offset } = pagination(req.query); const params = [req.user.id, req.user.id]; let filter = ''; if (req.query.status) { filter = ' AND o.status = ?'; params.push(normalizeStatus(req.query.status)); } const [count] = await pool.execute(`SELECT COUNT(*) AS total FROM orders o WHERE (o.buyer_id = ? OR o.seller_id = ?)${filter}`, params); const [rows] = await pool.execute(`SELECT o.*, p.product_name, p.image_url, p.description, p.seller_name FROM orders o LEFT JOIN products p ON p.id = o.product_id WHERE (o.buyer_id = ? OR o.seller_id = ?)${filter} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`, [...params, pageSize, offset]); return res.json({ code: 200, message: '获取成功', data: { list: rows.map(orderView), total: count[0].total, page, pageSize } }); } catch (error) { next(error); }
}

async function orderDetail(req, res, next) {
  try { const id = positiveInt(req.params.id); const [rows] = await pool.execute('SELECT o.*, p.product_name, p.image_url, p.seller_name FROM orders o LEFT JOIN products p ON p.id = o.product_id WHERE o.id = ? AND (o.buyer_id = ? OR o.seller_id = ?) LIMIT 1', [id, req.user.id, req.user.id]); if (!rows[0]) return res.status(404).json({ code: 404, error: 'ORDER_NOT_FOUND', message: '订单不存在' }); return res.json({ code: 200, message: '获取成功', data: orderView(rows[0]) }); } catch (error) { next(error); }
}

async function cancelOrder(req, res, next) { try { const id = positiveInt(req.params.id); const [result] = await pool.execute("UPDATE orders SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ? AND buyer_id = ? AND status IN ('pending', 'pending_contact')", [id, req.user.id]); if (!result.affectedRows) return res.status(409).json({ code: 409, error: 'ORDER_TRANSITION_INVALID', message: '订单当前不能取消' }); return res.json({ code: 200, message: '订单已取消' }); } catch (error) { next(error); } }
async function confirmOrder(req, res, next) { try { const id = positiveInt(req.params.id); const [result] = await pool.execute("UPDATE orders SET status = 'completed', updated_at = CURRENT_TIMESTAMP WHERE id = ? AND buyer_id = ? AND status IN ('pending', 'pending_contact', 'pending_delivery')", [id, req.user.id]); if (!result.affectedRows) return res.status(409).json({ code: 409, error: 'ORDER_TRANSITION_INVALID', message: '订单当前不能确认收货' }); return res.json({ code: 200, message: '已确认收货' }); } catch (error) { next(error); } }

async function addFavorite(req, res, next) { try { const id = positiveInt(req.body?.goodsId || req.body?.productId); if (!id) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '商品ID无效' }); const [result] = await pool.execute('INSERT IGNORE INTO favorites (user_id, product_id) VALUES (?, ?)', [req.user.id, id]); if (!result.affectedRows) return res.status(409).json({ code: 409, error: 'FAVORITE_EXISTS', message: '已收藏' }); await pool.execute('UPDATE products SET favorite_count = COALESCE(favorite_count, 0) + 1 WHERE id = ?', [id]); return res.json({ code: 200, message: '收藏成功' }); } catch (error) { next(error); } }
async function removeFavorite(req, res, next) { try { const id = positiveInt(req.body?.goodsId || req.body?.productId); if (!id) return res.status(400).json({ code: 400, error: 'VALIDATION_ERROR', message: '商品ID无效' }); const [result] = await pool.execute('DELETE FROM favorites WHERE user_id = ? AND product_id = ?', [req.user.id, id]); if (!result.affectedRows) return res.status(404).json({ code: 404, error: 'FAVORITE_NOT_FOUND', message: '未收藏该商品' }); await pool.execute('UPDATE products SET favorite_count = GREATEST(COALESCE(favorite_count, 0) - 1, 0) WHERE id = ?', [id]); return res.json({ code: 200, message: '已取消收藏' }); } catch (error) { next(error); } }
async function listFavorites(req, res, next) { try { const [rows] = await pool.execute('SELECT p.* FROM products p JOIN favorites f ON f.product_id = p.id WHERE f.user_id = ? ORDER BY f.created_at DESC', [req.user.id]); return res.json({ code: 200, message: '获取成功', data: { list: rows.map(productView), total: rows.length } }); } catch (error) { next(error); } }

module.exports = { login, register, passwordRecoveryQuestion, resetPassword, profile, updateProfile, profileHistory, rollbackProfile, listGoods, detailGoods, publishGoods, myGoods, editGoods, deleteGoods, createOrder, listOrders, orderDetail, cancelOrder, confirmOrder, addFavorite, removeFavorite, listFavorites };
