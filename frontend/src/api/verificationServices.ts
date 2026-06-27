import api from './axios';

export const verificationServices = {
  submitOwnerVerification: async (data: any) => {
    // Forwarding to the actual /owner/verification/submit
    const response = await api.post('/owner/verification/submit', data);
    return response.data;
  },
  verifyFace: async (data: { aadhaar_base64: string; selfie_base64: string }) => {
    const response = await api.post('/owner/verification/verify-face', data);
    return response.data;
  },
  getOwnerVerificationStatus: async () => {
    const response = await api.get('/owner/verification/status');
    return response.data;
  },
  getTrustScore: async (userId?: string) => {
    const url = userId ? `/verification/trust-score/${userId}` : '/verification/trust-score';
    const response = await api.get(url);
    return response.data;
  }
};
