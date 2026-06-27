import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { userServices } from './userServices';

export const useProperties = () => {
  return useQuery({
    queryKey: ['user-properties'],
    queryFn: userServices.getProperties,
  });
};

export const usePropertyDetails = (id: string) => {
  return useQuery({
    queryKey: ['user-property', id],
    queryFn: () => userServices.getPropertyDetails(id),
    enabled: !!id,
  });
};

export const useWishlist = () => {
  return useQuery({
    queryKey: ['user-wishlist'],
    queryFn: userServices.getWishlist,
  });
};

export const useAddToWishlist = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: userServices.addToWishlist,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-wishlist'] });
    },
  });
};

export const useRemoveFromWishlist = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: userServices.removeFromWishlist,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-wishlist'] });
    },
  });
};

export const useAppointments = () => {
  return useQuery({
    queryKey: ['user-appointments'],
    queryFn: userServices.getAppointments,
    refetchInterval: 5000, // Auto-refresh every 5 seconds
  });
};

export const useBookAppointment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: userServices.bookAppointment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-appointments'] });
    },
  });
};

export const useCancelAppointment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: userServices.cancelAppointment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-appointments'] });
    },
  });
};

export const useRescheduleAppointment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: userServices.rescheduleAppointment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-appointments'] });
    },
  });
};

export const useNotifications = () => {
  return useQuery({
    queryKey: ['user-notifications'],
    queryFn: userServices.getNotifications,
  });
};

export const useMarkNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: userServices.markNotificationsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-notifications'] });
    },
  });
};

export const useProfile = () => {
  return useQuery({
    queryKey: ['user-profile'],
    queryFn: userServices.getProfile,
  });
};
