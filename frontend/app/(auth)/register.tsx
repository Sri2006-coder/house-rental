import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, ScrollView, Alert, Platform } from 'react-native';
import { router, Link } from 'expo-router';
import api from '../../src/api/axios';

export default function RegisterScreen() {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (name: string, value: string) => {
    setFormData({ ...formData, [name]: value });
  };

  const handleRegister = async () => {
    const { fullName, email, phone, password, confirmPassword } = formData;
    
    if (!fullName || !email || !phone || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await api.post('/auth/register', { fullName, email, phone, password });
      if (Platform.OS === 'web') {
        alert('Account created successfully. Please login.');
      } else {
        Alert.alert('Success', 'Account created successfully. Please login.');
      }
      router.replace('/(auth)/login');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}>
      <View className="bg-cardbg rounded-3xl p-8 shadow-sm">
        <Text className="text-3xl font-bold text-textPrimary text-center mb-2">Create Account</Text>
        <Text className="text-textSecondary text-center mb-6">Join RentFlow today</Text>

        {error ? <Text className="text-danger mb-4 text-center">{error}</Text> : null}

        <View className="mb-4">
          <Text className="text-textPrimary font-semibold mb-2">Full Name</Text>
          <TextInput
            className="w-full bg-white rounded-xl p-4 text-textPrimary border border-gray-200"
            placeholder="John Doe"
            value={formData.fullName}
            onChangeText={(text) => handleChange('fullName', text)}
          />
        </View>

        <View className="mb-4">
          <Text className="text-textPrimary font-semibold mb-2">Email</Text>
          <TextInput
            className="w-full bg-white rounded-xl p-4 text-textPrimary border border-gray-200"
            placeholder="john@example.com"
            value={formData.email}
            onChangeText={(text) => handleChange('email', text)}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </View>

        <View className="mb-4">
          <Text className="text-textPrimary font-semibold mb-2">Phone Number</Text>
          <TextInput
            className="w-full bg-white rounded-xl p-4 text-textPrimary border border-gray-200"
            placeholder="+1 234 567 8900"
            value={formData.phone}
            onChangeText={(text) => handleChange('phone', text)}
            keyboardType="phone-pad"
          />
        </View>

        <View className="mb-4">
          <Text className="text-textPrimary font-semibold mb-2">Password</Text>
          <View className="flex-row items-center bg-white rounded-xl border border-gray-200 pr-2">
            <TextInput
              className="flex-1 p-4 text-textPrimary"
              placeholder="Create a password"
              value={formData.password}
              onChangeText={(text) => handleChange('password', text)}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} className="p-2">
              <Text className="text-primary font-semibold">{showPassword ? 'Hide' : 'Show'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View className="mb-6">
          <Text className="text-textPrimary font-semibold mb-2">Confirm Password</Text>
          <TextInput
            className="w-full bg-white rounded-xl p-4 text-textPrimary border border-gray-200"
            placeholder="Confirm your password"
            value={formData.confirmPassword}
            onChangeText={(text) => handleChange('confirmPassword', text)}
            secureTextEntry={!showPassword}
          />
        </View>

        <TouchableOpacity 
          onPress={handleRegister} 
          disabled={loading}
          className={`w-full p-4 rounded-xl items-center ${loading ? 'bg-blue-400' : 'bg-primary'}`}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="text-white font-bold text-lg">Register</Text>
          )}
        </TouchableOpacity>

        <View className="flex-row justify-center mt-6">
          <Text className="text-textSecondary">Already have an account? </Text>
          <Link href="/(auth)/login" asChild>
            <TouchableOpacity>
              <Text className="text-primary font-bold">Login</Text>
            </TouchableOpacity>
          </Link>
        </View>
      </View>
    </ScrollView>
  );
}
