import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { router } from 'expo-router';
import { useNotifications, useMarkNotificationsRead } from '../../src/api/userHooks';
import { Theme } from '../../src/owner_portal/constants/dashboardTheme';
import { Bell, ArrowLeft, CheckCircle2 } from 'lucide-react-native';

export default function NotificationsScreen() {
  const { data: notifications, isLoading } = useNotifications();
  const markAsRead = useMarkNotificationsRead();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Theme.colors.background }}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Theme.colors.background }}>
      <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 60 : 40, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: Theme.colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
            <ArrowLeft size={24} color={Theme.colors.textPrimary} />
          </TouchableOpacity>
          <Text style={{ fontFamily: Theme.typography.sans, fontSize: 20, fontWeight: '800', color: Theme.colors.textPrimary }}>Notifications</Text>
        </View>
        <TouchableOpacity onPress={() => markAsRead.mutate()} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <CheckCircle2 size={16} color={Theme.colors.primary} style={{ marginRight: 4 }} />
          <Text style={{ fontSize: 13, color: Theme.colors.primary, fontWeight: '600' }}>Mark all read</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1, padding: 20 }}>
        {notifications?.length === 0 ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 }}>
            <Bell size={48} color={Theme.colors.textMuted} style={{ marginBottom: 16 }} />
            <Text style={{ fontSize: 18, fontWeight: '700', color: Theme.colors.textPrimary }}>You're all caught up!</Text>
          </View>
        ) : (
          notifications?.map((notif: any) => (
            <View key={notif.id} style={{ backgroundColor: notif.is_read ? 'transparent' : '#FFFFFF', padding: 16, borderBottomWidth: 1, borderBottomColor: Theme.colors.border, flexDirection: 'row', alignItems: 'flex-start' }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: Theme.colors.cardBackground, justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
                <Bell size={20} color={Theme.colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: notif.is_read ? '600' : '700', color: Theme.colors.textPrimary, marginBottom: 4 }}>{notif.title}</Text>
                <Text style={{ fontSize: 13, color: Theme.colors.textSecondary, lineHeight: 18, marginBottom: 8 }}>{notif.description}</Text>
                <Text style={{ fontSize: 11, color: Theme.colors.textMuted }}>{new Date(notif.created_at).toLocaleString()}</Text>
              </View>
              {!notif.is_read && (
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: Theme.colors.primary, marginTop: 6 }} />
              )}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}
