const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
  try {
    const conn = await mysql.createConnection({ host: 'localhost', user: 'root', password: 'Root@123', database: 'house_rent_management' });
    
    await conn.query(`
      CREATE TABLE IF NOT EXISTS owner_verifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        owner_id INT NOT NULL UNIQUE,
        pan_name VARCHAR(255),
        pan_number VARCHAR(100),
        pan_url VARCHAR(255),
        aadhaar_name VARCHAR(255),
        aadhaar_number VARCHAR(100),
        aadhaar_url VARCHAR(255),
        status ENUM('Pending', 'Verified', 'Rejected') DEFAULT 'Pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS property_verifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        property_id INT NOT NULL UNIQUE,
        owner_id INT NOT NULL,
        document_url VARCHAR(255),
        status ENUM('Pending', 'Verified', 'Rejected') DEFAULT 'Pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS trust_scores (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL UNIQUE,
        score INT DEFAULT 50,
        last_calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS reviews (
        id INT AUTO_INCREMENT PRIMARY KEY,
        reviewer_id INT NOT NULL,
        reviewee_id INT,
        property_id INT,
        appointment_id INT,
        review_type ENUM('tenant_to_owner', 'tenant_to_property', 'owner_to_tenant') NOT NULL,
        comment TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS ratings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        review_id INT NOT NULL,
        communication INT DEFAULT 0,
        trustworthiness INT DEFAULT 0,
        accuracy INT DEFAULT 0,
        professionalism INT DEFAULT 0,
        overall DECIMAL(3,2) GENERATED ALWAYS AS ((communication + trustworthiness + accuracy + professionalism) / 4) STORED,
        FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS fraud_detection_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        property_id INT,
        owner_id INT,
        risk_level ENUM('Low', 'Medium', 'High'),
        reason TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Final phase tables created successfully');
    await conn.end();
  } catch(e) { console.error(e); }
})();
