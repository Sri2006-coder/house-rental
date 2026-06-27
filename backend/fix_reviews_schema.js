const mysql = require('mysql2/promise');
require('dotenv').config();
async function run() {
  const dbName = process.env.DB_NAME || 'house_rent_management';
  const pool = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: dbName
  });
  await pool.query('SET FOREIGN_KEY_CHECKS = 0');
  await pool.query('DROP TABLE IF EXISTS ratings');
  await pool.query('DROP TABLE IF EXISTS reviews');
  await pool.query('SET FOREIGN_KEY_CHECKS = 1');
  await pool.query(`CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    reviewer_id INT NOT NULL,
    reviewee_id INT,
    property_id INT,
    appointment_id INT,
    review_type ENUM('tenant_to_owner', 'tenant_to_property', 'owner_to_tenant') NOT NULL,
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS ratings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    review_id INT NOT NULL,
    communication INT DEFAULT 0,
    trustworthiness INT DEFAULT 0,
    accuracy INT DEFAULT 0,
    professionalism INT DEFAULT 0,
    overall DECIMAL(3,2) GENERATED ALWAYS AS ((communication + trustworthiness + accuracy + professionalism) / 4) STORED,
    FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE
  )`);
  console.log('Reviews and ratings tables recreated');
  process.exit(0);
}
run();
