const mysql = require('mysql2/promise');

async function run() {
  const con = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Root@123',
    database: 'house_rent_management'
  });

  console.log('Disabling foreign key checks...');
  await con.query('SET FOREIGN_KEY_CHECKS = 0;');

  const tables = [
    'ai_verification_results',
    'appointments',
    'conversations',
    'fraud_detection_logs',
    'fraud_metrics',
    'messages',
    'notifications',
    'owner_documents',
    'owner_verifications',
    'properties',
    'property_amenities',
    'property_images',
    'property_verifications',
    'ratings',
    'reviews',
    'trust_scores',
    'user_presence',
    'verification_requests',
    'visit_requests',
    'wishlist'
  ];

  for (const table of tables) {
    console.log(`Truncating ${table}...`);
    await con.query(`TRUNCATE TABLE ${table};`);
  }

  console.log('Deleting non-admin users...');
  await con.query("DELETE FROM users WHERE role != 'admin'");
  
  console.log('Resetting auto increment on users...');
  await con.query("ALTER TABLE users AUTO_INCREMENT = 1;");

  console.log('Enabling foreign key checks...');
  await con.query('SET FOREIGN_KEY_CHECKS = 1;');

  console.log('Database cleanup complete!');
  process.exit(0);
}

run();
