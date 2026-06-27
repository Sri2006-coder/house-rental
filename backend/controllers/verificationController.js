const pool = require('../db');
const { calculateTrustScore } = require('../services/trustEngineService');

// Owner submits PAN/Aadhaar
exports.submitOwnerVerification = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const { pan_name, pan_number, pan_url, aadhaar_name, aadhaar_number, aadhaar_url } = req.body;

    if (!pan_number || !aadhaar_number) {
      return res.status(400).json({ message: 'PAN and Aadhaar numbers are required' });
    }

    // "AI" Name Matching logic
    const [users] = await pool.query('SELECT full_name FROM users WHERE id = ?', [ownerId]);
    const ownerName = users[0].full_name.toLowerCase();

    // Auto-verify if exact match, else Pending for admin review
    let status = 'Pending';
    if (pan_name.toLowerCase() === ownerName && aadhaar_name.toLowerCase() === ownerName) {
      status = 'Verified';
    }

    // Check if already exists
    const [existing] = await pool.query('SELECT id FROM owner_verifications WHERE owner_id = ?', [ownerId]);
    
    if (existing.length > 0) {
      await pool.query(
        'UPDATE owner_verifications SET pan_name=?, pan_number=?, pan_url=?, aadhaar_name=?, aadhaar_number=?, aadhaar_url=?, status=? WHERE owner_id=?',
        [pan_name, pan_number, pan_url, aadhaar_name, aadhaar_number, aadhaar_url, status, ownerId]
      );
    } else {
      await pool.query(
        'INSERT INTO owner_verifications (owner_id, pan_name, pan_number, pan_url, aadhaar_name, aadhaar_number, aadhaar_url, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [ownerId, pan_name, pan_number, pan_url, aadhaar_name, aadhaar_number, aadhaar_url, status]
      );
    }

    // Update Trust Score
    await calculateTrustScore(ownerId);

    res.json({ message: 'Verification submitted', status });
  } catch (error) {
    console.error('Submit verification error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getOwnerVerificationStatus = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const [verifications] = await pool.query('SELECT * FROM owner_verifications WHERE owner_id = ?', [ownerId]);
    
    if (verifications.length === 0) {
      return res.json({ status: 'Not Submitted' });
    }
    res.json(verifications[0]);
  } catch (error) {
    console.error('Get verification error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getTrustScore = async (req, res) => {
  try {
    const userId = req.user ? req.user.id : req.params.userId;
    const [scores] = await pool.query('SELECT score FROM trust_scores WHERE user_id = ?', [userId]);
    
    if (scores.length === 0) {
      const newScore = await calculateTrustScore(userId);
      return res.json({ score: newScore });
    }
    
    res.json({ score: scores[0].score });
  } catch (error) {
    console.error('Get trust score error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
