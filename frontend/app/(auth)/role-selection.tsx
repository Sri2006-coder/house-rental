import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { router } from 'expo-router';
import api from '../../src/api/axios';
import { storage } from '../../src/utils/storage';

export default function RoleSelectionScreen() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const selectRole = async (role: 'user' | 'owner' | 'admin') => {
    setLoading(true);
    setError('');

    try {
      const response = await api.post('/auth/select-role', { role });
      await storage.setItem('userToken', response.data.token);
      
      if (role === 'user') {
        router.replace('/(user)/dashboard');
      } else if (role === 'owner') {
        router.replace('/(owner)/dashboard');
      } else {
        router.replace('/(admin)/dashboard');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to select role');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView 
      className="flex-1 bg-background" 
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 48 }}
    >
      <Text className="text-3xl font-bold text-textPrimary text-center mb-2">Choose Your Role</Text>
      <Text className="text-textSecondary text-center mb-8 px-4">Select how you want to use RentFlow. You cannot change this later.</Text>

      {error ? <Text className="text-danger mb-4 text-center">{error}</Text> : null}
      {loading && <ActivityIndicator size="large" color="#2563EB" className="mb-4" />}

      {/* User Card */}
      <TouchableOpacity 
        onPress={() => selectRole('user')}
        disabled={loading}
        className="bg-cardbg rounded-3xl p-6 mb-6 shadow-md border border-gray-100"
      >
        <View className="items-center mb-4">
          <View className="w-16 h-16 bg-blue-100 rounded-full items-center justify-center mb-2">
            <Text className="text-2xl">👤</Text>
          </View>
          <Text className="text-xl font-bold text-textPrimary">USER / TENANT</Text>
        </View>
        <Text className="text-textSecondary text-center mb-4">
          Search rental properties, schedule visits, communicate with owners and manage rentals.
        </Text>
        <View className="bg-primary/10 p-3 rounded-xl items-center">
          <Text className="text-primary font-bold">Select as Tenant</Text>
        </View>
      </TouchableOpacity>

      {/* Owner Card */}
      <TouchableOpacity 
        onPress={() => selectRole('owner')}
        disabled={loading}
        className="bg-cardbg rounded-3xl p-6 shadow-md border border-gray-100 mb-6"
      >
        <View className="items-center mb-4">
          <View className="w-16 h-16 bg-green-100 rounded-full items-center justify-center mb-2">
            <Text className="text-2xl">🏠</Text>
          </View>
          <Text className="text-xl font-bold text-textPrimary">PROPERTY OWNER</Text>
        </View>
        <Text className="text-textSecondary text-center mb-4">
          Add properties, manage bookings, communicate with tenants and monitor revenue.
        </Text>
        <View className="bg-success/10 p-3 rounded-xl items-center">
          <Text className="text-success font-bold">Select as Owner</Text>
        </View>
      </TouchableOpacity>

      {/* Admin Card */}
      <TouchableOpacity 
        onPress={() => selectRole('admin')}
        disabled={loading}
        className="bg-cardbg rounded-3xl p-6 shadow-md border border-gray-100"
      >
        <View className="items-center mb-4">
          <View className="w-16 h-16 bg-red-100 rounded-full items-center justify-center mb-2">
            <Text className="text-2xl">🛡️</Text>
          </View>
          <Text className="text-xl font-bold text-textPrimary">ADMINISTRATOR</Text>
        </View>
        <Text className="text-textSecondary text-center mb-4">
          Verify documents, monitor fraud, and oversee the platform.
        </Text>
        <View className="bg-danger/10 p-3 rounded-xl items-center">
          <Text className="text-danger font-bold">Select as Admin</Text>
        </View>
      </TouchableOpacity>
    </ScrollView>
  );
}
