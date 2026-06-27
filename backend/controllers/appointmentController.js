const pool = require('../db');

function formatTime(timeStr) {
  if (!timeStr) return '00:00:00';
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i);
  if (!match) return timeStr; // Fallback to original
  let hours = parseInt(match[1], 10);
  const minutes = match[2];
  const ampm = match[3] ? match[3].toLowerCase() : null;
  if (ampm === 'pm' && hours < 12) hours += 12;
  if (ampm === 'am' && hours === 12) hours = 0;
  return `${hours.toString().padStart(2, '0')}:${minutes}:00`;
}

// Request a new appointment (User)
exports.requestAppointment = async (req, res) => {
  try {
    const userId = req.user.id;
    const { property_id, owner_id, appointment_date, appointment_time } = req.body;
    
    const [result] = await pool.query(
      `INSERT INTO appointments (user_id, owner_id, property_id, appointment_date, appointment_time, status)
       VALUES (?, ?, ?, ?, ?, 'Pending')`,
      [userId, owner_id, property_id, appointment_date, formatTime(appointment_time)]
    );

    // Get user details for notification
    const [users] = await pool.query(`SELECT full_name FROM users WHERE id = ?`, [userId]);
    const userName = users[0]?.full_name || 'A user';

    // Notify owner
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, description, property_id)
       VALUES (?, 'Appointment', 'New Visit Request', ?, ?)`,
      [owner_id, `${userName} has requested a property visit.`, property_id]
    );

    res.status(201).json({ id: result.insertId, message: 'Appointment requested successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error requesting appointment' });
  }
};

// Approve an appointment (Owner)
exports.approveAppointment = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const appointmentId = req.params.id;
    
    const [appts] = await pool.query(`SELECT user_id, property_id FROM appointments WHERE id = ? AND owner_id = ?`, [appointmentId, ownerId]);
    if (appts.length === 0) return res.status(404).json({ message: 'Appointment not found or unauthorized' });

    await pool.query(
      `UPDATE appointments SET status = 'Approved', approved_at = NOW() WHERE id = ?`,
      [appointmentId]
    );

    // Notify user
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, description, property_id)
       VALUES (?, 'Appointment', 'Visit Request Approved', 'Your property visit request has been approved.', ?)`,
      [appts[0].user_id, appts[0].property_id]
    );

    res.json({ message: 'Appointment approved' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error approving appointment' });
  }
};

// Reject an appointment (Owner)
exports.rejectAppointment = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const appointmentId = req.params.id;
    
    const [appts] = await pool.query(`SELECT user_id, property_id FROM appointments WHERE id = ? AND owner_id = ?`, [appointmentId, ownerId]);
    if (appts.length === 0) return res.status(404).json({ message: 'Appointment not found or unauthorized' });

    await pool.query(
      `UPDATE appointments SET status = 'Rejected' WHERE id = ?`,
      [appointmentId]
    );

    // Notify user
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, description, property_id)
       VALUES (?, 'Appointment', 'Visit Request Rejected', 'Your property visit request has been rejected.', ?)`,
      [appts[0].user_id, appts[0].property_id]
    );

    res.json({ message: 'Appointment rejected' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error rejecting appointment' });
  }
};

// Reschedule an appointment (Owner or User)
exports.rescheduleAppointment = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role; // 'owner' or 'user'
    const appointmentId = req.params.id;
    const { rescheduled_date, rescheduled_time } = req.body;
    
    const [appts] = await pool.query(`SELECT user_id, owner_id, property_id FROM appointments WHERE id = ?`, [appointmentId]);
    if (appts.length === 0) return res.status(404).json({ message: 'Appointment not found' });
    
    const appt = appts[0];
    if (role === 'owner' && appt.owner_id !== userId) return res.status(403).json({ message: 'Forbidden' });
    if (role === 'user' && appt.user_id !== userId) return res.status(403).json({ message: 'Forbidden' });

    await pool.query(
      `UPDATE appointments SET status = 'Rescheduled', rescheduled_date = ?, rescheduled_time = ? WHERE id = ?`,
      [rescheduled_date, formatTime(rescheduled_time), appointmentId]
    );

    // Notify the other party
    const targetUserId = role === 'owner' ? appt.user_id : appt.owner_id;
    const initiator = role === 'owner' ? 'The owner' : 'The user';
    
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, description, property_id)
       VALUES (?, 'Appointment', 'Appointment Rescheduled', ?, ?)`,
      [targetUserId, `${initiator} has requested to reschedule the appointment.`, appt.property_id]
    );

    res.json({ message: 'Appointment rescheduled' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error rescheduling appointment' });
  }
};

// Complete an appointment (Owner or User)
exports.completeAppointment = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;
    const appointmentId = req.params.id;
    
    const [appts] = await pool.query(`SELECT user_id, owner_id, property_id FROM appointments WHERE id = ?`, [appointmentId]);
    if (appts.length === 0) return res.status(404).json({ message: 'Appointment not found' });
    
    const appt = appts[0];
    if (role === 'owner' && appt.owner_id !== userId) return res.status(403).json({ message: 'Forbidden' });
    if (role === 'user' && appt.user_id !== userId) return res.status(403).json({ message: 'Forbidden' });

    await pool.query(
      `UPDATE appointments SET status = 'Completed', completed_at = NOW() WHERE id = ?`,
      [appointmentId]
    );

    // Notify the other party
    const targetUserId = role === 'owner' ? appt.user_id : appt.owner_id;
    const initiator = role === 'owner' ? 'The owner' : 'The user';
    
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, description, property_id)
       VALUES (?, 'Appointment', 'Visit Completed', ?, ?)`,
      [targetUserId, `${initiator} marked the visit as completed.`, appt.property_id]
    );

    res.json({ message: 'Appointment marked as completed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error completing appointment' });
  }
};

// Cancel an appointment
exports.cancelAppointment = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;
    const appointmentId = req.params.id;
    
    const [appts] = await pool.query(`SELECT user_id, owner_id, property_id FROM appointments WHERE id = ?`, [appointmentId]);
    if (appts.length === 0) return res.status(404).json({ message: 'Appointment not found' });
    
    const appt = appts[0];
    if (role === 'owner' && appt.owner_id !== userId) return res.status(403).json({ message: 'Forbidden' });
    if (role === 'user' && appt.user_id !== userId) return res.status(403).json({ message: 'Forbidden' });

    await pool.query(
      `UPDATE appointments SET status = 'Cancelled' WHERE id = ?`,
      [appointmentId]
    );

    // Notify the other party
    const targetUserId = role === 'owner' ? appt.user_id : appt.owner_id;
    const initiator = role === 'owner' ? 'The owner' : 'The user';
    
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, description, property_id)
       VALUES (?, 'Appointment', 'Appointment Cancelled', ?, ?)`,
      [targetUserId, `${initiator} cancelled the appointment.`, appt.property_id]
    );

    res.json({ message: 'Appointment cancelled' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error cancelling appointment' });
  }
};

// Get User Appointments
exports.getUserAppointments = async (req, res) => {
  try {
    const userId = req.user.id;
    const [appointments] = await pool.query(
      `SELECT a.*, u.full_name as owner_name, u.phone as owner_phone, p.name as property_name, p.location,
        (SELECT image_url FROM property_images WHERE property_id = p.id AND is_primary = true LIMIT 1) as primary_image
       FROM appointments a 
       JOIN users u ON a.owner_id = u.id 
       JOIN properties p ON a.property_id = p.id 
       WHERE a.user_id = ? ORDER BY a.appointment_date DESC`,
      [userId]
    );
    res.json(appointments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching appointments' });
  }
};

// Get Owner Appointments
exports.getOwnerAppointments = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const [appointments] = await pool.query(
      `SELECT a.*, u.full_name as user_name, u.phone as user_phone, u.email as user_email, p.name as property_name 
       FROM appointments a 
       JOIN users u ON a.user_id = u.id 
       JOIN properties p ON a.property_id = p.id 
       WHERE a.owner_id = ? ORDER BY a.appointment_date DESC`,
      [ownerId]
    );
    res.json(appointments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching appointments' });
  }
};
