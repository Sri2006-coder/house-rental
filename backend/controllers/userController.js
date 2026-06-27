const pool = require('../db');

// Properties
exports.getProperties = async (req, res) => {
  try {
    const [properties] = await pool.query(
      `SELECT p.*, 
        u.full_name as owner_name, u.phone as owner_phone,
        (SELECT image_url FROM property_images WHERE property_id = p.id AND is_primary = true LIMIT 1) as primary_image
       FROM properties p
       JOIN users u ON p.owner_id = u.id
       WHERE (p.status = 'Published' OR p.listing_status = 'Active') AND u.is_verified = TRUE
       ORDER BY p.created_at DESC`
    );

    // Fetch amenities
    for (let prop of properties) {
      const [amenities] = await pool.query(`SELECT amenity_name FROM property_amenities WHERE property_id = ?`, [prop.id]);
      prop.amenities = amenities.map(a => a.amenity_name);
      
      const [images] = await pool.query(`SELECT image_url FROM property_images WHERE property_id = ?`, [prop.id]);
      prop.images = images.map(i => i.image_url);
    }
    
    res.json(properties);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching properties' });
  }
};

exports.getPropertyDetails = async (req, res) => {
  try {
    const propertyId = req.params.id;
    const [properties] = await pool.query(
      `SELECT p.*, 
        u.full_name as owner_name, u.phone as owner_phone, u.email as owner_email, u.avatar as owner_avatar,
        CASE WHEN u.is_verified = 1 THEN 'Verified' ELSE 'Unverified' END as owner_verified,
        IFNULL(ts.score, p.trust_score) as trust_score,
        CASE WHEN p.verification_state = 'Verified' OR p.is_verified = 1 THEN 'Verified' ELSE 'Pending' END as property_verified
       FROM properties p
       JOIN users u ON p.owner_id = u.id
       LEFT JOIN trust_scores ts ON ts.user_id = u.id
       WHERE p.id = ?`,
      [propertyId]
    );

    if (properties.length === 0) {
      return res.status(404).json({ message: 'Property not found' });
    }

    const prop = properties[0];

    const [amenities] = await pool.query(`SELECT amenity_name FROM property_amenities WHERE property_id = ?`, [prop.id]);
    prop.amenities = amenities.map(a => a.amenity_name);
    
    const [images] = await pool.query(`SELECT image_url FROM property_images WHERE property_id = ?`, [prop.id]);
    prop.images = images.map(i => i.image_url);

    if (prop.owner_avatar && !prop.owner_avatar.startsWith('http')) {
      prop.owner_avatar = `http://localhost:${process.env.PORT || 5000}${prop.owner_avatar}`;
    }

    res.json(prop);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching property details' });
  }
};

// Wishlist
exports.getWishlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const [wishlist] = await pool.query(
      `SELECT w.id as wishlist_id, p.*,
        (SELECT image_url FROM property_images WHERE property_id = p.id AND is_primary = true LIMIT 1) as primary_image
       FROM wishlist w
       JOIN properties p ON w.property_id = p.id
       WHERE w.user_id = ?`,
      [userId]
    );
    res.json(wishlist);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching wishlist' });
  }
};

exports.addToWishlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const { property_id } = req.body;
    
    await pool.query(
      `INSERT IGNORE INTO wishlist (user_id, property_id) VALUES (?, ?)`,
      [userId, property_id]
    );
    res.status(201).json({ message: 'Added to wishlist' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error adding to wishlist' });
  }
};

exports.removeFromWishlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const propertyId = req.params.propertyId;
    
    await pool.query(
      `DELETE FROM wishlist WHERE user_id = ? AND property_id = ?`,
      [userId, propertyId]
    );
    res.json({ message: 'Removed from wishlist' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error removing from wishlist' });
  }
};

const appointmentController = require('./appointmentController');

// Appointments (Delegated for backward compatibility)
exports.getAppointments = appointmentController.getUserAppointments;
exports.bookAppointment = appointmentController.requestAppointment;

// Notifications
exports.getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const [notifications] = await pool.query(
      `SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC`,
      [userId]
    );
    res.json(notifications);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching notifications' });
  }
};

exports.markNotificationsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    await pool.query(
      `UPDATE notifications SET is_read = true WHERE user_id = ?`,
      [userId]
    );
    res.json({ message: 'Notifications marked as read' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error updating notifications' });
  }
};

// Profile
exports.getProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const [users] = await pool.query(`SELECT id, full_name as name, email, phone, avatar FROM users WHERE id = ?`, [userId]);
    
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const user = users[0];
    if (user.avatar && !user.avatar.startsWith('http')) {
      user.avatar = `http://localhost:${process.env.PORT || 5000}${user.avatar}`;
    }

    const [savedCount] = await pool.query(`SELECT COUNT(*) as count FROM wishlist WHERE user_id = ?`, [userId]);
    const [appointmentsCount] = await pool.query(`SELECT COUNT(*) as count FROM appointments WHERE user_id = ?`, [userId]);

    res.json({
      ...user,
      savedPropertiesCount: savedCount[0].count,
      appointmentsCount: appointmentsCount[0].count,
      trustScore: 85, // Hardcoded for user
      isVerified: true
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching profile' });
  }
};

exports.uploadAvatar = async (req, res) => {
  try {
    const userId = req.user.id;
    const { avatar } = req.body;
    if (!avatar) return res.status(400).json({ message: 'Avatar image required' });

    let avatarUrl = avatar;
    if (avatar.startsWith('data:image')) {
      const fs = require('fs');
      const path = require('path');
      const matches = avatar.match(/^data:image\/([A-Za-z-+\/]+);base64,(.+)$/);
      if (matches.length !== 3) {
        return res.status(400).json({ message: 'Invalid base64 string' });
      }
      const type = matches[1];
      const data = Buffer.from(matches[2], 'base64');
      const fileName = `avatar-${userId}-${Date.now()}.${type}`;
      const uploadDir = path.join(__dirname, '../uploads/avatars');
      
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      
      const filePath = path.join(uploadDir, fileName);
      fs.writeFileSync(filePath, data);
      avatarUrl = `/uploads/avatars/${fileName}`;
    }

    await pool.query('UPDATE users SET avatar = ? WHERE id = ?', [avatarUrl, userId]);
    
    const fullUrl = avatarUrl.startsWith('http') ? avatarUrl : `http://localhost:${process.env.PORT || 5000}${avatarUrl}`;
    res.json({ message: 'Avatar updated successfully', avatar: fullUrl });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error uploading avatar' });
  }
};
