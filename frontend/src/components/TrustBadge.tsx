import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ShieldCheck, ShieldAlert, FileText } from 'lucide-react-native';

interface TrustBadgeProps {
  type: 'owner' | 'property' | 'ai' | 'id';
  verified: boolean;
  size?: 'small' | 'medium';
}

export const TrustBadge: React.FC<TrustBadgeProps> = ({ type, verified, size = 'small' }) => {
  const isSmall = size === 'small';
  const iconSize = isSmall ? 14 : 18;
  const fontSize = isSmall ? 11 : 13;
  
  const getBadgeDetails = () => {
    switch (type) {
      case 'owner':
        return {
          icon: verified ? ShieldCheck : ShieldAlert,
          label: verified ? 'Verified Owner' : 'Unverified Owner',
          color: verified ? '#10B981' : '#64748B',
          bg: verified ? 'rgba(16, 185, 129, 0.1)' : 'rgba(100, 116, 139, 0.1)'
        };
      case 'property':
        return {
          icon: verified ? ShieldCheck : ShieldAlert,
          label: verified ? 'Verified Property' : 'Pending Property',
          color: verified ? '#10B981' : '#F59E0B',
          bg: verified ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)'
        };
      case 'ai':
        return {
          icon: ShieldCheck,
          label: 'AI Checked',
          color: '#3B82F6',
          bg: 'rgba(59, 130, 246, 0.1)'
        };
      case 'id':
        return {
          icon: FileText,
          label: 'Govt ID Checked',
          color: '#8B5CF6',
          bg: 'rgba(139, 92, 246, 0.1)'
        };
      default:
        return { icon: ShieldCheck, label: 'Verified', color: '#10B981', bg: 'rgba(16, 185, 129, 0.1)' };
    }
  };

  const details = getBadgeDetails();
  const Icon = details.icon;

  return (
    <View style={[styles.badge, { backgroundColor: details.bg, paddingVertical: isSmall ? 4 : 6, paddingHorizontal: isSmall ? 8 : 12 }]}>
      <Icon size={iconSize} color={details.color} style={{ marginRight: 4 }} />
      <Text style={[styles.text, { color: details.color, fontSize }]}>{details.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 100,
    alignSelf: 'flex-start'
  },
  text: {
    fontWeight: '700',
  }
});
