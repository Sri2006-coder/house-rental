import React, { useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Platform, ActivityIndicator } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Theme } from '../../../src/owner_portal/constants/dashboardTheme';
import { ArrowLeft, MessageSquare } from 'lucide-react-native';
import { useConversations } from '../../../src/api/chatHooks';
import { useQueryClient } from '@tanstack/react-query';

export default function ChatListScreen() {
  const { data: conversations = [], isLoading } = useConversations();
  const queryClient = useQueryClient();

  useFocusEffect(
    React.useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    }, [])
  );

  return (
    <View style={{ flex: 1, backgroundColor: Theme.colors.background }}>
      <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 60 : 40, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: Theme.colors.border, flexDirection: 'row', alignItems: 'center' }}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
          <ArrowLeft size={24} color={Theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={{ fontFamily: Theme.typography.sans, fontSize: 20, fontWeight: '800', color: Theme.colors.textPrimary }}>Messages</Text>
      </View>

      {isLoading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={Theme.colors.primary} />
        </View>
      ) : (
        <ScrollView style={{ flex: 1, padding: 20 }}>
          {conversations.map((conv: any) => (
            <TouchableOpacity 
              key={conv.id}
              onPress={() => router.push(`/(user)/chat/${conv.id}`)}
              style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', padding: 16, borderRadius: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1 }}
            >
              <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: Theme.colors.cardBackground, justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
                <MessageSquare size={24} color={Theme.colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 4 }}>{conv.other_user_name}</Text>
                <Text style={{ fontSize: 12, color: Theme.colors.primary, marginBottom: 4 }}>{conv.property_name}</Text>
                <Text style={{ fontSize: 14, color: Theme.colors.textSecondary }} numberOfLines={1}>{conv.last_message || 'Start a conversation'}</Text>
              </View>
              {conv.unread_count_tenant > 0 && (
                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: Theme.colors.primary, justifyContent: 'center', alignItems: 'center' }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' }}>{conv.unread_count_tenant}</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
          {conversations.length === 0 && (
            <View style={{ alignItems: 'center', marginTop: 40 }}>
              <Text style={{ color: Theme.colors.textSecondary }}>No active conversations.</Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}
