import api from './axios';

export const userServices = {
  getProperties: async () => {
    const response = await api.get('/user/properties');
    return response.data;
  },
  
  getPropertyDetails: async (id: string) => {
    const response = await api.get(`/user/properties/${id}`);
    return response.data;
  },

  getWishlist: async () => {
    const response = await api.get('/user/wishlist');
    return response.data;
  },

  addToWishlist: async (propertyId: string) => {
    const response = await api.post('/user/wishlist', { property_id: propertyId });
    return response.data;
  },

  removeFromWishlist: async (propertyId: string) => {
    const response = await api.delete(`/user/wishlist/${propertyId}`);
    return response.data;
  },

  getAppointments: async () => {
    const response = await api.get('/appointments/user');
    return response.data;
  },

  bookAppointment: async (data: { property_id: string, owner_id: string, appointment_date: string, appointment_time: string }) => {
    const response = await api.post('/appointments/request', data);
    return response.data;
  },

  cancelAppointment: async (id: string) => {
    const response = await api.put(`/appointments/${id}/cancel`);
    return response.data;
  },

  rescheduleAppointment: async (data: { id: string, rescheduled_date: string, rescheduled_time: string }) => {
    const response = await api.put(`/appointments/${data.id}/reschedule`, data);
    return response.data;
  },

  getNotifications: async () => {
    const response = await api.get('/user/notifications');
    return response.data;
  },

  markNotificationsRead: async () => {
    const response = await api.put('/user/notifications/mark-read');
    return response.data;
  },

  getProfile: async () => {
    const response = await api.get('/user/profile');
    return response.data;
  }
};
