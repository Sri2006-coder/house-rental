const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const pool = require('../db');

let io;

const init = (server) => {
  io = new Server(server, {
    cors: {
      origin: '*', // Allow all origins for Expo dev
      methods: ['GET', 'POST']
    }
  });

  // Middleware for JWT validation
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error'));
    }
    jwt.verify(token, process.env.JWT_SECRET || 'secret_key', (err, decoded) => {
      if (err) return next(new Error('Authentication error'));
      socket.user = decoded;
      next();
    });
  });

  io.on('connection', async (socket) => {
    const userId = socket.user.id;
    console.log(`User connected: ${userId} (socket ${socket.id})`);

    // Update online status
    try {
      await pool.query(
        `INSERT INTO user_presence (user_id, is_online) VALUES (?, true) ON DUPLICATE KEY UPDATE is_online = true`,
        [userId]
      );
      // Broadcast online status to all
      io.emit('userOnline', { userId });
    } catch (e) {
      console.error('Error updating presence on connect:', e);
    }

    socket.on('joinConversation', ({ conversationId }) => {
      socket.join(`conversation_${conversationId}`);
      console.log(`User ${userId} joined conversation_${conversationId}`);
    });

    socket.on('leaveConversation', ({ conversationId }) => {
      socket.leave(`conversation_${conversationId}`);
    });

    socket.on('sendMessage', async ({ conversationId, message, messageType = 'text' }) => {
      try {
        // Insert message
        const [result] = await pool.query(
          `INSERT INTO messages (conversation_id, sender_id, message, message_type) VALUES (?, ?, ?, ?)`,
          [conversationId, userId, message, messageType]
        );
        const messageId = result.insertId;

        // Fetch the inserted message to emit
        const [rows] = await pool.query(
          `SELECT * FROM messages WHERE id = ?`,
          [messageId]
        );
        const newMsg = rows[0];

        // Fetch conversation to determine the other party and update last_message
        const [convRows] = await pool.query(
          `SELECT * FROM conversations WHERE id = ?`,
          [conversationId]
        );
        if (convRows.length > 0) {
          const conv = convRows[0];
          const isTenant = conv.tenant_id === userId;
          
          let updateQuery = `UPDATE conversations SET last_message = ?, last_message_at = CURRENT_TIMESTAMP`;
          const queryParams = [message];
          
          if (isTenant) {
            updateQuery += `, unread_count_owner = unread_count_owner + 1`;
          } else {
            updateQuery += `, unread_count_tenant = unread_count_tenant + 1`;
          }
          updateQuery += ` WHERE id = ?`;
          queryParams.push(conversationId);
          
          await pool.query(updateQuery, queryParams);
        }

        io.to(`conversation_${conversationId}`).emit('receiveMessage', newMsg);
      } catch (err) {
        console.error('Error sending message:', err);
      }
    });

    socket.on('typingStart', ({ conversationId }) => {
      socket.to(`conversation_${conversationId}`).emit('typingStart', { userId, conversationId });
    });

    socket.on('typingStop', ({ conversationId }) => {
      socket.to(`conversation_${conversationId}`).emit('typingStop', { userId, conversationId });
    });

    socket.on('markAsRead', async ({ conversationId }) => {
      try {
        // Mark all messages from the OTHER user as read
        await pool.query(
          `UPDATE messages SET is_read = true WHERE conversation_id = ? AND sender_id != ? AND is_read = false`,
          [conversationId, userId]
        );
        
        // Reset unread count
        const [convRows] = await pool.query(
          `SELECT * FROM conversations WHERE id = ?`,
          [conversationId]
        );
        if (convRows.length > 0) {
          const conv = convRows[0];
          if (conv.tenant_id === userId) {
            await pool.query(`UPDATE conversations SET unread_count_tenant = 0 WHERE id = ?`, [conversationId]);
          } else if (conv.owner_id === userId) {
            await pool.query(`UPDATE conversations SET unread_count_owner = 0 WHERE id = ?`, [conversationId]);
          }
        }
        
        io.to(`conversation_${conversationId}`).emit('messagesRead', { conversationId, readBy: userId });
      } catch (err) {
        console.error('Error marking as read:', err);
      }
    });

    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${userId} (socket ${socket.id})`);
      try {
        await pool.query(
          `UPDATE user_presence SET is_online = false WHERE user_id = ?`,
          [userId]
        );
        io.emit('userOffline', { userId });
      } catch (e) {
        console.error('Error updating presence on disconnect:', e);
      }
    });
  });
};

const getIo = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

module.exports = {
  init,
  getIo
};
