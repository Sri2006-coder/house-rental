import { Tabs } from 'expo-router';
import { Platform, View } from 'react-native';
import { Home, Search, Heart, Calendar, User } from 'lucide-react-native';
import { Theme } from '../../src/owner_portal/constants/dashboardTheme';

function TabBarIcon({ focused, icon: Icon, color }: { focused: boolean, icon: any, color: string }) {
  return (
    <View style={{
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 8,
      opacity: focused ? 1 : 0.6,
      transform: [{ scale: focused ? 1.1 : 1 }]
    }}>
      <Icon size={24} color={color} strokeWidth={focused ? 2.5 : 2} />
    </View>
  );
}

export default function UserLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Theme.colors.primary,
        tabBarInactiveTintColor: Theme.colors.textMuted,
        tabBarShowLabel: true,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: Theme.colors.border,
          height: Platform.OS === 'ios' ? 88 : 68,
          paddingBottom: Platform.OS === 'ios' ? 28 : 10,
          paddingTop: 8,
          ...(Platform.OS === 'web' ? {
            backgroundColor: 'rgba(255, 255, 255, 0.85)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          } : {}),
        },
        tabBarLabelStyle: {
          fontFamily: Theme.typography.sans,
          fontSize: 10,
          fontWeight: '600',
          marginTop: 4,
        }
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => <TabBarIcon focused={focused} icon={Home} color={color} />,
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: 'Search',
          tabBarIcon: ({ color, focused }) => <TabBarIcon focused={focused} icon={Search} color={color} />,
        }}
      />
      <Tabs.Screen
        name="saved-properties"
        options={{
          title: 'Saved',
          tabBarIcon: ({ color, focused }) => <TabBarIcon focused={focused} icon={Heart} color={color} />,
        }}
      />
      <Tabs.Screen
        name="appointments"
        options={{
          title: 'Visits',
          tabBarIcon: ({ color, focused }) => <TabBarIcon focused={focused} icon={Calendar} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => <TabBarIcon focused={focused} icon={User} color={color} />,
        }}
      />
      
      {/* Hide the inner screens from the bottom tab bar */}
      <Tabs.Screen name="property-listing" options={{ href: null }} />
      <Tabs.Screen name="property-details" options={{ href: null, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="compare-properties" options={{ href: null }} />
      <Tabs.Screen name="chat" options={{ href: null, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
    </Tabs>
  );
}
