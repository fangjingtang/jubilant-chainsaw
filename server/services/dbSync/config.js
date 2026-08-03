
require('dotenv').config();

const dbA = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: parseInt(process.env.DB_PORT, 10),
  connectionLimit: 10
};

const dbB = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: parseInt(process.env.DB_PORT, 10),
  connectionLimit: 10
};

const tablesToSync = [
  {
    name: 'users',
    primaryKey: 'id',
    fields: ['username', 'password', 'phone', 'campus', 'avatar', 'created_at']
  },
  {
    name: 'products',
    primaryKey: 'id',
    fields: ['product_name', 'category', 'price', 'image_url', 'description', 'address', 'seller_id', 'seller_name', 'create_time', 'update_time', 'is_active', 'stock', 'favorite_count', 'delivery_method']
  },
  {
    name: 'orders',
    primaryKey: 'id',
    fields: ['order_no', 'product_id', 'buyer_id', 'seller_id', 'price', 'status', 'delivery_address', 'delivery_phone', 'delivery_name', 'remark', 'created_at', 'updated_at']
  }
];

module.exports = {
  dbA,
  dbB,
  tablesToSync,
  syncIntervalMs: 3000 // 3 seconds as requested
};
