import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert, Platform } from 'react-native';
import { router } from 'expo-router';
import { Theme } from '../../../src/owner_portal/constants/dashboardTheme';
import { ArrowLeft, ShieldCheck, Upload, FileText } from 'lucide-react-native';
import { useOwnerVerificationStatus, useSubmitOwnerVerification } from '../../../src/api/verificationHooks';

export default function OwnerVerificationScreen() {
  const { data: statusData, isLoading } = useOwnerVerificationStatus();
  const submitVerification = useSubmitOwnerVerification();

  const [panName, setPanName] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [aadhaarName, setAadhaarName] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
      </View>
    );
  }

  const handleSubmit = async () => {
    if (!panName || !panNumber || !aadhaarName || !aadhaarNumber) {
      Alert.alert('Error', 'Please fill in all details');
      return;
    }

    try {
      const res = await submitVerification.mutateAsync({
        pan_name: panName,
        pan_number: panNumber,
        pan_url: 'https://example.com/mock-pan.jpg',
        aadhaar_name: aadhaarName,
        aadhaar_number: aadhaarNumber,
        aadhaar_url: 'https://example.com/mock-aadhaar.jpg',
      });
      
      Alert.alert('Success', `Verification submitted. Status: ${res.status}`);
      if (res.status === 'Verified') {
        router.back();
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to submit verification');
    }
  };

  const isVerified = statusData?.status === 'Verified';
  const isPending = statusData?.status === 'Pending';

  return (
    <View style={{ flex: 1, backgroundColor: Theme.colors.background }}>
      <View style={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 60 : 40, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: Theme.colors.border, flexDirection: 'row', alignItems: 'center' }}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
          <ArrowLeft size={24} color={Theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={{ fontSize: 20, fontWeight: '800', color: Theme.colors.textPrimary }}>Verification Center</Text>
      </View>

      <ScrollView style={{ flex: 1, padding: 20 }}>
        {isVerified ? (
          <View style={{ backgroundColor: '#E8F5E9', padding: 24, borderRadius: 16, alignItems: 'center', marginBottom: 24 }}>
            <ShieldCheck size={48} color={Theme.colors.success} style={{ marginBottom: 16 }} />
            <Text style={{ fontSize: 20, fontWeight: '800', color: Theme.colors.success, marginBottom: 8 }}>You are Verified!</Text>
            <Text style={{ textAlign: 'center', color: Theme.colors.textSecondary }}>Your documents have been approved. Tenants can now see your Verified Badge, increasing your trust score and bookings.</Text>
          </View>
        ) : isPending ? (
          <View style={{ backgroundColor: '#FFF3E0', padding: 24, borderRadius: 16, alignItems: 'center', marginBottom: 24 }}>
            <FileText size={48} color={Theme.colors.warning} style={{ marginBottom: 16 }} />
            <Text style={{ fontSize: 20, fontWeight: '800', color: Theme.colors.warning, marginBottom: 8 }}>Verification Pending</Text>
            <Text style={{ textAlign: 'center', color: Theme.colors.textSecondary }}>Your documents are currently under review by an Administrator. We will notify you once approved.</Text>
          </View>
        ) : (
          <>
            <View style={{ backgroundColor: '#E3F2FD', padding: 20, borderRadius: 16, marginBottom: 24 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: Theme.colors.primary, marginBottom: 8 }}>Why Verify?</Text>
              <Text style={{ color: Theme.colors.textSecondary, lineHeight: 20 }}>Verified owners receive a Trust Badge on all their listings, which significantly increases tenant inquiries and overall trust score on the platform.</Text>
            </View>

            <Text style={{ fontSize: 18, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 16 }}>PAN Card Details</Text>
            <TextInput
              placeholder="Name exactly as on PAN"
              value={panName}
              onChangeText={setPanName}
              style={{ backgroundColor: '#FFFFFF', padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: Theme.colors.border }}
            />
            <TextInput
              placeholder="PAN Number"
              value={panNumber}
              onChangeText={setPanNumber}
              autoCapitalize="characters"
              style={{ backgroundColor: '#FFFFFF', padding: 16, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: Theme.colors.border }}
            />
            <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: Theme.colors.border, borderStyle: 'dashed', marginBottom: 32 }}>
              <Upload size={20} color={Theme.colors.textSecondary} style={{ marginRight: 8 }} />
              <Text style={{ color: Theme.colors.textSecondary, fontWeight: '600' }}>Upload PAN Image</Text>
            </TouchableOpacity>

            <Text style={{ fontSize: 18, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 16 }}>Aadhaar Card Details</Text>
            <TextInput
              placeholder="Name exactly as on Aadhaar"
              value={aadhaarName}
              onChangeText={setAadhaarName}
              style={{ backgroundColor: '#FFFFFF', padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: Theme.colors.border }}
            />
            <TextInput
              placeholder="Aadhaar Number"
              value={aadhaarNumber}
              onChangeText={setAadhaarNumber}
              keyboardType="numeric"
              style={{ backgroundColor: '#FFFFFF', padding: 16, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: Theme.colors.border }}
            />
            <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: Theme.colors.border, borderStyle: 'dashed', marginBottom: 32 }}>
              <Upload size={20} color={Theme.colors.textSecondary} style={{ marginRight: 8 }} />
              <Text style={{ color: Theme.colors.textSecondary, fontWeight: '600' }}>Upload Aadhaar Image</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={handleSubmit}
              disabled={submitVerification.isPending}
              style={{ backgroundColor: Theme.colors.primary, padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 40 }}
            >
              {submitVerification.isPending ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '700' }}>Submit for Verification</Text>
              )}
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
  );
}
