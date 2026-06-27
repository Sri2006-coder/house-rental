const mysql = require('mysql2/promise');
require('dotenv').config();
async function run() {
  const pool = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'house_rent_management'
  });
  await pool.query("ALTER TABLE users MODIFY COLUMN role ENUM('user','owner','admin') NULL DEFAULT NULL");
  console.log('users table modified');
  process.exit(0);
}
run();
