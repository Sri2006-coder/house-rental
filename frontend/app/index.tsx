import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { storage } from '../src/utils/storage';
import { decodeJwt } from '../src/utils/token';

export default function SplashScreen() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      const token = await storage.getItem('userToken');
      if (!token) {
        router.replace('/(auth)/login');
        return;
      }

      // Decode the JWT token safely
      const decoded = decodeJwt(token);
      
      if (!decoded || !decoded.role) {
        router.replace('/(auth)/role-selection');
      } else if (decoded.role === 'user') {
        router.replace('/(user)/dashboard');
      } else if (decoded.role === 'owner') {
        router.replace('/(owner)/dashboard');
      } else {
        router.replace('/(auth)/login');
      }
    } catch (error) {
      console.error('Session check error', error);
      router.replace('/(auth)/login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-background justify-center items-center">
      <Text className="text-3xl font-bold text-primary mb-4">RentFlow</Text>
      <ActivityIndicator size="large" color="#2563EB" />
    </View>
  );
}
