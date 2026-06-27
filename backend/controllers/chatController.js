const pool = require('../db');

exports.getConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const isOwner = req.user.role === 'owner';
    
    // We join with the properties table to get property name/image
    // We join with the users table to get the OTHER user's name
    const [conversations] = await pool.query(
      `SELECT c.*, 
        p.name as property_name, 
        p.rent as property_rent,
        (SELECT image_url FROM property_images WHERE property_id = p.id AND is_primary = true LIMIT 1) as property_image,
        u.id as other_user_id,
        u.full_name as other_user_name,
        up.is_online as other_user_online,
        up.last_seen as other_user_last_seen
       FROM conversations c
       JOIN properties p ON c.property_id = p.id
       JOIN users u ON u.id = IF(c.tenant_id = ?, c.owner_id, c.tenant_id)
       LEFT JOIN user_presence up ON up.user_id = u.id
       WHERE c.tenant_id = ? OR c.owner_id = ?
       ORDER BY c.last_message_at IS NULL, c.last_message_at DESC`,
      [userId, userId, userId]
    );

    res.json(conversations);
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ message: 'Error fetching conversations' });
  }
};

exports.getMessages = async (req, res) => {
  try {
    const userId = req.user.id;
    const conversationId = req.params.id;

    // Verify ownership
    const [convs] = await pool.query(
      `SELECT * FROM conversations WHERE id = ? AND (tenant_id = ? OR owner_id = ?)`,
      [conversationId, userId, userId]
    );

    if (convs.length === 0) {
      return res.status(403).json({ message: 'Not authorized for this conversation' });
    }

    const [messages] = await pool.query(
      `SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC`,
      [conversationId]
    );

    res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Error fetching messages' });
  }
};

exports.createConversation = async (req, res) => {
  try {
    const userId = req.user.id;
    const { property_id } = req.body;

    // Get owner of the property
    const [props] = await pool.query(
      `SELECT owner_id FROM properties WHERE id = ?`,
      [property_id]
    );

    if (props.length === 0) {
      return res.status(404).json({ message: 'Property not found' });
    }

    const ownerId = props[0].owner_id;

    if (userId === ownerId) {
      return res.status(400).json({ message: 'Owners cannot start a conversation with themselves' });
    }

    // Check if conversation already exists
    const [existing] = await pool.query(
      `SELECT * FROM conversations WHERE tenant_id = ? AND owner_id = ? AND property_id = ?`,
      [userId, ownerId, property_id]
    );

    if (existing.length > 0) {
      return res.json(existing[0]);
    }

    // Create new
    const [result] = await pool.query(
      `INSERT INTO conversations (tenant_id, owner_id, property_id) VALUES (?, ?, ?)`,
      [userId, ownerId, property_id]
    );

    const [newConv] = await pool.query(`SELECT c.*, 
        p.name as property_name, 
        p.rent as property_rent,
        (SELECT image_url FROM property_images WHERE property_id = p.id AND is_primary = true LIMIT 1) as property_image,
        u.id as other_user_id,
        u.full_name as other_user_name,
        up.is_online as other_user_online,
        up.last_seen as other_user_last_seen
       FROM conversations c
       JOIN properties p ON c.property_id = p.id
       JOIN users u ON u.id = IF(c.tenant_id = ?, c.owner_id, c.tenant_id)
       LEFT JOIN user_presence up ON up.user_id = u.id
       WHERE c.id = ?`, [userId, result.insertId]);
    
    res.status(201).json(newConv[0]);
  } catch (error) {
    console.error('Error creating conversation:', error);
    res.status(500).json({ message: 'Error creating conversation' });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const userId = req.user.id;
    const { conversation_id, message, message_type = 'text' } = req.body;

    // Verify ownership
    const [convs] = await pool.query(
      `SELECT * FROM conversations WHERE id = ? AND (tenant_id = ? OR owner_id = ?)`,
      [conversation_id, userId, userId]
    );

    if (convs.length === 0) {
      return res.status(403).json({ message: 'Not authorized for this conversation' });
    }

    const [result] = await pool.query(
      `INSERT INTO messages (conversation_id, sender_id, message, message_type) VALUES (?, ?, ?, ?)`,
      [conversation_id, userId, message, message_type]
    );

    const isTenant = convs[0].tenant_id === userId;
    let updateQuery = `UPDATE conversations SET last_message = ?, last_message_at = CURRENT_TIMESTAMP`;
    if (isTenant) {
      updateQuery += `, unread_count_owner = unread_count_owner + 1`;
    } else {
      updateQuery += `, unread_count_tenant = unread_count_tenant + 1`;
    }
    updateQuery += ` WHERE id = ?`;
    await pool.query(updateQuery, [message, conversation_id]);

    const [newMsg] = await pool.query(`SELECT * FROM messages WHERE id = ?`, [result.insertId]);
    
    // Attempt to emit via socket
    try {
      const socketService = require('../services/socketService');
      const io = socketService.getIo();
      io.to(`conversation_${conversation_id}`).emit('receiveMessage', newMsg[0]);
    } catch (e) {
      // Ignored if socket not initialized
    }

    res.status(201).json(newMsg[0]);
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ message: 'Error sending message' });
  }
};
