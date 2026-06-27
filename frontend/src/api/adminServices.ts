import api from './axios';

export const adminServices = {
  getDashboardStats: async () => {
    const response = await api.get('/admin/dashboard-stats');
    return response.data;
  },
  getPendingVerifications: async () => {
    const response = await api.get('/admin/pending-verifications');
    return response.data;
  },
  updateVerificationStatus: async (id: string, status: 'Verified' | 'Rejected') => {
    const response = await api.put(`/admin/verifications/${id}/status`, { status });
    return response.data;
  },
  getOcrDetails: async (id: string) => {
    const response = await api.get(`/admin/verifications/${id}/ocr-details`);
    return response.data;
  }
};
