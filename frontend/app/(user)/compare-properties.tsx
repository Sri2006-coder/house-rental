import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Image, Platform, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { useWishlist } from '../../src/api/userHooks';
import { Theme } from '../../src/owner_portal/constants/dashboardTheme';
import { ArrowLeft, Check, X, ShieldCheck } from 'lucide-react-native';

const { width } = Dimensions.get('window');
const COLUMN_WIDTH = width * 0.45;

export default function CompareProperties() {
  const { data: wishlist, isLoading } = useWishlist();
  
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Theme.colors.background }}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
      </View>
    );
  }

  const properties = wishlist?.slice(0, 3) || []; // Compare up to 3 saved properties

  if (properties.length < 2) {
    return (
      <View style={{ flex: 1, backgroundColor: Theme.colors.background }}>
        <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 60 : 40, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: Theme.colors.border, flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
            <ArrowLeft size={24} color={Theme.colors.textPrimary} />
          </TouchableOpacity>
          <Text style={{ fontFamily: Theme.typography.sans, fontSize: 20, fontWeight: '800', color: Theme.colors.textPrimary }}>Compare Homes</Text>
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: Theme.colors.textPrimary, textAlign: 'center', marginBottom: 12 }}>Not enough properties</Text>
          <Text style={{ fontSize: 14, color: Theme.colors.textSecondary, textAlign: 'center' }}>Save at least 2 properties to your wishlist to use the comparison tool.</Text>
          <TouchableOpacity onPress={() => router.push('/(user)/search')} style={{ marginTop: 24, backgroundColor: Theme.colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 }}>
            <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Find Homes</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Theme.colors.background }}>
      <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 60 : 40, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: Theme.colors.border, flexDirection: 'row', alignItems: 'center' }}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
          <ArrowLeft size={24} color={Theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={{ fontFamily: Theme.typography.sans, fontSize: 20, fontWeight: '800', color: Theme.colors.textPrimary }}>Compare Homes</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <View style={{ paddingVertical: 20 }}>
          {/* Headers Row */}
          <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: Theme.colors.border, paddingBottom: 20 }}>
            <View style={{ width: 100, paddingLeft: 20, justifyContent: 'flex-end' }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: Theme.colors.textMuted }}>FEATURES</Text>
            </View>
            {properties.map((prop: any) => (
              <View key={prop.id} style={{ width: COLUMN_WIDTH, paddingHorizontal: 12 }}>
                <Image source={{ uri: prop.primary_image || prop.images?.[0] || 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=400&q=80' }} style={{ width: '100%', height: 100, borderRadius: 12, marginBottom: 8 }} />
                <Text style={{ fontSize: 14, fontWeight: '700', color: Theme.colors.textPrimary }} numberOfLines={2}>{prop.name}</Text>
                <Text style={{ fontSize: 16, fontWeight: '800', color: Theme.colors.primary, marginTop: 4 }}>${prop.rent}</Text>
              </View>
            ))}
          </View>

          {/* Verification Row */}
          <CompareRow label="Status" properties={properties} render={(prop: any) => (
            prop.is_verified ? (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <ShieldCheck size={14} color={Theme.colors.success} style={{ marginRight: 4 }} />
                <Text style={{ fontSize: 12, color: Theme.colors.success, fontWeight: '700' }}>Verified</Text>
              </View>
            ) : (
              <Text style={{ fontSize: 12, color: Theme.colors.textMuted }}>Pending</Text>
            )
          )} />

          <CompareRow label="Beds" properties={properties} render={(p: any) => p.bedrooms} />
          <CompareRow label="Baths" properties={properties} render={(p: any) => p.bathrooms} />
          <CompareRow label="Area" properties={properties} render={(p: any) => `${p.area_sqft} sqft`} />
          <CompareRow label="Furnished" properties={properties} render={(p: any) => p.furnishing} />
          <CompareRow label="Parking" properties={properties} render={(p: any) => p.parking} />
          
          <CompareRow label="Pet Friendly" properties={properties} render={(p: any) => (
            p.pet_friendly ? <Check size={16} color={Theme.colors.success} /> : <X size={16} color={Theme.colors.textMuted} />
          )} />

          {/* Actions */}
          <View style={{ flexDirection: 'row', marginTop: 20 }}>
            <View style={{ width: 100 }} />
            {properties.map((prop: any) => (
              <View key={`action-${prop.id}`} style={{ width: COLUMN_WIDTH, paddingHorizontal: 12 }}>
                <TouchableOpacity onPress={() => router.push(`/(user)/property-details?id=${prop.id}`)} style={{ backgroundColor: Theme.colors.primary, paddingVertical: 10, borderRadius: 8, alignItems: 'center' }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '600' }}>View Details</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>

        </View>
      </ScrollView>
    </View>
  );
}

function CompareRow({ label, properties, render }: any) {
  return (
    <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: Theme.colors.border, paddingVertical: 16, alignItems: 'center' }}>
      <View style={{ width: 100, paddingLeft: 20 }}>
        <Text style={{ fontSize: 13, fontWeight: '600', color: Theme.colors.textSecondary }}>{label}</Text>
      </View>
      {properties.map((prop: any) => (
        <View key={`${prop.id}-${label}`} style={{ width: COLUMN_WIDTH, paddingHorizontal: 12 }}>
          {typeof render(prop) === 'string' || typeof render(prop) === 'number' ? (
            <Text style={{ fontSize: 14, color: Theme.colors.textPrimary, fontWeight: '500' }}>{render(prop)}</Text>
          ) : (
            render(prop)
          )}
        </View>
      ))}
    </View>
  );
}
