import { Stack, router } from 'expo-router';
import { TouchableOpacity, Text } from 'react-native';
import { storage } from '../../src/utils/storage';

export default function OwnerLayout() {
  const handleLogout = async () => {
    await storage.removeItem('userToken');
    router.replace('/(auth)/login');
  };

  return (
    <Stack screenOptions={{
      headerRight: () => (
        <TouchableOpacity onPress={handleLogout} className="mr-4">
          <Text className="text-danger font-bold">Logout</Text>
        </TouchableOpacity>
      )
    }}>
      <Stack.Screen name="dashboard" options={{ title: 'Owner Dashboard' }} />
    </Stack>
  );
}
