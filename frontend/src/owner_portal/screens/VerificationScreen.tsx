import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, Image, Platform, TouchableOpacity, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  ShieldCheck,
  FileText,
  CheckCircle,
  AlertCircle,
  Camera,
  Upload,
} from 'lucide-react-native';
import { Theme } from '../constants/dashboardTheme';
import { useApp } from '../context/AppContext';
import { Card, Button, Badge, TrustScoreRing } from '../components/DashboardComponents';
import { LivenessCamera } from '../components/LivenessCamera';
import { useOwnerVerificationStatus, useSubmitOwnerVerification } from '../../api/verificationHooks';

export const VerificationScreen: React.FC = () => {
  const {
    trustScore,
    getPropertyTrustCategory,
  } = useApp();

  const { data: statusData, isLoading, refetch } = useOwnerVerificationStatus();
  const submitVerification = useSubmitOwnerVerification();

  const [aadhaarDoc, setAadhaarDoc] = useState<{ base64: string; uri: string } | null>(null);
  const [propertyDoc, setPropertyDoc] = useState<{ base64: string; uri: string } | null>(null);
  const [taxBillDoc, setTaxBillDoc] = useState<{ base64: string; uri: string } | null>(null);
  const [selfieDoc, setSelfieDoc] = useState<{ base64: string; uri: string } | null>(null);

  const [showLivenessCamera, setShowLivenessCamera] = useState(false);

  const isVerified = statusData?.status === 'Verified';
  const isPending = statusData?.status === 'Pending';
  const isAdminReview = statusData?.status === 'Pending_Admin_Review';
  const isRejected = statusData?.status === 'Rejected';

  const pickImage = async (setter: (val: { base64: string; uri: string } | null) => void) => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 1,
      base64: true
    });

    if (!result.canceled && result.assets[0].base64) {
      setter({
        base64: `data:image/jpeg;base64,${result.assets[0].base64}`,
        uri: result.assets[0].uri || result.assets[0].fileName || 'document.jpg'
      });
    }
  };

  const handleSubmit = async () => {
    if (!aadhaarDoc || !propertyDoc || !taxBillDoc) {
      alert('Aadhaar Card, Property Document, and House Tax Bill are required.');
      return;
    }

    try {
      await submitVerification.mutateAsync({
        aadhaar_base64: aadhaarDoc.base64,
        aadhaar_uri: aadhaarDoc.uri,
        property_base64: propertyDoc.base64,
        property_uri: propertyDoc.uri,
        tax_bill_base64: taxBillDoc.base64,
        tax_bill_uri: taxBillDoc.uri,
        selfie_base64: selfieDoc ? selfieDoc.base64 : null
      });
      alert('Verification submitted successfully! AI analysis is in progress.');
      refetch();
    } catch (error: any) {
      if (error?.response?.status === 401) {
        alert('Your session has expired. Please click Logout at the top right and sign in again.');
      } else {
        const msg = error?.response?.data?.message || error?.message || 'Failed to submit verification';
        alert(`Failed to submit verification: ${msg}`);
      }
    }
  };

  const currentTrustScore = statusData?.confidence_score !== undefined ? statusData.confidence_score : trustScore;

  return (
    <ScrollView showsVerticalScrollIndicator={false} style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Card style={styles.scoreCard} className="card-tint-verification">
        <View style={styles.scoreHeader}>
          <View>
            <Text style={styles.scoreSubTitle}>Verification Center</Text>
            <Text style={styles.scoreTitle}>AI-Powered Strict Verification</Text>
          </View>
          <Badge
            text={
              isVerified 
                ? 'VERIFIED' 
                : isPending 
                  ? 'PENDING' 
                  : isAdminReview 
                    ? 'UNDER REVIEW' 
                    : isRejected 
                      ? 'REJECTED' 
                      : 'NOT SUBMITTED'
            }
            type={isVerified ? 'success' : isPending || isAdminReview ? 'warning' : 'primary'}
          />
        </View>

        <View style={styles.scoreBody}>
          <TrustScoreRing score={currentTrustScore} size={120} sublabel={getPropertyTrustCategory(currentTrustScore)} label="Owner Trust Score" />
          <View style={styles.scoreDetails}>
            <Text style={styles.scorePoints}>Document Verification Status</Text>
            <Text style={styles.scoreDescription}>
              Upload official government and property documents to gain your Trusted Owner Badge and unlock platform features.
            </Text>
            <View style={{ marginTop: 12 }}>
              <Text style={{ fontSize: 13, color: Theme.colors.textSecondary }}>
                <Text style={{ fontWeight: '700' }}>Status: </Text>
                {statusData?.status === 'Pending_Admin_Review' ? 'Pending Admin Review' : (statusData?.status || 'Not Submitted')}
              </Text>
              {statusData?.created_at && (
                <Text style={{ fontSize: 13, color: Theme.colors.textSecondary, marginTop: 4 }}>
                  <Text style={{ fontWeight: '700' }}>Date: </Text>
                  {new Date(statusData.created_at).toLocaleDateString()}
                </Text>
              )}
            </View>
          </View>
        </View>
      </Card>

      <Text style={styles.sectionHeader}>Required Owner Verification Workflow</Text>
      
      {isVerified ? (
        <View style={{ backgroundColor: '#E8F5E9', padding: 24, borderRadius: 16, alignItems: 'center', marginBottom: 24 }}>
          <ShieldCheck size={48} color={Theme.colors.success} style={{ marginBottom: 16 }} />
          <Text style={{ fontSize: 20, fontWeight: '800', color: Theme.colors.success, marginBottom: 8 }}>Trusted Owner Badge Unlocked!</Text>
          <Text style={{ textAlign: 'center', color: Theme.colors.textSecondary, lineHeight: 20 }}>
            Congratulations! Your ownership documents have been successfully verified. Your properties will display the **Trusted Owner Badge**, boosting booking interest.
          </Text>
        </View>
      ) : isPending || isAdminReview ? (
        <View style={{ backgroundColor: '#FFF3E0', padding: 24, borderRadius: 16, alignItems: 'center', marginBottom: 24 }}>
          <ActivityIndicator size="large" color={Theme.colors.warning} style={{ marginBottom: 16 }} />
          <Text style={{ fontSize: 20, fontWeight: '800', color: Theme.colors.warning, marginBottom: 8 }}>
            {isAdminReview ? 'Under Manual Review' : 'AI Analysis In Progress'}
          </Text>
          <Text style={{ textAlign: 'center', color: Theme.colors.textSecondary, lineHeight: 20 }}>
            {isAdminReview 
              ? 'Our administrative team is reviewing your ownership details. This will be resolved shortly.' 
              : 'Our strict verification engine is analyzing your Aadhaar, Deed, and Tax Bill.'}
          </Text>
          <TouchableOpacity onPress={() => refetch()} style={{ marginTop: 16 }}>
            <Text style={{ color: Theme.colors.primary, fontWeight: '700' }}>Check Status Refresh</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <Card style={{ padding: 20 }} className="card-tint-statistics">
          <Text style={{ fontSize: 13, color: Theme.colors.textSecondary, marginBottom: 20 }}>
            Please upload original official documents. Handwritten papers, blank notes, and random images will be automatically rejected.
          </Text>

          <View style={{ marginBottom: 20, gap: 16 }}>
            {/* Step 1: Aadhaar Card */}
            <View style={styles.documentRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.docLabel}>Step 1: Aadhaar Card</Text>
                <Text style={styles.docDesc}>Used to verify your legal identity and name</Text>
              </View>
              <TouchableOpacity 
                style={[styles.uploadBtn, aadhaarDoc && styles.uploadBtnActive]} 
                onPress={() => pickImage(setAadhaarDoc)}
              >
                {aadhaarDoc ? (
                  <CheckCircle color={Theme.colors.success} size={20} />
                ) : (
                  <Upload color={Theme.colors.primary} size={20} />
                )}
                <Text style={[styles.uploadBtnText, aadhaarDoc && styles.uploadBtnTextActive]}>
                  {aadhaarDoc ? 'Aadhaar Selected ✓' : 'Choose File'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Step 2: Property Ownership Document */}
            <View style={styles.documentRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.docLabel}>Step 2: Property Ownership Deed</Text>
                <Text style={styles.docDesc}>Registered deed displaying owner name and address</Text>
              </View>
              <TouchableOpacity 
                style={[styles.uploadBtn, propertyDoc && styles.uploadBtnActive]} 
                onPress={() => pickImage(setPropertyDoc)}
              >
                {propertyDoc ? (
                  <CheckCircle color={Theme.colors.success} size={20} />
                ) : (
                  <Upload color={Theme.colors.primary} size={20} />
                )}
                <Text style={[styles.uploadBtnText, propertyDoc && styles.uploadBtnTextActive]}>
                  {propertyDoc ? 'Deed Selected ✓' : 'Choose File'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Step 3: House Tax Bill */}
            <View style={styles.documentRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.docLabel}>Step 3: House Tax Bill</Text>
                <Text style={styles.docDesc}>Recent municipality tax assessment bill</Text>
              </View>
              <TouchableOpacity 
                style={[styles.uploadBtn, taxBillDoc && styles.uploadBtnActive]} 
                onPress={() => pickImage(setTaxBillDoc)}
              >
                {taxBillDoc ? (
                  <CheckCircle color={Theme.colors.success} size={20} />
                ) : (
                  <Upload color={Theme.colors.primary} size={20} />
                )}
                <Text style={[styles.uploadBtnText, taxBillDoc && styles.uploadBtnTextActive]}>
                  {taxBillDoc ? 'Tax Bill Selected ✓' : 'Choose File'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Optional Selfie Check */}
            <View style={styles.documentRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.docLabel}>Step 4: Liveness Selfie (Optional)</Text>
                <Text style={styles.docDesc}>Prepare face match security checkpoint</Text>
              </View>
              <TouchableOpacity 
                style={[styles.uploadBtn, selfieDoc && styles.uploadBtnActive]} 
                onPress={() => setShowLivenessCamera(true)}
              >
                {selfieDoc ? (
                  <CheckCircle color={Theme.colors.success} size={20} />
                ) : (
                  <Camera color={Theme.colors.primary} size={20} />
                )}
                <Text style={[styles.uploadBtnText, selfieDoc && styles.uploadBtnTextActive]}>
                  {selfieDoc ? 'Selfie Captured ✓' : 'Open Camera'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {isRejected && (
            <View style={{ backgroundColor: '#FFEBEE', padding: 12, borderRadius: 8, marginBottom: 16, flexDirection: 'row', alignItems: 'center' }}>
              <AlertCircle color={Theme.colors.danger} size={20} style={{ marginRight: 8 }} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: Theme.colors.danger, fontSize: 13 }}>Verification Rejected</Text>
                <Text style={{ fontSize: 12, color: Theme.colors.danger }}>
                  {statusData?.verification_status || 'Your documents did not pass validity or ownership checks. Please try again with valid documents.'}
                </Text>
              </View>
            </View>
          )}

          <Button 
            title={submitVerification.isPending ? "Analyzing & Submitting..." : "Submit Verification Details"}
            variant="primary"
            onPress={handleSubmit}
            disabled={submitVerification.isPending}
          />
        </Card>
      )}

      {statusData && (
        <Card style={{ padding: 20, marginTop: 20 }} className="card-tint-statistics">
          <Text style={{ fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 16 }}>AI Verification Report</Text>
          
          <View style={{ marginBottom: 16, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: Theme.colors.border }}>
            <Text style={{ fontWeight: '700', fontSize: 14, marginBottom: 8 }}>Scoring Breakdown</Text>
            <View style={styles.scoreRow}>
              <Text style={styles.scoreRowLabel}>Document Validity Check (40% Weight)</Text>
              <Text style={[styles.scoreRowVal, { color: statusData.document_validity_score > 0 ? Theme.colors.success : Theme.colors.danger }]}>
                {statusData.document_validity_score !== undefined ? `${statusData.document_validity_score}%` : '0%'}
              </Text>
            </View>
            <View style={styles.scoreRow}>
              <Text style={styles.scoreRowLabel}>Aadhaar vs Deed Name Check (30% Weight)</Text>
              <Text style={[styles.scoreRowVal, { color: statusData.ownership_match_score > 0 ? Theme.colors.success : Theme.colors.danger }]}>
                {statusData.ownership_match_score !== undefined ? `${statusData.ownership_match_score}%` : '0%'}
              </Text>
            </View>
            <View style={styles.scoreRow}>
              <Text style={styles.scoreRowLabel}>Deed vs Tax Address Check (30% Weight)</Text>
              <Text style={[styles.scoreRowVal, { color: statusData.address_match_score > 0 ? Theme.colors.success : Theme.colors.danger }]}>
                {statusData.address_match_score !== undefined ? `${statusData.address_match_score}%` : '0%'}
              </Text>
            </View>
            <View style={[styles.scoreRow, { marginTop: 8, borderTopWidth: 1, borderTopColor: Theme.colors.border, paddingTop: 8 }]}>
              <Text style={[styles.scoreRowLabel, { fontWeight: '700' }]}>Total Verification Score</Text>
              <Text style={[styles.scoreRowVal, { fontWeight: '800', color: statusData.confidence_score >= 90 ? Theme.colors.success : statusData.confidence_score >= 70 ? Theme.colors.warning : Theme.colors.danger }]}>
                {statusData.confidence_score || 0}%
              </Text>
            </View>
          </View>

          <View style={{ marginBottom: 16, borderBottomWidth: 1, borderBottomColor: Theme.colors.border, paddingBottom: 12 }}>
            <Text style={{ fontWeight: '700', fontSize: 14, marginBottom: 8 }}>Aadhaar Details</Text>
            <Text style={styles.detailText}>Name: {statusData.aadhaar_name || statusData.aadhaar_extracted_name || 'N/A'}</Text>
            <Text style={styles.detailText}>Number: {statusData.aadhaar_number || statusData.aadhaar_extracted_number || 'N/A'}</Text>
            <Text style={styles.detailText}>Address: {statusData.aadhaar_address || statusData.aadhaar_extracted_address || 'N/A'}</Text>
          </View>

          <View style={{ marginBottom: 16, borderBottomWidth: 1, borderBottomColor: Theme.colors.border, paddingBottom: 12 }}>
            <Text style={{ fontWeight: '700', fontSize: 14, marginBottom: 8 }}>Property Deed Details</Text>
            <Text style={styles.detailText}>Owner Name: {statusData.property_owner_name || statusData.property_extracted_name || 'N/A'}</Text>
            <Text style={styles.detailText}>Registration Number: {statusData.property_registration_number || statusData.property_extracted_registration_number || 'N/A'}</Text>
            <Text style={styles.detailText}>Address: {statusData.property_address || statusData.property_extracted_address || 'N/A'}</Text>
          </View>

          <View style={{ marginBottom: 16, borderBottomWidth: 1, borderBottomColor: Theme.colors.border, paddingBottom: 12 }}>
            <Text style={{ fontWeight: '700', fontSize: 14, marginBottom: 8 }}>Tax Bill Details</Text>
            <Text style={styles.detailText}>Owner Name: {statusData.tax_bill_owner_name || statusData.tax_bill_extracted_name || 'N/A'}</Text>
            <Text style={styles.detailText}>Tax Bill Number: {statusData.tax_bill_number || 'N/A'}</Text>
            <Text style={styles.detailText}>Address: {statusData.tax_bill_address || statusData.tax_bill_extracted_address || 'N/A'}</Text>
          </View>

          <View style={{ marginBottom: 8 }}>
            <Text style={{ fontWeight: '700', fontSize: 14, marginBottom: 4 }}>Authenticity Status</Text>
            <Text style={styles.detailText}>Status: {statusData.verification_status || statusData.status || 'N/A'}</Text>
            {statusData.verification_date && (
              <Text style={styles.detailText}>Date Checked: {new Date(statusData.verification_date).toLocaleString()}</Text>
            )}
          </View>

          <View style={{ marginTop: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: Theme.colors.border }}>
            <Text style={{ fontWeight: '800', fontSize: 16, color: statusData.ai_decision === 'Reject' ? Theme.colors.danger : statusData.ai_decision === 'Admin_Review' ? Theme.colors.warning : Theme.colors.success }}>
              Final Decision: {statusData.ai_decision === 'Auto_Verify' ? 'VERIFIED' : statusData.ai_decision === 'Admin_Review' ? 'PENDING ADMIN REVIEW' : 'REJECTED'}
            </Text>
          </View>
        </Card>
      )}

      <LivenessCamera
        visible={showLivenessCamera}
        onClose={() => setShowLivenessCamera(false)}
        onCapture={(base64) => setSelfieDoc({ base64, uri: 'selfie.jpg' })}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  contentContainer: { padding: Theme.spacing.lg },
  scoreCard: { padding: Theme.spacing.xl, marginBottom: Theme.spacing.xl },
  scoreHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Theme.spacing.lg },
  scoreSubTitle: { fontFamily: Theme.typography.sans, fontSize: 12, fontWeight: '600', color: Theme.colors.textSecondary, textTransform: 'uppercase' },
  scoreTitle: { fontFamily: Theme.typography.sans, fontSize: 20, fontWeight: '700', color: Theme.colors.textPrimary, marginTop: 2 },
  scoreBody: { flexDirection: Platform.OS === 'web' ? 'row' : 'column', alignItems: 'center', gap: Theme.spacing.lg, marginBottom: Theme.spacing.md },
  scoreDetails: { flex: 1 },
  scorePoints: { fontFamily: Theme.typography.sans, fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 6 },
  scoreDescription: { fontFamily: Theme.typography.sans, fontSize: 13, color: Theme.colors.textSecondary, lineHeight: 18 },
  sectionHeader: { fontFamily: Theme.typography.sans, fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: Theme.spacing.md },
  documentRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Theme.colors.border },
  docLabel: { fontSize: 14, fontWeight: '700', color: Theme.colors.textPrimary },
  docDesc: { fontSize: 11, color: Theme.colors.textSecondary, marginTop: 2 },
  uploadBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: Theme.colors.primary, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12, minWidth: 140, justifyContent: 'center' },
  uploadBtnActive: { borderColor: Theme.colors.success, backgroundColor: 'rgba(76, 175, 80, 0.06)' },
  uploadBtnText: { color: Theme.colors.primary, fontSize: 12, fontWeight: '700' },
  uploadBtnTextActive: { color: Theme.colors.success },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 3 },
  scoreRowLabel: { fontSize: 12, color: Theme.colors.textSecondary },
  scoreRowVal: { fontSize: 13, fontWeight: '700' },
  detailText: { fontSize: 13, color: Theme.colors.textSecondary, marginVertical: 1.5 },
});
