const mysql = require('mysql2/promise');

async function run() {
  const con = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Root@123',
    database: 'house_rent_management'
  });
  const [rows] = await con.query('SELECT id, status, owner_id FROM verification_requests ORDER BY created_at DESC LIMIT 5');
  console.log('Requests:', rows);
  const [users] = await con.query("SELECT id, is_verified FROM users WHERE role = 'owner' ORDER BY id DESC LIMIT 2");
  console.log('Users:', users);
  process.exit(0);
}

run();
