import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { verificationServices } from './verificationServices';

export const useOwnerVerificationStatus = () => {
  return useQuery({
    queryKey: ['ownerVerificationStatus'],
    queryFn: verificationServices.getOwnerVerificationStatus,
  });
};

export const useVerifyFace = () => {
  return useMutation({
    mutationFn: verificationServices.verifyFace,
  });
};

export const useSubmitOwnerVerification = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: verificationServices.submitOwnerVerification,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ownerVerificationStatus'] });
      queryClient.invalidateQueries({ queryKey: ['trustScore'] });
    },
  });
};

export const useTrustScore = (userId?: string) => {
  return useQuery({
    queryKey: ['trustScore', userId],
    queryFn: () => verificationServices.getTrustScore(userId),
  });
};
