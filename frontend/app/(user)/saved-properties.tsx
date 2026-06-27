import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Image, Platform } from 'react-native';
import { router } from 'expo-router';
import { useWishlist, useRemoveFromWishlist } from '../../src/api/userHooks';
import { Theme } from '../../src/owner_portal/constants/dashboardTheme';
import { HeartOff, MapPin, ShieldCheck } from 'lucide-react-native';

export default function SavedProperties() {
  const { data: wishlist, isLoading } = useWishlist();
  const removeFromWishlist = useRemoveFromWishlist();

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
        <Text style={{ fontFamily: Theme.typography.sans, fontSize: 24, fontWeight: '800', color: Theme.colors.textPrimary }}>Saved Properties</Text>
        <Text style={{ fontFamily: Theme.typography.sans, fontSize: 14, color: Theme.colors.textSecondary, marginTop: 4 }}>{wishlist?.length || 0} properties in your wishlist</Text>
      </View>

      <ScrollView style={{ flex: 1, padding: 20 }}>
        {wishlist?.length === 0 ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 }}>
            <HeartOff size={48} color={Theme.colors.textMuted} style={{ marginBottom: 16 }} />
            <Text style={{ fontSize: 18, fontWeight: '700', color: Theme.colors.textPrimary }}>No saved properties yet</Text>
            <Text style={{ fontSize: 14, color: Theme.colors.textSecondary, marginTop: 8, textAlign: 'center' }}>Tap the heart icon on properties you like to save them for later.</Text>
            <TouchableOpacity onPress={() => router.push('/(user)/search')} style={{ marginTop: 24, backgroundColor: Theme.colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 }}>
              <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Explore Homes</Text>
            </TouchableOpacity>
          </View>
        ) : (
          wishlist?.map((prop: any) => (
            <View key={prop.wishlist_id} style={{ backgroundColor: '#FFFFFF', borderRadius: 20, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, overflow: 'hidden' }}>
              <TouchableOpacity onPress={() => router.push(`/(user)/property-details?id=${prop.id}`)}>
                <View style={{ height: 180, backgroundColor: '#E2E8F0' }}>
                  <Image source={{ uri: prop.primary_image || prop.images?.[0] || 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=400&q=80' }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                  {prop.is_verified && (
                    <View style={{ position: 'absolute', top: 12, left: 12, backgroundColor: 'rgba(255,255,255,0.9)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, flexDirection: 'row', alignItems: 'center' }}>
                      <ShieldCheck size={12} color={Theme.colors.success} style={{ marginRight: 4 }} />
                      <Text style={{ fontSize: 11, fontWeight: '700', color: Theme.colors.success }}>Verified</Text>
                    </View>
                  )}
                  <TouchableOpacity onPress={() => removeFromWishlist.mutate(prop.id)} style={{ position: 'absolute', top: 12, right: 12, backgroundColor: 'rgba(255,255,255,0.9)', width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' }}>
                    <HeartOff size={18} color={Theme.colors.danger} />
                  </TouchableOpacity>
                </View>
                <View style={{ padding: 16 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary, flex: 1 }} numberOfLines={1}>{prop.name}</Text>
                    <Text style={{ fontSize: 16, fontWeight: '800', color: Theme.colors.primary }}>${prop.rent}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                    <MapPin size={14} color={Theme.colors.textMuted} style={{ marginRight: 4 }} />
                    <Text style={{ fontSize: 13, color: Theme.colors.textSecondary }} numberOfLines={1}>{prop.location}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}
