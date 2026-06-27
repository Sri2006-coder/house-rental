import api from './axios';

export const chatServices = {
  getConversations: async () => {
    const response = await api.get('/chat/conversations');
    return response.data;
  },

  getMessages: async (conversationId: string | number) => {
    const response = await api.get(`/chat/conversations/${conversationId}/messages`);
    return response.data;
  },

  createConversation: async (propertyId: string | number) => {
    const response = await api.post('/chat/conversations', { property_id: propertyId });
    return response.data;
  },

  sendMessageRest: async (conversationId: string | number, message: string, messageType = 'text') => {
    const response = await api.post('/chat/messages', { conversation_id: conversationId, message, message_type: messageType });
    return response.data;
  }
};
