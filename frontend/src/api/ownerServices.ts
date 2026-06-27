import api from './axios';

export const ownerServices = {
  getProperties: async () => {
    const response = await api.get('/owner/properties');
    return response.data;
  },
  
  addProperty: async (data: any) => {
    const response = await api.post('/owner/properties', data);
    return response.data;
  },

  updatePropertyStatus: async (id: string, status: string) => {
    const response = await api.put(`/owner/properties/${id}/status`, { status });
    return response.data;
  },

  deleteProperty: async (id: string) => {
    const response = await api.delete(`/owner/properties/${id}`);
    return response.data;
  },

  getAppointments: async () => {
    const response = await api.get('/appointments/owner');
    return response.data;
  },

  approveAppointment: async (id: string) => {
    const response = await api.put(`/appointments/${id}/approve`);
    return response.data;
  },

  rejectAppointment: async (id: string) => {
    const response = await api.put(`/appointments/${id}/reject`);
    return response.data;
  },

  completeAppointment: async (id: string) => {
    const response = await api.put(`/appointments/${id}/complete`);
    return response.data;
  },

  rescheduleAppointment: async (data: { id: string, rescheduled_date: string, rescheduled_time: string }) => {
    const response = await api.put(`/appointments/${data.id}/reschedule`, data);
    return response.data;
  },

  getNotifications: async () => {
    const response = await api.get('/owner/notifications');
    return response.data;
  },

  markNotificationsRead: async () => {
    const response = await api.put('/owner/notifications/mark-read');
    return response.data;
  },

  getReviews: async () => {
    const response = await api.get('/owner/reviews');
    return response.data;
  },

  replyToReview: async (id: string, reply: string) => {
    const response = await api.post(`/owner/reviews/${id}/reply`, { reply });
    return response.data;
  },

  getAnalytics: async () => {
    const response = await api.get('/owner/analytics');
    return response.data;
  },

  getProfile: async () => {
    const response = await api.get('/owner/profile');
    return response.data;
  },

  uploadAvatar: async (base64Image: string) => {
    const response = await api.post('/owner/avatar', { avatar: base64Image });
    return response.data;
  },

  getVerificationStatus: async () => {
    const response = await api.get('/owner/verification/status');
    return response.data;
  },

  submitVerification: async (data: { pan_base64: string, aadhaar_base64: string, property_base64: string }) => {
    const response = await api.post('/owner/verification/submit', data);
    return response.data;
  }
};
