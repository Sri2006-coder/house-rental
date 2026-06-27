import React from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, Image, Platform } from 'react-native';
import { router } from 'expo-router';
import { useProfile, useProperties } from '../../src/api/userHooks';
import { Theme } from '../../src/owner_portal/constants/dashboardTheme';
import { Search, Heart, Calendar, MessageCircle, MapPin, ShieldCheck, Bell } from 'lucide-react-native';

export default function UserDashboard() {
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { data: properties, isLoading: propertiesLoading } = useProperties();

  if (profileLoading || propertiesLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Theme.colors.background }}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
      </View>
    );
  }

  const recommended = properties?.slice(0, 3) || [];
  const recent = properties?.slice(3, 6) || [];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: Theme.colors.background }}>
      {/* Header Banner */}
      <View style={{ padding: 24, paddingTop: Platform.OS === 'ios' ? 60 : 40, backgroundColor: Theme.colors.primary, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <View>
            <Text style={{ fontFamily: Theme.typography.sans, fontSize: 14, color: 'rgba(255, 255, 255, 0.8)' }}>Welcome back,</Text>
            <Text style={{ fontFamily: Theme.typography.sans, fontSize: 24, fontWeight: '700', color: '#FFFFFF' }}>{profile?.name || 'Tenant'}</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(user)/profile')} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>
            {profile?.avatar ? (
              <Image source={{ uri: profile.avatar }} style={{ width: '100%', height: '100%' }} />
            ) : (
              <Text style={{ fontSize: 18, color: '#FFFFFF', fontWeight: 'bold' }}>{profile?.name?.charAt(0) || 'T'}</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Trust Score & Verification Card */}
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 24, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 5, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, borderWidth: 4, borderColor: Theme.colors.success, justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: Theme.colors.success }}>{profile?.trustScore || 85}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: Theme.typography.sans, fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary }}>Tenant Trust Score</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <ShieldCheck size={14} color={Theme.colors.success} style={{ marginRight: 4 }} />
              <Text style={{ fontFamily: Theme.typography.sans, fontSize: 12, color: Theme.colors.success, fontWeight: '600' }}>Identity Verified</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={{ padding: 20 }}>
        {/* Stats Row */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24, marginTop: -10 }}>
          <View style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginRight: 8, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 }}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: Theme.colors.primary }}>{profile?.savedPropertiesCount || 0}</Text>
            <Text style={{ fontSize: 12, color: Theme.colors.textSecondary, fontWeight: '600', marginTop: 4 }}>Saved Homes</Text>
          </View>
          <View style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginLeft: 8, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 }}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: Theme.colors.primary }}>{profile?.appointmentsCount || 0}</Text>
            <Text style={{ fontSize: 12, color: Theme.colors.textSecondary, fontWeight: '600', marginTop: 4 }}>Upcoming Visits</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <Text style={{ fontFamily: Theme.typography.sans, fontSize: 18, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 16 }}>Quick Actions</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 24 }}>
          <ActionBtn icon={Search} label="Search" color="#2563EB" onPress={() => router.push('/(user)/search')} />
          <ActionBtn icon={Heart} label="Saved" color="#EC4899" onPress={() => router.push('/(user)/saved-properties')} />
          <ActionBtn icon={Calendar} label="Visits" color="#8B5CF6" onPress={() => router.push('/(user)/appointments')} />
          <ActionBtn icon={MessageCircle} label="Chats" color="#10B981" onPress={() => router.push('/(user)/chat')} />
        </View>

        {/* Recommended Properties */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={{ fontFamily: Theme.typography.sans, fontSize: 18, fontWeight: '700', color: Theme.colors.textPrimary }}>Recommended For You</Text>
          <TouchableOpacity onPress={() => router.push('/(user)/search')}>
            <Text style={{ color: Theme.colors.primary, fontWeight: '600' }}>See All</Text>
          </TouchableOpacity>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ overflow: 'visible', marginBottom: 24 }}>
          {recommended.map((prop: any) => (
            <PropertyCard key={prop.id} property={prop} onPress={() => router.push(`/(user)/property-details?id=${prop.id}`)} />
          ))}
        </ScrollView>

        {/* Recently Added */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Text style={{ fontFamily: Theme.typography.sans, fontSize: 18, fontWeight: '700', color: Theme.colors.textPrimary }}>Recently Added</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ overflow: 'visible', marginBottom: 40 }}>
          {recent.map((prop: any) => (
            <PropertyCard key={prop.id} property={prop} onPress={() => router.push(`/(user)/property-details?id=${prop.id}`)} />
          ))}
        </ScrollView>
      </View>
    </ScrollView>
  );
}

function ActionBtn({ icon: Icon, label, color, onPress }: any) {
  return (
    <TouchableOpacity onPress={onPress} style={{ width: '22%', alignItems: 'center', marginBottom: 16 }}>
      <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: `${color}15`, justifyContent: 'center', alignItems: 'center', marginBottom: 8 }}>
        <Icon size={24} color={color} />
      </View>
      <Text style={{ fontSize: 12, fontWeight: '600', color: Theme.colors.textSecondary }}>{label}</Text>
    </TouchableOpacity>
  );
}

function PropertyCard({ property, onPress }: any) {
  return (
    <TouchableOpacity onPress={onPress} style={{ width: 280, backgroundColor: '#FFFFFF', borderRadius: 20, marginRight: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3, overflow: 'hidden' }}>
      <Image source={{ uri: property.primary_image || property.images?.[0] || 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=400&q=80' }} style={{ width: '100%', height: 160 }} />
      <View style={{ padding: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary, flex: 1 }} numberOfLines={1}>{property.name}</Text>
          <Text style={{ fontSize: 16, fontWeight: '800', color: Theme.colors.primary }}>${property.rent}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          <MapPin size={14} color={Theme.colors.textMuted} style={{ marginRight: 4 }} />
          <Text style={{ fontSize: 12, color: Theme.colors.textSecondary }} numberOfLines={1}>{property.location}</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: Theme.colors.border, paddingTop: 12 }}>
          <Text style={{ fontSize: 12, color: Theme.colors.textSecondary, fontWeight: '500' }}>{property.bedrooms} Beds • {property.bathrooms} Baths</Text>
          {property.is_verified ? (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <ShieldCheck size={12} color={Theme.colors.success} style={{ marginRight: 4 }} />
              <Text style={{ fontSize: 11, color: Theme.colors.success, fontWeight: '700' }}>Verified</Text>
            </View>
          ) : (
            <Text style={{ fontSize: 11, color: Theme.colors.textMuted }}>Pending</Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}
