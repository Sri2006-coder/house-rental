const mysql = require('mysql2/promise');
require('dotenv').config();

async function run() {
  const pool = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'house_rent_management'
  });

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS verification_requests (
          id INT AUTO_INCREMENT PRIMARY KEY,
          owner_id INT NOT NULL,
          status ENUM('Pending', 'Verified', 'Rejected', 'Pending_Admin_Review') DEFAULT 'Pending',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    console.log('Created verification_requests table');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS owner_documents (
          id INT AUTO_INCREMENT PRIMARY KEY,
          verification_request_id INT NOT NULL,
          owner_id INT NOT NULL,
          document_type ENUM('PAN', 'AADHAAR', 'PROPERTY_DEED') NOT NULL,
          document_url VARCHAR(500) NOT NULL,
          uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (verification_request_id) REFERENCES verification_requests(id) ON DELETE CASCADE,
          FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    console.log('Created owner_documents table');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS ai_verification_results (
          id INT AUTO_INCREMENT PRIMARY KEY,
          verification_request_id INT NOT NULL,
          pan_extracted_name VARCHAR(255) DEFAULT NULL,
          aadhaar_extracted_name VARCHAR(255) DEFAULT NULL,
          property_extracted_name VARCHAR(255) DEFAULT NULL,
          confidence_score DECIMAL(5,2) DEFAULT NULL,
          ai_decision ENUM('Auto_Verify', 'Admin_Review', 'Reject') DEFAULT NULL,
          processed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (verification_request_id) REFERENCES verification_requests(id) ON DELETE CASCADE
      )
    `);
    console.log('Created ai_verification_results table');

  } catch (error) {
    console.error('Error creating tables:', error);
  } finally {
    await pool.end();
  }
}

run();
