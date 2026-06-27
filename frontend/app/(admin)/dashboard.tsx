import React from 'react';
import { View, Text, ScrollView, Platform, ActivityIndicator } from 'react-native';
import { Theme } from '../../src/owner_portal/constants/dashboardTheme';
import { Shield, Users, Home, Calendar, AlertTriangle, FileText } from 'lucide-react-native';
import { useAdminDashboardStats } from '../../src/api/adminHooks';

export default function AdminDashboardScreen() {
  const { data: stats, isLoading } = useAdminDashboardStats();

  if (isLoading || !stats) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Theme.colors.background }}>
        <ActivityIndicator size="large" color={Theme.colors.danger} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Theme.colors.background }}>
      <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 60 : 40, backgroundColor: Theme.colors.danger, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
          <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
            <Shield size={28} color="#FFFFFF" />
          </View>
          <View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#FFFFFF' }}>Admin Portal</Text>
            <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>Platform Integrity & Overview</Text>
          </View>
        </View>
      </View>

      <ScrollView style={{ flex: 1, padding: 20 }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 16 }}>Platform Metrics</Text>
        
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <MetricCard title="Total Users" value={stats.total_users} icon={Users} color={Theme.colors.primary} />
          <MetricCard title="Verified Owners" value={stats.verified_owners} icon={Users} color={Theme.colors.success} />
          <MetricCard title="Properties" value={stats.total_properties} icon={Home} color={Theme.colors.warning} />
          <MetricCard title="Appointments" value={stats.total_appointments} icon={Calendar} color="#9C27B0" />
        </View>

        <Text style={{ fontSize: 18, fontWeight: '700', color: Theme.colors.textPrimary, marginTop: 24, marginBottom: 16 }}>Attention Required</Text>
        
        {/* Pending Verifications */}
        <View style={{ backgroundColor: '#FFFFFF', padding: 20, borderRadius: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: Theme.colors.lightBlue, justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
            <Shield size={24} color={Theme.colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary }}>Pending Verifications</Text>
            <Text style={{ fontSize: 14, color: Theme.colors.textSecondary }}>Owners waiting for approval</Text>
          </View>
          <Text style={{ fontSize: 24, fontWeight: '800', color: Theme.colors.primary }}>{stats.pending_verifications}</Text>
        </View>

        {/* Rejected Owners */}
        <View style={{ backgroundColor: '#FFFFFF', padding: 20, borderRadius: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(239, 68, 68, 0.1)', justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
            <Users size={24} color={Theme.colors.danger} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary }}>Rejected Owners</Text>
            <Text style={{ fontSize: 14, color: Theme.colors.textSecondary }}>Owners who failed verification</Text>
          </View>
          <Text style={{ fontSize: 24, fontWeight: '800', color: Theme.colors.danger }}>{stats.rejected_owners || 0}</Text>
        </View>

        {/* Invalid Documents */}
        <View style={{ backgroundColor: '#FFFFFF', padding: 20, borderRadius: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255, 152, 0, 0.1)', justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
            <FileText size={24} color={Theme.colors.warning} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary }}>Invalid Documents</Text>
            <Text style={{ fontSize: 14, color: Theme.colors.textSecondary }}>Submissions rejected due to invalid layout</Text>
          </View>
          <Text style={{ fontSize: 24, fontWeight: '800', color: Theme.colors.warning }}>{stats.invalid_documents || 0}</Text>
        </View>

        {/* Fraud Alerts */}
        <View style={{ backgroundColor: '#FFFFFF', padding: 20, borderRadius: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 40, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(239, 68, 68, 0.1)', justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
            <AlertTriangle size={24} color={Theme.colors.danger} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary }}>Fraud Alerts</Text>
            <Text style={{ fontSize: 14, color: Theme.colors.textSecondary }}>Suspicious activity detected</Text>
          </View>
          <Text style={{ fontSize: 24, fontWeight: '800', color: Theme.colors.danger }}>{stats.fraud_alerts}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

function MetricCard({ title, value, icon: Icon, color }: any) {
  return (
    <View style={{ width: '48%', backgroundColor: '#FFFFFF', padding: 16, borderRadius: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 }}>
      <Icon size={24} color={color} style={{ marginBottom: 12 }} />
      <Text style={{ fontSize: 24, fontWeight: '800', color: Theme.colors.textPrimary, marginBottom: 4 }}>{value}</Text>
      <Text style={{ fontSize: 13, color: Theme.colors.textSecondary, fontWeight: '600' }}>{title}</Text>
    </View>
  );
}
