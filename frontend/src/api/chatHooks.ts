import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { chatServices } from './chatServices';

export const useConversations = () => {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: chatServices.getConversations,
  });
};

export const useMessages = (conversationId: string | number) => {
  return useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => chatServices.getMessages(conversationId),
    enabled: !!conversationId,
  });
};

export const useCreateConversation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: chatServices.createConversation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
};

export const useSendMessageRest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ conversationId, message, messageType }: { conversationId: string | number, message: string, messageType?: string }) => 
      chatServices.sendMessageRest(conversationId, message, messageType),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['messages', variables.conversationId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
};
