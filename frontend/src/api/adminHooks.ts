import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminServices } from './adminServices';

export const useAdminDashboardStats = () => {
  return useQuery({
    queryKey: ['adminDashboardStats'],
    queryFn: adminServices.getDashboardStats,
  });
};

export const usePendingVerifications = () => {
  return useQuery({
    queryKey: ['pendingVerifications'],
    queryFn: adminServices.getPendingVerifications,
  });
};

export const useUpdateVerificationStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'Verified' | 'Rejected' }) => 
      adminServices.updateVerificationStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingVerifications'] });
    },
  });
};
