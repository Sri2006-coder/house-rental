const mysql = require('mysql2/promise');

async function run() {
  const con = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Root@123',
    database: 'house_rent_management'
  });

  const [users] = await con.query("SELECT id, full_name, email, role, is_verified FROM users WHERE role='owner' ORDER BY id DESC LIMIT 5");
  console.log('Users:', users);
  
  const [reqs] = await con.query("SELECT id, owner_id, status FROM verification_requests ORDER BY id DESC LIMIT 5");
  console.log('Requests:', reqs);

  process.exit(0);
}
run();
