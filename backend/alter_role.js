const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
  try {
    const conn = await mysql.createConnection({ host: 'localhost', user: 'root', password: 'Root@123', database: 'house_rent_management' });
    await conn.query("ALTER TABLE users MODIFY COLUMN role ENUM('user', 'owner', 'admin') NOT NULL");
    console.log('Role enum updated');
    await conn.end();
  } catch(e) { console.error(e); }
})();
