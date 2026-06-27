const pool = require('../db');
const { calculateTrustScore } = require('../services/trustEngineService');

exports.checkEligibility = async (req, res) => {
  try {
    const propertyId = req.params.propertyId;
    const userId = req.user.id;

    // 1. User must NOT be the property owner. Check property owner.
    const [prop] = await pool.query('SELECT owner_id FROM properties WHERE id = ?', [propertyId]);
    if (!prop.length || prop[0].owner_id === userId) {
      return res.json({ canReview: false, appointmentId: null });
    }

    // 2. User verification status must be VERIFIED.
    const [user] = await pool.query('SELECT is_verified FROM users WHERE id = ?', [userId]);
    if (!user.length || !user[0].is_verified) {
      return res.json({ canReview: false, appointmentId: null });
    }

    // 3. User must have a COMPLETED appointment for that property.
    const [appointments] = await pool.query(`
      SELECT id FROM appointments 
      WHERE user_id = ? AND property_id = ? AND status = 'Completed'
      ORDER BY appointment_date DESC, appointment_time DESC
    `, [userId, propertyId]);

    if (!appointments.length) {
      return res.json({ canReview: false, appointmentId: null });
    }

    // Check if any of these completed appointments haven't been reviewed yet.
    for (const appt of appointments) {
      const [existingReview] = await pool.query('SELECT id FROM reviews WHERE appointment_id = ?', [appt.id]);
      if (!existingReview.length) {
        // Found an unreviewed completed appointment
        return res.json({ canReview: true, appointmentId: appt.id });
      }
    }

    // All completed appointments have been reviewed.
    return res.json({ canReview: false, appointmentId: null });
  } catch (error) {
    console.error('Eligibility check error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.submitReview = async (req, res) => {
  try {
    const reviewerId = req.user.id;
    const { property_id, appointment_id, rating, comment } = req.body;

    if (!property_id || !appointment_id || !rating) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Validate appointment
    const [appt] = await pool.query('SELECT user_id, owner_id, property_id, status FROM appointments WHERE id = ?', [appointment_id]);
    if (!appt.length) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    const appointment = appt[0];

    if (appointment.user_id !== reviewerId) return res.status(403).json({ message: 'Appointment does not belong to you' });
    if (appointment.status !== 'Completed') return res.status(400).json({ message: 'Appointment is not completed' });
    if (appointment.property_id !== property_id) return res.status(400).json({ message: 'Property mismatch' });

    // Validate duplicate
    const [existing] = await pool.query('SELECT id FROM reviews WHERE appointment_id = ?', [appointment_id]);
    if (existing.length) return res.status(400).json({ message: 'Review already exists for this appointment' });

    const ownerId = appointment.owner_id;

    const [result] = await pool.query(
      'INSERT INTO reviews (appointment_id, property_id, reviewer_id, owner_id, rating, comment) VALUES (?, ?, ?, ?, ?, ?)',
      [appointment_id, property_id, reviewerId, ownerId, rating, comment]
    );

    const reviewId = result.insertId;

    // Recalculate trust score for owner
    await calculateTrustScore(ownerId);

    res.status(201).json({ message: 'Review submitted successfully', id: reviewId });
  } catch (error) {
    console.error('Submit review error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Review already exists for this appointment' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getPropertyReviews = async (req, res) => {
  try {
    const propertyId = req.params.id;
    const [reviews] = await pool.query(`
      SELECT r.*, u.full_name as reviewer_name, DATE_FORMAT(a.appointment_date, '%d-%b-%Y') as appointment_date
      FROM reviews r
      JOIN users u ON r.reviewer_id = u.id
      JOIN appointments a ON r.appointment_id = a.id
      WHERE r.property_id = ?
      ORDER BY r.created_at DESC
    `, [propertyId]);

    res.json(reviews);
  } catch (error) {
    console.error('Get property reviews error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getOwnerReviews = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const [reviews] = await pool.query(`
      SELECT r.*, u.full_name as reviewer_name, p.name as property_name, DATE_FORMAT(a.appointment_date, '%d-%b-%Y') as appointment_date
      FROM reviews r
      JOIN users u ON r.reviewer_id = u.id
      JOIN properties p ON r.property_id = p.id
      JOIN appointments a ON r.appointment_id = a.id
      WHERE r.owner_id = ?
      ORDER BY r.created_at DESC
    `, [ownerId]);

    res.json(reviews);
  } catch (error) {
    console.error('Get owner reviews error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
