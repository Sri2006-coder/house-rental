const pool = require('../db');

const verificationMiddleware = async (req, res, next) => {
  if (!req.user || req.user.role !== 'owner') {
    return res.status(403).json({ message: 'Forbidden: Owner role required' });
  }

  try {
    const ownerId = req.user.id;
    const [requests] = await pool.query(
      `SELECT status FROM verification_requests WHERE owner_id = ? ORDER BY created_at DESC LIMIT 1`,
      [ownerId]
    );

    if (requests.length === 0 || requests[0].status !== 'Verified') {
      return res.status(403).json({ message: 'Verification Required' });
    }

    next();
  } catch (error) {
    console.error('Verification Middleware Error:', error);
    res.status(500).json({ message: 'Server error checking verification status' });
  }
};

module.exports = verificationMiddleware;
