const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// 用户登录
router.post('/login', async (req, res) => {
  try {
    const { studentId, password } = req.body;

    if (!studentId || !password) {
      return res.status(400).json({
        code: 400,
        message: '学号和密码不能为空'
      });
    }

    // 查询用户
    const [rows] = await pool.execute(
      'SELECT * FROM students WHERE student_id = ?',
      [studentId]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        code: 401,
        message: '学号或密码错误'
      });
    }

    const user = rows[0];

    // 验证密码
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({
        code: 401,
        message: '学号或密码错误'
      });
    }

    // 生成JWT token
    const token = jwt.sign(
      {
        studentId: user.student_id,
        id: user.id
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      code: 200,
      message: '登录成功',
      data: {
        token,
        userInfo: {
          studentId: user.student_id,
          name: user.name,
          major: user.major,
          grade: user.grade,
          class: user.class_name
        }
      }
    });

  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
});

// 获取用户信息
router.get('/profile', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        code: 401,
        message: '未提供token'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const [rows] = await pool.execute(
      'SELECT student_id, name, major, grade, class_name FROM students WHERE student_id = ?',
      [decoded.studentId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '用户不存在'
      });
    }

    const user = rows[0];

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        studentId: user.student_id,
        name: user.name,
        major: user.major,
        grade: user.grade,
        class: user.class_name
      }
    });

  } catch (error) {
    console.error('获取用户信息错误:', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
});

// 用户注册
router.post('/register', async (req, res) => {
  try {
    const { studentId, password, name, major, grade, className } = req.body;

    // 验证必填字段
    if (!studentId || !password || !name) {
      return res.status(400).json({
        code: 400,
        message: '学号、密码和姓名不能为空'
      });
    }

    // 验证学号格式
    if (studentId.length < 6) {
      return res.status(400).json({
        code: 400,
        message: '学号格式不正确'
      });
    }

    // 验证密码长度
    if (password.length < 6) {
      return res.status(400).json({
        code: 400,
        message: '密码至少6位'
      });
    }

    // 检查学号是否已存在
    const [existingUsers] = await pool.execute(
      'SELECT * FROM students WHERE student_id = ?',
      [studentId]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        code: 409,
        message: '该学号已注册'
      });
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10);

    // 插入新用户
    const [result] = await pool.execute(
      'INSERT INTO students (student_id, password, name, major, grade, class_name) VALUES (?, ?, ?, ?, ?, ?)',
      [studentId, hashedPassword, name, major || '', grade || '', className || '']
    );

    if (result.affectedRows > 0) {
      res.json({
        code: 200,
        message: '注册成功',
        data: {
          studentId,
          name,
          major: major || '',
          grade: grade || '',
          class: className || ''
        }
      });
    } else {
      res.status(500).json({
        code: 500,
        message: '注册失败'
      });
    }

  } catch (error) {
    console.error('注册错误:', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
});

module.exports = router;
