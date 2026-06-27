import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { router, Link } from 'expo-router';
import api from '../../src/api/axios';
import { storage } from '../../src/utils/storage';
import { decodeJwt } from '../../src/utils/token';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await api.post('/auth/login', { email, password });
      const token = response.data.token;
      await storage.setItem('userToken', token);
      
      try {
        const decoded = decodeJwt(token);
        
        if (decoded && decoded.role === 'owner') {
          router.replace('/(owner)/dashboard');
          return;
        } else if (decoded && decoded.role === 'user') {
          router.replace('/(user)/dashboard');
          return;
        } else if (decoded && decoded.role === 'admin') {
          router.replace('/(admin)/dashboard');
          return;
        }
      } catch (e) {
        console.error('Failed to decode token on login', e);
      }
      
      // Navigate to role selection if no role is set
      router.replace('/(auth)/role-selection');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-background justify-center px-6">
      <View className="bg-cardbg rounded-3xl p-8 shadow-sm">
        <Text className="text-3xl font-bold text-textPrimary text-center mb-2">Welcome Back</Text>
        <Text className="text-textSecondary text-center mb-8">Sign in to your account</Text>

        {error ? <Text className="text-danger mb-4 text-center">{error}</Text> : null}

        <View className="mb-4">
          <Text className="text-textPrimary font-semibold mb-2">Email</Text>
          <TextInput
            className="w-full bg-white rounded-xl p-4 text-textPrimary border border-gray-200"
            placeholder="Enter your email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </View>

        <View className="mb-6">
          <Text className="text-textPrimary font-semibold mb-2">Password</Text>
          <View className="flex-row items-center bg-white rounded-xl border border-gray-200 pr-2">
            <TextInput
              className="flex-1 p-4 text-textPrimary"
              placeholder="Enter your password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} className="p-2">
              <Text className="text-primary font-semibold">{showPassword ? 'Hide' : 'Show'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity 
          onPress={handleLogin} 
          disabled={loading}
          className={`w-full p-4 rounded-xl items-center ${loading ? 'bg-blue-400' : 'bg-primary'}`}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="text-white font-bold text-lg">Login</Text>
          )}
        </TouchableOpacity>

        <View className="flex-row justify-center mt-6">
          <Text className="text-textSecondary">Don't have an account? </Text>
          <Link href="/(auth)/register" asChild>
            <TouchableOpacity>
              <Text className="text-primary font-bold">Register</Text>
            </TouchableOpacity>
          </Link>
        </View>
      </View>
    </View>
  );
}
