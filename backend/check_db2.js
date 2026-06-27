const mysql = require('mysql2/promise');

async function run() {
  const con = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Root@123',
    database: 'house_rent_management'
  });
  const [reqs] = await con.query("SELECT v.id, v.owner_id, v.status, u.full_name, u.email FROM verification_requests v JOIN users u ON v.owner_id = u.id WHERE v.status IN ('Pending', 'Pending_Admin_Review')");
  console.log('Pending Reqs:', reqs);
  process.exit(0);
}

run();
