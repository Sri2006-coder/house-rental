import React from 'react';
import { View } from 'react-native';
import { AppProvider } from '../../src/owner_portal/context/AppContext';
import HomeScreen from '../../src/owner_portal/app/index';

export default function OwnerDashboard() {
  return (
    <AppProvider>
      <View style={{ flex: 1, backgroundColor: '#EBF3FF' }}>
        <HomeScreen />
      </View>
    </AppProvider>
  );
}
