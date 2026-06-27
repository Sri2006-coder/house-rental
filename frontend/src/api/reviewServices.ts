import api from './axios';

export const reviewServices = {
  getReviewEligibility: async (propertyId: string) => {
    const response = await api.get(`/reviews/eligibility/${propertyId}`);
    return response.data;
  },
  submitReview: async (data: {
    property_id: string;
    appointment_id: string;
    rating: number;
    comment: string;
  }) => {
    const response = await api.post('/reviews', data);
    return response.data;
  },
  getPropertyReviews: async (propertyId: string) => {
    const response = await api.get(`/reviews/property/${propertyId}`);
    return response.data;
  },
  getOwnerReviews: async () => {
    const response = await api.get('/reviews/owner');
    return response.data;
  }
};
