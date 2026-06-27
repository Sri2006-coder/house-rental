import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reviewServices } from './reviewServices';

export const usePropertyReviews = (propertyId: string) => {
  return useQuery({
    queryKey: ['propertyReviews', propertyId],
    queryFn: () => reviewServices.getPropertyReviews(propertyId),
    enabled: !!propertyId
  });
};

export const useOwnerReviews = () => {
  return useQuery({
    queryKey: ['ownerReviews'],
    queryFn: () => reviewServices.getOwnerReviews()
  });
};

export const useReviewEligibility = (propertyId: string) => {
  return useQuery({
    queryKey: ['reviewEligibility', propertyId],
    queryFn: () => reviewServices.getReviewEligibility(propertyId),
    enabled: !!propertyId,
    retry: false
  });
};

export const useSubmitReview = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reviewServices.submitReview,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['propertyReviews', variables.property_id] });
      queryClient.invalidateQueries({ queryKey: ['reviewEligibility', variables.property_id] });
      queryClient.invalidateQueries({ queryKey: ['trustScore'] });
    },
  });
};
