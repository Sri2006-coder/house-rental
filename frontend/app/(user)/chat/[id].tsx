import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Platform, KeyboardAvoidingView, Image, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Theme } from '../../../src/owner_portal/constants/dashboardTheme';
import { ArrowLeft, Send, Paperclip, Check, CheckCheck } from 'lucide-react-native';
import { useMessages, useSendMessageRest, useConversations } from '../../../src/api/chatHooks';
import { socketService } from '../../../src/api/socketService';
import { useQueryClient } from '@tanstack/react-query';
import { useProfile } from '../../../src/api/userHooks';
import { storage } from '../../../src/utils/storage';

export default function ChatDetailsScreen() {
  const { id } = useLocalSearchParams();
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  
  // Find conversation metadata for header
  const { data: conversations } = useConversations();
  const conversation = conversations?.find((c: any) => c.id.toString() === id);

  const { data: messages = [], isLoading } = useMessages(id as string);
  const { mutateAsync: sendMessageRest } = useSendMessageRest();

  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const connectSocket = async () => {
      const token = await storage.getItem('token');
      await socketService.connect(token || undefined);
      socketService.joinConversation(id as string);
      
      socketService.onReceiveMessage((newMsg) => {
        queryClient.setQueryData(['messages', id], (old: any) => {
          if (!old) return [newMsg];
          if (old.find((m: any) => m.id === newMsg.id)) return old;
          return [...old, newMsg];
        });
        if (newMsg.sender_id !== profile?.id) {
          socketService.markAsRead(id as string);
        }
      });

      socketService.onTypingStart((data) => {
        if (data.conversationId === id && data.userId !== profile?.id) setOtherUserTyping(true);
      });

      socketService.onTypingStop((data) => {
        if (data.conversationId === id && data.userId !== profile?.id) setOtherUserTyping(false);
      });

      socketService.onMessagesRead((data) => {
        if (data.conversationId === id) {
          queryClient.invalidateQueries({ queryKey: ['messages', id] });
        }
      });
      
      // Mark as read immediately on open
      socketService.markAsRead(id as string);
    };

    connectSocket();

    return () => {
      socketService.leaveConversation(id as string);
      socketService.offReceiveMessage(() => {});
      socketService.offTypingStart(() => {});
      socketService.offTypingStop(() => {});
      socketService.offMessagesRead(() => {});
    };
  }, [id, profile?.id]);

  const handleTextChange = (text: string) => {
    setInputText(text);
    if (!isTyping) {
      setIsTyping(true);
      socketService.emitTypingStart(id as string);
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socketService.emitTypingStop(id as string);
    }, 2000);
  };

  const sendMessage = async () => {
    if (!inputText.trim()) return;
    const text = inputText.trim();
    setInputText('');
    
    // Clear typing
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    setIsTyping(false);
    socketService.emitTypingStop(id as string);

    try {
      await sendMessageRest({ conversationId: id as string, message: text });
      scrollViewRef.current?.scrollToEnd({ animated: true });
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: Theme.colors.background }}>
      {/* Header */}
      <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 60 : 40, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: Theme.colors.border, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
            <ArrowLeft size={24} color={Theme.colors.textPrimary} />
          </TouchableOpacity>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: Theme.colors.lightBlue, justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
            <Text style={{ fontSize: 18, color: Theme.colors.primary, fontWeight: 'bold' }}>
              {conversation?.other_user_name?.charAt(0) || 'O'}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: Theme.typography.sans, fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary }}>
              {conversation?.other_user_name || 'Owner'}
            </Text>
            {conversation?.other_user_online ? (
              <Text style={{ fontSize: 12, color: Theme.colors.success, fontWeight: '600' }}>Online</Text>
            ) : (
              <Text style={{ fontSize: 12, color: Theme.colors.textMuted }}>
                Last seen {conversation?.other_user_last_seen ? new Date(conversation.other_user_last_seen).toLocaleDateString() : 'recently'}
              </Text>
            )}
          </View>
        </View>

        {/* Property Context */}
        {conversation && (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16, backgroundColor: Theme.colors.cardBackground, padding: 8, borderRadius: 12 }}>
            <Image 
              source={{ uri: conversation.property_image || 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=400&q=80' }} 
              style={{ width: 40, height: 40, borderRadius: 8, marginRight: 12 }} 
            />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: Theme.colors.textPrimary }} numberOfLines={1}>{conversation.property_name}</Text>
              <Text style={{ fontSize: 12, color: Theme.colors.primary, fontWeight: '600' }}>${conversation.property_rent} / mo</Text>
            </View>
          </View>
        )}
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {isLoading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" color={Theme.colors.primary} />
          </View>
        ) : (
          <ScrollView 
            ref={scrollViewRef}
            style={{ flex: 1, padding: 20 }}
            onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
          >
            {messages.map((msg: any) => {
              const isUser = msg.sender_id === profile?.id;
              const timeString = new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              return (
                <View key={msg.id} style={{ alignSelf: isUser ? 'flex-end' : 'flex-start', maxWidth: '80%', marginBottom: 16 }}>
                  <View style={{ backgroundColor: isUser ? Theme.colors.primary : '#FFFFFF', padding: 16, borderRadius: 20, borderBottomRightRadius: isUser ? 4 : 20, borderBottomLeftRadius: isUser ? 20 : 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1 }}>
                    {msg.message_type === 'image' || msg.message_type === 'document' ? (
                      <Text style={{ fontSize: 13, color: isUser ? 'rgba(255,255,255,0.8)' : Theme.colors.textMuted, fontStyle: 'italic', marginBottom: 4 }}>
                        [{msg.message_type} attachment]
                      </Text>
                    ) : null}
                    <Text style={{ fontSize: 15, color: isUser ? '#FFFFFF' : Theme.colors.textPrimary, lineHeight: 22 }}>{msg.message}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: isUser ? 'flex-end' : 'flex-start', marginTop: 4, paddingHorizontal: 4 }}>
                    <Text style={{ fontSize: 11, color: Theme.colors.textMuted, marginRight: 4 }}>{timeString}</Text>
                    {isUser && (
                      msg.is_read ? <CheckCheck size={12} color={Theme.colors.primary} /> : <Check size={12} color={Theme.colors.textMuted} />
                    )}
                  </View>
                </View>
              );
            })}
            
            {otherUserTyping && (
              <View style={{ alignSelf: 'flex-start', backgroundColor: '#FFFFFF', padding: 12, borderRadius: 20, borderBottomLeftRadius: 4, marginBottom: 16 }}>
                <Text style={{ fontSize: 12, color: Theme.colors.textMuted, fontStyle: 'italic' }}>typing...</Text>
              </View>
            )}
          </ScrollView>
        )}

        <View style={{ padding: 16, paddingBottom: Platform.OS === 'ios' ? 34 : 16, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: Theme.colors.border, flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity style={{ padding: 8, marginRight: 8 }}>
            <Paperclip size={20} color={Theme.colors.textSecondary} />
          </TouchableOpacity>
          <TextInput 
            value={inputText}
            onChangeText={handleTextChange}
            placeholder="Type a message..."
            placeholderTextColor={Theme.colors.textMuted}
            style={{ flex: 1, backgroundColor: Theme.colors.cardBackground, borderRadius: 24, paddingHorizontal: 20, paddingVertical: 12, fontSize: 15, color: Theme.colors.textPrimary, marginRight: 12, ...Platform.select({ web: { outlineStyle: 'none' } as any }) }}
          />
          <TouchableOpacity onPress={sendMessage} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: Theme.colors.primary, justifyContent: 'center', alignItems: 'center' }}>
            <Send size={20} color="#FFFFFF" style={{ marginLeft: 4 }} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
