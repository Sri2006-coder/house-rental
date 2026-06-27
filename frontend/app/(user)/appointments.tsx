import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { router } from 'expo-router';
import { useAppointments, useCancelAppointment } from '../../src/api/userHooks';
import { Theme } from '../../src/owner_portal/constants/dashboardTheme';
import { Calendar, Clock, MapPin } from 'lucide-react-native';

export default function Appointments() {
  const { data: appointments, isLoading } = useAppointments();
  const cancelMutation = useCancelAppointment();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Theme.colors.background }}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Theme.colors.background }}>
      <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 60 : 40, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: Theme.colors.border }}>
        <Text style={{ fontFamily: Theme.typography.sans, fontSize: 24, fontWeight: '800', color: Theme.colors.textPrimary }}>Your Visits</Text>
        <Text style={{ fontFamily: Theme.typography.sans, fontSize: 14, color: Theme.colors.textSecondary, marginTop: 4 }}>Manage your scheduled property tours</Text>
      </View>

      <ScrollView style={{ flex: 1, padding: 20 }}>
        {appointments?.length === 0 ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 }}>
            <Calendar size={48} color={Theme.colors.textMuted} style={{ marginBottom: 16 }} />
            <Text style={{ fontSize: 18, fontWeight: '700', color: Theme.colors.textPrimary }}>No visits scheduled</Text>
          </View>
        ) : (
          appointments?.map((appt: any) => (
            <View key={appt.id} style={{ backgroundColor: '#FFFFFF', borderRadius: 20, marginBottom: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <View style={{ flex: 1, marginRight: 16 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 4 }} numberOfLines={1}>{appt.property_name}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <MapPin size={14} color={Theme.colors.textMuted} style={{ marginRight: 4 }} />
                    <Text style={{ fontSize: 13, color: Theme.colors.textSecondary }} numberOfLines={1}>{appt.location}</Text>
                  </View>
                </View>
                <StatusBadge status={appt.status} />
              </View>

              <View style={{ flexDirection: 'row', backgroundColor: Theme.colors.cardBackground, padding: 12, borderRadius: 12, marginBottom: 16 }}>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                  <Calendar size={16} color={Theme.colors.primary} style={{ marginRight: 8 }} />
                  <Text style={{ fontSize: 14, fontWeight: '600', color: Theme.colors.textPrimary }}>{new Date(appt.appointment_date).toLocaleDateString()}</Text>
                </View>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                  <Clock size={16} color={Theme.colors.primary} style={{ marginRight: 8 }} />
                  <Text style={{ fontSize: 14, fontWeight: '600', color: Theme.colors.textPrimary }}>{appt.appointment_time}</Text>
                </View>
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: Theme.colors.border, paddingTop: 16 }}>
                <Text style={{ fontSize: 13, color: Theme.colors.textSecondary }}>Owner: <Text style={{ fontWeight: '600', color: Theme.colors.textPrimary }}>{appt.owner_name}</Text></Text>
                {appt.status === 'Pending' && (
                  <TouchableOpacity 
                    onPress={() => cancelMutation.mutate(appt.id)}
                    style={{ backgroundColor: Theme.colors.lightDanger, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '700', color: Theme.colors.danger }}>
                      {cancelMutation.isPending ? '...' : 'Cancel'}
                    </Text>
                  </TouchableOpacity>
                )}
                {appt.status === 'Approved' && (
                  <TouchableOpacity 
                    onPress={() => router.push(`/(user)/appointments/${appt.id}/review?propertyId=${appt.property_id}&ownerId=${appt.owner_id}`)}
                    style={{ backgroundColor: Theme.colors.lightBlue, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '700', color: Theme.colors.primary }}>
                      Submit Review
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

function StatusBadge({ status }: { status: string }) {
  let bg = Theme.colors.border;
  let text = Theme.colors.textSecondary;
  
  if (status === 'Upcoming' || status === 'Approved') {
    bg = Theme.colors.lightSuccess;
    text = Theme.colors.success;
  } else if (status === 'Pending') {
    bg = Theme.colors.lightWarning;
    text = '#B45309';
  } else if (status === 'Cancelled' || status === 'Rejected') {
    bg = Theme.colors.lightDanger;
    text = Theme.colors.danger;
  }

  return (
    <View style={{ backgroundColor: bg, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 }}>
      <Text style={{ fontSize: 11, fontWeight: '700', color: text, textTransform: 'uppercase' }}>{status}</Text>
    </View>
  );
}
