import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Linking, Platform } from 'react-native';
import { Theme } from '../../src/owner_portal/constants/dashboardTheme';
import { Check, X, FileText, User, Shield } from 'lucide-react-native';
import { usePendingVerifications, useUpdateVerificationStatus } from '../../src/api/adminHooks';
import { adminServices } from '../../src/api/adminServices';

const OcrDetailsView = ({ id }: { id: string }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchDetails = async () => {
    setLoading(true);
    try {
      const result = await adminServices.getOcrDetails(id);
      setData(result);
    } catch (e) {
      Alert.alert("Error", "Failed to run OCR diagnostic");
    } finally {
      setLoading(false);
    }
  };

  if (!data && !loading) {
    return (
      <TouchableOpacity onPress={fetchDetails} style={{ padding: 10, backgroundColor: Theme.colors.lightBlue, borderRadius: 8, marginTop: 10, alignItems: 'center' }}>
        <Text style={{ color: Theme.colors.primary, fontWeight: '700' }}>Run Live OCR Diagnostic</Text>
      </TouchableOpacity>
    );
  }

  if (loading) {
    return (
      <View style={{ padding: 10, marginTop: 10, alignItems: 'center' }}>
        <ActivityIndicator size="small" color={Theme.colors.primary} />
        <Text style={{ fontSize: 12, color: Theme.colors.textSecondary, marginTop: 4 }}>Running Tesseract OCR...</Text>
      </View>
    );
  }

  return (
    <View style={{ marginTop: 12, padding: 12, backgroundColor: '#f1f5f9', borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0' }}>
      <Text style={{ fontSize: 13, fontWeight: '800', color: Theme.colors.textPrimary, marginBottom: 8, textTransform: 'uppercase' }}>Phase 1: Extended OCR Extraction</Text>
      
      <View style={{ marginBottom: 8 }}>
        <Text style={{ fontSize: 12, fontWeight: '700' }}>Aadhaar Extended Fields</Text>
        <Text style={{ fontSize: 11, color: Theme.colors.textSecondary }}>DOB: {data.aadhaar?.dob || 'N/A'} <Text style={{ color: Theme.colors.primary }}>({data.aadhaar?.confidences?.dob}% confidence)</Text></Text>
        <Text style={{ fontSize: 11, color: Theme.colors.textSecondary }}>Gender: {data.aadhaar?.gender || 'N/A'} <Text style={{ color: Theme.colors.primary }}>({data.aadhaar?.confidences?.gender}% confidence)</Text></Text>
      </View>

      <View style={{ marginBottom: 8 }}>
        <Text style={{ fontSize: 12, fontWeight: '700' }}>Property Extended Fields</Text>
        <Text style={{ fontSize: 11, color: Theme.colors.textSecondary }}>Survey No: {data.property?.survey_number || 'N/A'} <Text style={{ color: Theme.colors.primary }}>({data.property?.confidences?.survey_number}% confidence)</Text></Text>
      </View>

      <View style={{ marginBottom: 8 }}>
        <Text style={{ fontSize: 12, fontWeight: '700' }}>Tax Bill Extended Fields</Text>
        <Text style={{ fontSize: 11, color: Theme.colors.textSecondary }}>Assessment No: {data.tax_bill?.assessment_number || 'N/A'} <Text style={{ color: Theme.colors.primary }}>({data.tax_bill?.confidences?.assessment_number}% confidence)</Text></Text>
      </View>

      <Text style={{ fontSize: 12, fontWeight: '700', marginTop: 4 }}>Raw OCR Text Preview (Aadhaar)</Text>
      <View style={{ backgroundColor: '#ffffff', padding: 8, borderRadius: 4, marginTop: 4 }}>
        <Text style={{ fontSize: 10, color: '#64748b', fontFamily: 'monospace' }}>
          {data.raw_ocr_text?.aadhaar ? data.raw_ocr_text.aadhaar.substring(0, 150) + '...' : 'No text extracted'}
        </Text>
      </View>
    </View>
  );
};

export default function AdminVerificationsScreen() {
  const { data: verifications = [], isLoading } = usePendingVerifications();
  const updateStatus = useUpdateVerificationStatus();

  const handleStatusUpdate = async (id: string, status: 'Verified' | 'Rejected') => {
    if (Platform.OS === 'web') {
      try {
        await adminServices.updateVerificationStatus(id, status);
        window.alert(`Successfully marked as ${status}! Refreshing list...`);
        window.location.reload();
      } catch (error) {
        window.alert('Error updating status: ' + (error.response?.data?.message || error.message));
      }
    } else {
      Alert.alert(
        `${status} Owner?`,
        `Are you sure you want to mark this owner as ${status}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Confirm', 
            style: status === 'Rejected' ? 'destructive' : 'default',
            onPress: () => updateStatus.mutate({ id, status })
          }
        ]
      );
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: Theme.colors.background }}>
      <View style={{ padding: 20, paddingTop: 60, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: Theme.colors.border }}>
        <Text style={{ fontSize: 24, fontWeight: '800', color: Theme.colors.textPrimary }}>Pending Verifications</Text>
        <Text style={{ fontSize: 14, color: Theme.colors.textSecondary, marginTop: 4 }}>Review submitted documents to verify owners.</Text>
      </View>

      {isLoading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={Theme.colors.primary} />
        </View>
      ) : (
        <ScrollView style={{ flex: 1, padding: 20 }}>
          {verifications.map((item: any) => (
            <View key={item.id} style={{ backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: Theme.colors.lightBlue, justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
                  <User size={20} color={Theme.colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary }}>{item.owner_name}</Text>
                  <Text style={{ fontSize: 13, color: Theme.colors.textSecondary }}>{item.email} | {item.phone}</Text>
                </View>
              </View>

              <View style={{ backgroundColor: Theme.colors.cardBackground, padding: 12, borderRadius: 12, marginBottom: 16 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: Theme.colors.textSecondary, textTransform: 'uppercase' }}>AI Verification Details</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: item.confidence_score >= 90 ? Theme.colors.success : item.confidence_score >= 70 ? Theme.colors.warning : Theme.colors.danger }}>
                    Score: {item.confidence_score || 'N/A'}%
                  </Text>
                </View>
                <Text style={{ fontSize: 14, color: Theme.colors.textPrimary, marginBottom: 8 }}>
                  Decision: <Text style={{ fontWeight: '600' }}>{item.ai_decision === 'Auto_Verify' ? 'VERIFIED' : item.ai_decision === 'Admin_Review' ? 'PENDING ADMIN REVIEW' : 'REJECTED'}</Text>
                </Text>

                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 11, color: Theme.colors.textSecondary }}>Validity</Text>
                    <Text style={{ fontSize: 14, fontWeight: '700' }}>{item.document_validity_score !== undefined ? `${item.document_validity_score}%` : '40%'}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 11, color: Theme.colors.textSecondary }}>Ownership</Text>
                    <Text style={{ fontSize: 14, fontWeight: '700' }}>{item.ownership_match_score !== undefined ? `${item.ownership_match_score}%` : '30%'}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 11, color: Theme.colors.textSecondary }}>Address</Text>
                    <Text style={{ fontSize: 14, fontWeight: '700' }}>{item.address_match_score !== undefined ? `${item.address_match_score}%` : '30%'}</Text>
                  </View>
                </View>

                {/* Extracted Data Section */}
                <View style={{ marginVertical: 8, padding: 10, backgroundColor: '#FFFFFF', borderRadius: 8, borderLeftWidth: 3, borderLeftColor: Theme.colors.primary, gap: 4 }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: Theme.colors.textSecondary, textTransform: 'uppercase', marginBottom: 4 }}>Standard DB Fields</Text>
                  <Text style={{ fontSize: 12, color: Theme.colors.textPrimary }}><Text style={{ fontWeight: '600' }}>Aadhaar Name:</Text> {item.aadhaar_name || item.aadhaar_extracted_name || 'N/A'}</Text>
                  <Text style={{ fontSize: 12, color: Theme.colors.textPrimary }}><Text style={{ fontWeight: '600' }}>Deed Owner:</Text> {item.property_owner_name || item.property_extracted_name || 'N/A'}</Text>
                  <Text style={{ fontSize: 12, color: Theme.colors.textPrimary }}><Text style={{ fontWeight: '600' }}>Deed Reg Num:</Text> {item.property_registration_number || item.property_extracted_registration_number || 'N/A'}</Text>
                  <Text style={{ fontSize: 12, color: Theme.colors.textPrimary }}><Text style={{ fontWeight: '600' }}>Deed Address:</Text> {item.property_address || item.property_extracted_address || 'N/A'}</Text>
                  <Text style={{ fontSize: 12, color: Theme.colors.textPrimary }}><Text style={{ fontWeight: '600' }}>Tax Bill Owner:</Text> {item.tax_bill_owner_name || item.tax_bill_extracted_name || 'N/A'}</Text>
                  <Text style={{ fontSize: 12, color: Theme.colors.textPrimary }}><Text style={{ fontWeight: '600' }}>Tax Bill Address:</Text> {item.tax_bill_address || item.tax_bill_extracted_address || 'N/A'}</Text>
                </View>

                {/* NEW OCR EXTENDED DETAILS */}
                <OcrDetailsView id={item.id} />
                
                <Text style={{ fontSize: 12, fontWeight: '700', color: Theme.colors.textSecondary, marginBottom: 8, marginTop: 12 }}>Uploaded Documents</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {item.aadhaar_url && (
                    <TouchableOpacity onPress={() => Linking.openURL(`http://localhost:5000${item.aadhaar_url}`)} style={{ alignItems: 'center', marginRight: 12 }}>
                      <FileText size={24} color={Theme.colors.primary} style={{ marginBottom: 4 }} />
                      <Text style={{ color: Theme.colors.primary, fontWeight: '600', fontSize: 10 }}>Aadhaar</Text>
                    </TouchableOpacity>
                  )}
                  {item.property_url && (
                    <TouchableOpacity onPress={() => Linking.openURL(`http://localhost:5000${item.property_url}`)} style={{ alignItems: 'center', marginRight: 12 }}>
                      <FileText size={24} color={Theme.colors.primary} style={{ marginBottom: 4 }} />
                      <Text style={{ color: Theme.colors.primary, fontWeight: '600', fontSize: 10 }}>Deed</Text>
                    </TouchableOpacity>
                  )}
                  {item.tax_bill_url && (
                    <TouchableOpacity onPress={() => Linking.openURL(`http://localhost:5000${item.tax_bill_url}`)} style={{ alignItems: 'center', marginRight: 12 }}>
                      <FileText size={24} color={Theme.colors.primary} style={{ marginBottom: 4 }} />
                      <Text style={{ color: Theme.colors.primary, fontWeight: '600', fontSize: 10 }}>Tax Bill</Text>
                    </TouchableOpacity>
                  )}
                  {item.selfie_url && (
                    <TouchableOpacity onPress={() => Linking.openURL(`http://localhost:5000${item.selfie_url}`)} style={{ alignItems: 'center', marginRight: 12 }}>
                      <FileText size={24} color={Theme.colors.primary} style={{ marginBottom: 4 }} />
                      <Text style={{ color: Theme.colors.primary, fontWeight: '600', fontSize: 10 }}>Selfie</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <TouchableOpacity 
                  onPress={() => handleStatusUpdate(item.id, 'Rejected')}
                  style={{ flex: 1, backgroundColor: 'rgba(239, 68, 68, 0.1)', paddingVertical: 12, borderRadius: 8, alignItems: 'center', flexDirection: 'row', justifyContent: 'center' }}
                >
                  <X size={18} color={Theme.colors.danger} style={{ marginRight: 6 }} />
                  <Text style={{ color: Theme.colors.danger, fontWeight: '700' }}>Reject</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  onPress={() => handleStatusUpdate(item.id, 'Verified')}
                  style={{ flex: 1, backgroundColor: Theme.colors.success, paddingVertical: 12, borderRadius: 8, alignItems: 'center', flexDirection: 'row', justifyContent: 'center' }}
                >
                  <Check size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Verify Owner</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
          
          {verifications.length === 0 && (
            <View style={{ alignItems: 'center', marginTop: 40 }}>
              <Shield size={48} color={Theme.colors.textMuted} style={{ marginBottom: 16 }} />
              <Text style={{ fontSize: 16, color: Theme.colors.textSecondary, fontWeight: '600' }}>All caught up!</Text>
              <Text style={{ color: Theme.colors.textMuted, marginTop: 8 }}>No pending verifications to review.</Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}
