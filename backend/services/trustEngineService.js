const pool = require('../db');

const calculateTrustScore = async (userId) => {
  try {
    let score = 50; // Base score

    // 1. Check Verifications
    const [verifications] = await pool.query('SELECT status FROM owner_verifications WHERE owner_id = ?', [userId]);
    if (verifications.length > 0 && verifications[0].status === 'Verified') {
      score += 30;
    } else if (verifications.length > 0 && verifications[0].status === 'Pending') {
      score += 10;
    }

    // 2. Check Property Ownership Verifications
    const [properties] = await pool.query('SELECT id FROM properties WHERE owner_id = ?', [userId]);
    if (properties.length > 0) {
      const [propVerifications] = await pool.query('SELECT status FROM property_verifications WHERE owner_id = ? AND status = "Verified"', [userId]);
      const verifiedPropRatio = propVerifications.length / properties.length;
      score += Math.round(15 * verifiedPropRatio); // Up to +15 based on verified properties
    }

    // 3. Check Ratings
    const [ratings] = await pool.query(`
      SELECT AVG(rating) as avg_rating, COUNT(id) as review_count
      FROM reviews
      WHERE owner_id = ?
    `, [userId]);

    if (ratings.length > 0 && ratings[0].avg_rating) {
      const avg = parseFloat(ratings[0].avg_rating);
      // If average rating > 3, add points up to +15. If < 3, deduct points.
      if (avg >= 3) {
        score += Math.round(((avg - 3) / 2) * 15);
      } else {
        score -= Math.round(((3 - avg) / 2) * 20); // Penalty
      }
    }

    // Ensure score is bounded between 0 and 100
    score = Math.max(0, Math.min(100, score));

    // Update DB
    const [existing] = await pool.query('SELECT id FROM trust_scores WHERE user_id = ?', [userId]);
    if (existing.length > 0) {
      await pool.query('UPDATE trust_scores SET score = ? WHERE user_id = ?', [score, userId]);
    } else {
      await pool.query('INSERT INTO trust_scores (user_id, score) VALUES (?, ?)', [userId, score]);
    }

    return score;
  } catch (error) {
    console.error('Error calculating trust score:', error);
    return 50; // Fallback
  }
};

module.exports = {
  calculateTrustScore
};
