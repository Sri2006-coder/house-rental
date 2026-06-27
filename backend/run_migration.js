require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function runMigration() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'house_rent_management'
    });

    console.log('Connected to MySQL server. Running migration_v2.sql...');

    const schemaPath = path.join(__dirname, '../database/migration_v2.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');

    // Split by semicolons for multiple statements
    const statements = schemaSql.split(';').filter(stmt => stmt.trim() !== '');
    
    for (const statement of statements) {
      if (statement.trim()) {
        await connection.query(statement);
      }
    }
    console.log('Migration completed successfully.');

  } catch (error) {
    console.error('Migration Failed:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

runMigration();
