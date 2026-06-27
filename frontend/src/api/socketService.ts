import { io, Socket } from 'socket.io-client';
import { storage } from '../utils/storage';

const SOCKET_URL = 'http://localhost:5000';

class SocketService {
  private socket: Socket | null = null;
  private currentUserId: number | null = null;

  async connect(token?: string) {
    if (this.socket?.connected) return;

    let authToken = token;
    if (!authToken) {
      authToken = await storage.getItem('userToken') || await storage.getItem('token') || undefined;
    }

    if (!authToken) {
      console.warn('Socket connect failed: No token available');
      return;
    }

    this.socket = io(SOCKET_URL, {
      auth: {
        token: authToken
      }
    });

    this.socket.on('connect', () => {
      console.log('Socket connected');
    });

    this.socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    this.socket.on('connect_error', (err) => {
      console.error('Socket connect_error', err.message);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  joinConversation(conversationId: string | number) {
    if (this.socket) {
      this.socket.emit('joinConversation', { conversationId });
    }
  }

  leaveConversation(conversationId: string | number) {
    if (this.socket) {
      this.socket.emit('leaveConversation', { conversationId });
    }
  }

  sendMessage(conversationId: string | number, message: string, messageType = 'text') {
    if (this.socket) {
      this.socket.emit('sendMessage', { conversationId, message, messageType });
    }
  }

  markAsRead(conversationId: string | number) {
    if (this.socket) {
      this.socket.emit('markAsRead', { conversationId });
    }
  }

  emitTypingStart(conversationId: string | number) {
    if (this.socket) {
      this.socket.emit('typingStart', { conversationId });
    }
  }

  emitTypingStop(conversationId: string | number) {
    if (this.socket) {
      this.socket.emit('typingStop', { conversationId });
    }
  }

  onReceiveMessage(callback: (msg: any) => void) {
    if (this.socket) {
      this.socket.on('receiveMessage', callback);
    }
  }

  offReceiveMessage(callback: (msg: any) => void) {
    if (this.socket) {
      this.socket.off('receiveMessage', callback);
    }
  }

  onTypingStart(callback: (data: any) => void) {
    if (this.socket) this.socket.on('typingStart', callback);
  }
  offTypingStart(callback: (data: any) => void) {
    if (this.socket) this.socket.off('typingStart', callback);
  }

  onTypingStop(callback: (data: any) => void) {
    if (this.socket) this.socket.on('typingStop', callback);
  }
  offTypingStop(callback: (data: any) => void) {
    if (this.socket) this.socket.off('typingStop', callback);
  }

  onMessagesRead(callback: (data: any) => void) {
    if (this.socket) this.socket.on('messagesRead', callback);
  }
  offMessagesRead(callback: (data: any) => void) {
    if (this.socket) this.socket.off('messagesRead', callback);
  }

  onUserOnline(callback: (data: any) => void) {
    if (this.socket) this.socket.on('userOnline', callback);
  }
  offUserOnline(callback: (data: any) => void) {
    if (this.socket) this.socket.off('userOnline', callback);
  }

  onUserOffline(callback: (data: any) => void) {
    if (this.socket) this.socket.on('userOffline', callback);
  }
  offUserOffline(callback: (data: any) => void) {
    if (this.socket) this.socket.off('userOffline', callback);
  }
}

export const socketService = new SocketService();
