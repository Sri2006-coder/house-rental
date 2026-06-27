const mysql = require('mysql2/promise');
require('dotenv').config();

async function run() {
  const dbName = process.env.DB_NAME || 'house_rent_management';
  const pool = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'Root@123',
    database: dbName
  });

  try {
    await pool.query('SET FOREIGN_KEY_CHECKS = 0');
    await pool.query('DROP TABLE IF EXISTS ratings');
    await pool.query('DROP TABLE IF EXISTS reviews');
    await pool.query('SET FOREIGN_KEY_CHECKS = 1');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS reviews (
        id INT AUTO_INCREMENT PRIMARY KEY,
        appointment_id INT NOT NULL UNIQUE,
        property_id INT NOT NULL,
        reviewer_id INT NOT NULL,
        owner_id INT NOT NULL,
        rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
        comment TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Reviews table updated successfully.');
  } catch (error) {
    console.error('Error updating reviews schema:', error);
  } finally {
    await pool.end();
  }
}

run();
