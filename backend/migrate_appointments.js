const pool = require('./db');

async function migrateAppointments() {
  try {
    console.log('Starting appointments migration...');
    
    // Convert status ENUM to VARCHAR
    await pool.query(
      `ALTER TABLE appointments MODIFY COLUMN status VARCHAR(50) DEFAULT 'Pending';`
    );
    console.log('Modified status column to VARCHAR.');

    // Add new columns (ignore if they exist)
    const columns = [
      { name: 'approved_at', def: 'DATETIME' },
      { name: 'completed_at', def: 'DATETIME' },
      { name: 'rescheduled_date', def: 'DATE' },
      { name: 'rescheduled_time', def: 'TIME' }
    ];

    for (const col of columns) {
      try {
        await pool.query(`ALTER TABLE appointments ADD COLUMN ${col.name} ${col.def};`);
        console.log(`Added column ${col.name}.`);
      } catch (err) {
        // Error code 1060: Duplicate column name
        if (err.code === 'ER_DUP_FIELDNAME') {
          console.log(`Column ${col.name} already exists. Skipping.`);
        } else {
          throw err;
        }
      }
    }

    console.log('Appointments table migration completed successfully.');
  } catch (err) {
    console.error('Error during migration:', err);
  } finally {
    process.exit();
  }
}

migrateAppointments();
