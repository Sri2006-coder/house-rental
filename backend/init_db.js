require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function initDb() {
  let connection;
  try {
    // Connect without database to create it if not exists
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });

    console.log('Connected to MySQL server.');

    // Create database
    const dbName = process.env.DB_NAME || 'house_rent_management';
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    console.log(`Database '${dbName}' created or already exists.`);

    // Switch to database
    await connection.query(`USE \`${dbName}\``);

    // Create Users table
    const createUsersTable = `
      CREATE TABLE IF NOT EXISTS users (
          id INT AUTO_INCREMENT PRIMARY KEY,
          full_name VARCHAR(255) NOT NULL,
          email VARCHAR(255) NOT NULL UNIQUE,
          phone VARCHAR(50) NOT NULL,
          password VARCHAR(255) NOT NULL,
          role ENUM('user', 'owner', 'admin') NULL DEFAULT NULL,
          avatar VARCHAR(500) DEFAULT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;
    await connection.query(createUsersTable);
    console.log('Users table created or already exists.');

    // Read and execute owner_schema.sql
    const schemaPath = path.join(__dirname, '../database/owner_schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');

    // Split by semicolons for multiple statements
    const statements = schemaSql.split(';').filter(stmt => stmt.trim() !== '');
    
    for (const statement of statements) {
      await connection.query(statement);
    }
    console.log('Owner schema executed successfully.');

    const createVerificationRequestsTable = `
      CREATE TABLE IF NOT EXISTS verification_requests (
          id INT AUTO_INCREMENT PRIMARY KEY,
          owner_id INT NOT NULL,
          status ENUM('Pending', 'Verified', 'Rejected', 'Pending_Admin_Review') DEFAULT 'Pending',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `;
    await connection.query(createVerificationRequestsTable);
    console.log('verification_requests table checked/created.');

    const createOwnerDocumentsTable = `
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
    `;
    await connection.query(createOwnerDocumentsTable);
    console.log('owner_documents table checked/created.');

    const createAiResultsTable = `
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
    `;
    await connection.query(createAiResultsTable);
    console.log('ai_verification_results table checked/created.');

    // Verify tables
    const [tables] = await connection.query('SHOW TABLES');
    console.log('Tables in database:');
    tables.forEach(t => console.log('-', Object.values(t)[0]));

  } catch (error) {
    console.error('Database Initialization Failed:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

initDb();
