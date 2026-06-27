import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, Platform } from 'react-native';
import { router } from 'expo-router';
import { useProperties } from '../../src/api/userHooks';
import { Theme } from '../../src/owner_portal/constants/dashboardTheme';
import { Search as SearchIcon, Filter, MapPin, ShieldCheck } from 'lucide-react-native';

export default function SearchScreen() {
  const { data: properties } = useProperties();
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const filteredProperties = properties?.filter((p: any) => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.location.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  return (
    <View style={{ flex: 1, backgroundColor: Theme.colors.background }}>
      {/* Header & Search Bar */}
      <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 60 : 40, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: Theme.colors.border }}>
        <Text style={{ fontFamily: Theme.typography.sans, fontSize: 24, fontWeight: '800', color: Theme.colors.textPrimary, marginBottom: 16 }}>Find Your Home</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.colors.cardBackground, borderWidth: 1, borderColor: Theme.colors.border, borderRadius: 12, paddingHorizontal: 16, height: 48 }}>
            <SearchIcon size={20} color={Theme.colors.textMuted} style={{ marginRight: 8 }} />
            <TextInput 
              placeholder="City, area, or landmark"
              placeholderTextColor={Theme.colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={{ flex: 1, fontSize: 15, fontFamily: Theme.typography.sans, color: Theme.colors.textPrimary, ...Platform.select({ web: { outlineStyle: 'none' } as any }) }}
            />
          </View>
          <TouchableOpacity onPress={() => setShowFilters(!showFilters)} style={{ width: 48, height: 48, backgroundColor: Theme.colors.primary, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginLeft: 12 }}>
            <Filter size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Quick Filters */}
      {showFilters && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 60, backgroundColor: '#FFFFFF', paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: Theme.colors.border }} contentContainerStyle={{ alignItems: 'center' }}>
          <FilterPill label="< $2,000" />
          <FilterPill label="2+ Beds" />
          <FilterPill label="Apartment" />
          <FilterPill label="Pet Friendly" />
          <FilterPill label="Verified Only" active />
        </ScrollView>
      )}

      {/* Results */}
      <ScrollView style={{ flex: 1, padding: 20 }}>
        <Text style={{ fontFamily: Theme.typography.sans, fontSize: 16, fontWeight: '600', color: Theme.colors.textSecondary, marginBottom: 16 }}>
          {filteredProperties.length} Properties found
        </Text>

        {filteredProperties.map((prop: any) => (
          <TouchableOpacity 
            key={prop.id} 
            onPress={() => router.push(`/(user)/property-details?id=${prop.id}`)}
            style={{ backgroundColor: '#FFFFFF', borderRadius: 20, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, overflow: 'hidden' }}
          >
            <View style={{ height: 180, backgroundColor: '#E2E8F0' }}>
              <img src={prop.primary_image || prop.images?.[0] || 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=400&q=80'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Property" />
              {prop.is_verified && (
                <View style={{ position: 'absolute', top: 12, left: 12, backgroundColor: 'rgba(255,255,255,0.9)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, flexDirection: 'row', alignItems: 'center' }}>
                  <ShieldCheck size={12} color={Theme.colors.success} style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: 11, fontWeight: '700', color: Theme.colors.success }}>Verified</Text>
                </View>
              )}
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
              <Text style={{ fontSize: 12, color: Theme.colors.textSecondary, fontWeight: '500' }}>
                {prop.bedrooms} Beds • {prop.bathrooms} Baths • {prop.area_sqft} sqft
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

function FilterPill({ label, active = false }: any) {
  return (
    <TouchableOpacity style={{ backgroundColor: active ? Theme.colors.primary : Theme.colors.cardBackground, borderWidth: 1, borderColor: active ? Theme.colors.primary : Theme.colors.border, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginRight: 8 }}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: active ? '#FFFFFF' : Theme.colors.textPrimary }}>{label}</Text>
    </TouchableOpacity>
  );
}
