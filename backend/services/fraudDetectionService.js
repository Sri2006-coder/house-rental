const pool = require('../db');

const checkPropertyFraud = async (propertyId, ownerId, propertyData) => {
  try {
    const logs = [];

    // 1. Check for duplicate listings by the same owner with the same name or location
    const [duplicates] = await pool.query(
      'SELECT id FROM properties WHERE owner_id = ? AND (name = ? OR location = ?) AND id != ?',
      [ownerId, propertyData.name, propertyData.location, propertyId]
    );

    if (duplicates.length > 0) {
      logs.push({
        level: 'Medium',
        reason: 'Suspicious duplicate property name or location from the same owner.'
      });
    }

    // 2. Check for suspiciously low pricing (e.g., rent < 50)
    if (parseFloat(propertyData.rent) < 50) {
      logs.push({
        level: 'High',
        reason: 'Suspiciously low rent amount detected. Potential scam.'
      });
    }

    // 3. Check owner's overall verification status
    const [verifications] = await pool.query('SELECT status FROM owner_verifications WHERE owner_id = ?', [ownerId]);
    if (verifications.length === 0 || verifications[0].status !== 'Verified') {
      logs.push({
        level: 'Low',
        reason: 'Property listed by an unverified owner.'
      });
    }

    // Log the flags
    for (const log of logs) {
      await pool.query(
        'INSERT INTO fraud_detection_logs (property_id, owner_id, risk_level, reason) VALUES (?, ?, ?, ?)',
        [propertyId, ownerId, log.level, log.reason]
      );
    }

    return logs;
  } catch (error) {
    console.error('Error in fraud detection:', error);
    return [];
  }
};

module.exports = {
  checkPropertyFraud
};
