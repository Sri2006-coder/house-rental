import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { router } from 'expo-router';
import { Theme } from '../../src/owner_portal/constants/dashboardTheme';
import { ArrowLeft } from 'lucide-react-native';

export default function VerificationStatusScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: Theme.colors.background }}>
      <View style={{ paddingTop: Platform.OS === 'ios' ? 60 : 40, paddingBottom: 20, paddingHorizontal: 20, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: Theme.colors.border, flexDirection: 'row', alignItems: 'center' }}>
        <TouchableOpacity onPress={() => router.back()} style={{ width: 40, height: 40, justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
          <ArrowLeft color={Theme.colors.textPrimary} size={24} />
        </TouchableOpacity>
        <Text style={{ fontSize: 20, fontWeight: '700', color: Theme.colors.textPrimary }}>Verification Status</Text>
      </View>
      <ScrollView style={{ flex: 1, padding: 20 }}>
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 20, padding: 30, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 }}>
          <Text style={{ fontSize: 24, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 12, textAlign: 'center' }}>Verification Status</Text>
          <Text style={{ fontSize: 16, color: Theme.colors.textSecondary, textAlign: 'center', lineHeight: 24 }}>This feature is currently under development. Here you will be able to upload documents and complete KYC verification.</Text>
        </View>
      </ScrollView>
    </View>
  );
}
