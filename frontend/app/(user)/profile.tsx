import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Platform, Alert } from 'react-native';
import { router } from 'expo-router';
import { storage } from '../../src/utils/storage';
import { useProfile } from '../../src/api/userHooks';
import { Theme } from '../../src/owner_portal/constants/dashboardTheme';
import { User, ShieldCheck, LogOut, Settings, Bell, ChevronRight, HelpCircle } from 'lucide-react-native';

export default function ProfileScreen() {
  const { data: profile, isLoading } = useProfile();

  const handleLogout = async () => {
    await storage.removeItem('userToken');
    router.replace('/(auth)/login');
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Theme.colors.background }}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: Theme.colors.background }}>
      <View style={{ padding: 24, paddingTop: Platform.OS === 'ios' ? 60 : 40, backgroundColor: Theme.colors.primary, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, alignItems: 'center', paddingBottom: 40 }}>
        <View style={{ width: 100, height: 100, borderRadius: 50, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginBottom: 16 }}>
          <Text style={{ fontSize: 40, color: '#FFFFFF', fontWeight: 'bold' }}>{profile?.name?.charAt(0) || 'T'}</Text>
        </View>
        <Text style={{ fontFamily: Theme.typography.sans, fontSize: 24, fontWeight: '700', color: '#FFFFFF', marginBottom: 4 }}>{profile?.name || 'Tenant Name'}</Text>
        <Text style={{ fontFamily: Theme.typography.sans, fontSize: 14, color: 'rgba(255, 255, 255, 0.8)' }}>{profile?.email}</Text>
        
        {profile?.isVerified && (
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginTop: 12 }}>
            <ShieldCheck size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>Identity Verified</Text>
          </View>
        )}
      </View>

      <View style={{ padding: 20, marginTop: -20 }}>
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3, marginBottom: 24 }}>
          <Text style={{ fontFamily: Theme.typography.sans, fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 16 }}>Account Settings</Text>
          
          <MenuButton icon={User} label="Personal Information" onPress={() => router.push('/(user)/personal-information')} />
          <MenuButton icon={ShieldCheck} label="Verification Status" onPress={() => router.push('/(user)/verification-status')} />
          <MenuButton icon={Bell} label="Notifications" onPress={() => router.push('/(user)/notifications')} />
          <MenuButton icon={Settings} label="Preferences" onPress={() => router.push('/(user)/preferences')} />
        </View>

        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3, marginBottom: 24 }}>
          <Text style={{ fontFamily: Theme.typography.sans, fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 16 }}>Support & About</Text>
          
          <MenuButton icon={HelpCircle} label="Help Center" onPress={() => Alert.alert("Coming Soon", "The Help Center is under development.")} />
          <MenuButton icon={ShieldCheck} label="Privacy Policy" onPress={() => Alert.alert("Coming Soon", "The Privacy Policy is under development.")} />
        </View>

        <TouchableOpacity onPress={handleLogout} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Theme.colors.lightDanger, padding: 16, borderRadius: 16, marginBottom: 40 }}>
          <LogOut size={20} color={Theme.colors.danger} style={{ marginRight: 8 }} />
          <Text style={{ fontSize: 16, fontWeight: '700', color: Theme.colors.danger }}>Log Out</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function MenuButton({ icon: Icon, label, onPress }: any) {
  return (
    <TouchableOpacity onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Theme.colors.border }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: Theme.colors.cardBackground, justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
        <Icon size={20} color={Theme.colors.primary} />
      </View>
      <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: Theme.colors.textPrimary }}>{label}</Text>
      <ChevronRight size={20} color={Theme.colors.textMuted} />
    </TouchableOpacity>
  );
}
