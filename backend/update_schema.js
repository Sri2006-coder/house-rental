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

    console.log('Connected to MySQL server. Updating ai_verification_results...');

    const columns = [
      'tax_bill_extracted_name VARCHAR(255) DEFAULT NULL',
      'tax_bill_extracted_address TEXT DEFAULT NULL',
      'aadhaar_extracted_address TEXT DEFAULT NULL',
      'face_match_score DECIMAL(5,2) DEFAULT NULL',
      'ownership_match_score DECIMAL(5,2) DEFAULT NULL',
      'address_match_score DECIMAL(5,2) DEFAULT NULL',
      'face_verification_status VARCHAR(50) DEFAULT NULL'
    ];

    for (const col of columns) {
      try {
        await connection.query(`ALTER TABLE ai_verification_results ADD COLUMN ${col}`);
        console.log(`Added column: ${col}`);
      } catch (e) {
        if (e.code === 'ER_DUP_FIELDNAME') {
          console.log(`Column already exists: ${col}`);
        } else {
          throw e;
        }
      }
    }

    console.log('Schema update complete.');
  } catch (error) {
    console.error('Schema Update Failed:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

updateSchema();
