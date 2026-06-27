require('dotenv').config();
const mysql = require('mysql2/promise');

async function updateSchema() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'house_rent_management'
    });

    console.log('Connected to MySQL server. Adding strict verification columns to ai_verification_results...');

    const columns = [
      'document_validity_score INT DEFAULT 100',
      'aadhaar_name VARCHAR(255) DEFAULT NULL',
      'aadhaar_number VARCHAR(100) DEFAULT NULL',
      'aadhaar_address TEXT DEFAULT NULL',
      'property_owner_name VARCHAR(255) DEFAULT NULL',
      'property_address TEXT DEFAULT NULL',
      'property_registration_number VARCHAR(100) DEFAULT NULL',
      'tax_bill_owner_name VARCHAR(255) DEFAULT NULL',
      'tax_bill_address TEXT DEFAULT NULL',
      'tax_bill_number VARCHAR(100) DEFAULT NULL',
      'verification_status VARCHAR(100) DEFAULT NULL',
      'verification_date DATETIME DEFAULT NULL'
    ];

    for (const col of columns) {
      try {
        await connection.query(`ALTER TABLE ai_verification_results ADD COLUMN ${col}`);
        console.log(`Added column: ${col}`);
      } catch (e) {
        if (e.code === 'ER_DUP_FIELDNAME') {
          console.log(`Column already exists: ${col.split(' ')[0]}`);
        } else {
          throw e;
        }
      }
    }

    console.log('Strict schema update complete.');
  } catch (error) {
    console.error('Strict Schema Update Failed:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

updateSchema();
