import React from 'react';
import { StyleSheet, View, Text, useWindowDimensions, SafeAreaView, Platform } from 'react-native';
import { useApp } from '../context/AppContext';
import { Header, CustomDrawer, CustomBottomTab } from '../components/NavigationLayout';
import { Theme } from '../constants/dashboardTheme';
import { Lock } from 'lucide-react-native';
import { Card, Button } from '../components/DashboardComponents';

// Import screens
import { DashboardScreen } from '../screens/DashboardScreen';
import { VerificationScreen } from '../screens/VerificationScreen';
import { PropertiesScreen } from '../screens/PropertiesScreen';
import { AddPropertyScreen } from '../screens/AddPropertyScreen';
import { AnalyticsScreen } from '../screens/AnalyticsScreen';
import { AppointmentsScreen } from '../screens/AppointmentsScreen';
import { MessagesScreen } from '../screens/MessagesScreen';
import { ReviewsScreen } from '../screens/ReviewsScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { FraudMonitorScreen } from '../screens/FraudMonitorScreen';
import { ProfileScreen } from '../screens/ProfileScreen';

export default function HomeScreen() {
  const { activeScreen, trustScore, setActiveScreen, ownerProfile } = useApp();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= 768;

  // Check if screen is currently locked for unverified owners
  const isLocked = () => {
    const lockedScreens = ['properties', 'add-property', 'analytics', 'reports', 'appointments', 'messages', 'reviews'];
    return !ownerProfile?.is_verified && lockedScreens.includes(activeScreen);
  };

  // Locked Screen Component
  const LockedScreen = () => (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: 'transparent' }}>
      <Card style={{ padding: 32, alignItems: 'center', maxWidth: 450, width: '100%', borderRadius: 16 }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(239, 68, 68, 0.08)', justifyContent: 'center', alignItems: 'center', marginBottom: 20 }}>
          <Lock size={32} color={Theme.colors.danger} />
        </View>
        <Text style={{ fontSize: 22, fontWeight: '800', color: Theme.colors.textPrimary, marginBottom: 8, textAlign: 'center' }}>
          Complete Verification First
        </Text>
        <Text style={{ fontSize: 14, color: Theme.colors.textSecondary, textAlign: 'center', marginBottom: 24, lineHeight: 20 }}>
          This section is locked. Please upload and verify your Aadhaar Card, Property Deed, and House Tax Bill in the Verification Center to unlock all owner features.
        </Text>
        <Button 
          title="Go to Verification Center" 
          variant="primary" 
          onPress={() => setActiveScreen('verification')}
        />
      </Card>
    </View>
  );

  // Screen routing selector
  const renderActiveScreen = () => {
    if (isLocked()) {
      return <LockedScreen />;
    }

    switch (activeScreen) {
      case 'dashboard':
        return <DashboardScreen />;
      case 'verification':
        return <VerificationScreen />;
      case 'properties':
        return <PropertiesScreen />;
      case 'add-property':
        return <AddPropertyScreen />;
      case 'analytics':
      case 'reports': // Map financial reports to analytics view
        return <AnalyticsScreen />;
      case 'appointments':
        return <AppointmentsScreen />;
      case 'messages':
        return <MessagesScreen />;
      case 'reviews':
        return <ReviewsScreen />;
      case 'notifications':
        return <NotificationsScreen />;
      case 'fraud-monitor':
        return <FraudMonitorScreen />;
      case 'profile':
      case 'settings':
        return <ProfileScreen />;
      default:
        return <DashboardScreen />;
    }
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <View style={styles.appContainer}>
        {/* Responsive Layout Grid */}
        <View style={styles.layoutRow}>
          {/* 1. Sidebar Drawer (Desktop permanent, Mobile overlay toggle) */}
          <CustomDrawer />

          {/* 2. Main content container */}
          <View style={styles.contentCol}>
            {/* Top header bar */}
            <Header />

            {/* Screen contents body */}
            <View style={styles.screenContainer}>
              {renderActiveScreen()}
            </View>
          </View>
        </View>

        {/* 3. Bottom Tabs (Visible only on mobile width) */}
        <CustomBottomTab />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#EBF3FF',
  },
  appContainer: {
    flex: 1,
    backgroundColor: '#EBF3FF',
    ...Platform.select({
      web: {
        backgroundImage: 'radial-gradient(rgba(37, 99, 235, 0.06) 1.5px, transparent 0), linear-gradient(180deg, #ebf3ff 0%, #d5e6ff 100%)',
        backgroundSize: '32px 32px, 100% 100%',
      },
    }),
  },
  layoutRow: {
    flexDirection: 'row',
    flex: 1,
    height: '100%',
    overflow: 'hidden',
  },
  contentCol: {
    flex: 1,
    flexDirection: 'column',
    height: '100%',
    overflow: 'hidden',
  },
  screenContainer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
