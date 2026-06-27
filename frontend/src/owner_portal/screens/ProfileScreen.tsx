import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  Switch,
  Platform,
  useWindowDimensions,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import {
  ShieldCheck,
  Building,
  Star,
  Zap,
  Upload,
  FileCheck,
  Settings,
  Lock,
  ChevronRight,
  EyeOff,
  Bot,
  CheckCircle2,
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { Theme } from '../constants/dashboardTheme';
import { useApp } from '../context/AppContext';
import { Card, Button, Badge, TrustScoreRing, ScoreBadge } from '../components/DashboardComponents';

type ProfileTab = 'documents' | 'settings';

export const ProfileScreen: React.FC = () => {
  const {
    properties,
    trustScore,
    reputationScore,
    reviews,
    ownerProfile,
    verificationStatus,
    getVerificationStats,
    getPropertyTrustCategory,
    uploadAvatar,
  } = useApp();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= 768;

  const [activeTab, setActiveTab] = useState<ProfileTab>('documents');
  const [panBase64, setPanBase64] = useState<string | null>(null);
  const [aadhaarBase64, setAadhaarBase64] = useState<string | null>(null);
  const [propertyBase64, setPropertyBase64] = useState<string | null>(null);
  const [submittingVerification, setSubmittingVerification] = useState(false);
  
  const [notifySms, setNotifySms] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [autoApproveShield, setAutoApproveShield] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [pwdModalVisible, setPwdModalVisible] = useState(false);
  const [intModalVisible, setIntModalVisible] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');

  const stats = getVerificationStats();
  const totalProperties = properties.length;
  const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length || 0;
  const avgPropertyTrust =
    properties.length > 0
      ? Math.round(properties.reduce((sum, p) => sum + p.trustScore, 0) / properties.length)
      : trustScore;

  const handlePickAvatar = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permissionResult.granted === false) {
        alert("You've refused to allow this app to access your photos!");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setUploadingAvatar(true);
        const base64Img = `data:image/jpeg;base64,${result.assets[0].base64}`;
        await uploadAvatar(base64Img);
      }
    } catch (e) {
      console.error(e);
      alert('Error uploading avatar');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handlePickDocument = async (setter: (b64: string) => void) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.5,
        base64: true,
      });
      if (!result.canceled && result.assets[0].base64) {
        setter(`data:image/jpeg;base64,${result.assets[0].base64}`);
      }
    } catch(e) {
      Alert.alert('Error', 'Failed to pick document');
    }
  };

  const handleSubmitVerification = async () => {
    if (!panBase64 || !aadhaarBase64 || !propertyBase64) {
      Alert.alert('Missing Documents', 'Please upload PAN, Aadhaar, and Property documents.');
      return;
    }
    setSubmittingVerification(true);
    try {
      // @ts-ignore
      const { ownerServices } = await import('../../api/ownerServices');
      await ownerServices.submitVerification({
        pan_base64: panBase64,
        aadhaar_base64: aadhaarBase64,
        property_base64: propertyBase64
      });
      Alert.alert('Submitted!', 'Documents submitted. AI Verification is running...');
    } catch(e) {
      Alert.alert('Error', 'Verification submission failed');
    } finally {
      setSubmittingVerification(false);
    }
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Card style={styles.headerCard} elevated className="card-tint-property">
        <View style={[styles.headerRow, isLargeScreen && styles.rowLayout]}>
          <View style={styles.profileSection}>
            <TouchableOpacity style={styles.avatarWrapper} onPress={handlePickAvatar} activeOpacity={0.8} disabled={uploadingAvatar}>
              <Image 
                source={{ uri: ownerProfile.avatar !== 'null' ? ownerProfile.avatar : 'https://ui-avatars.com/api/?name=' + ownerProfile.name + '&background=e2e8f0&color=64748b' }} 
                style={[styles.profileAvatar, uploadingAvatar && { opacity: 0.5 }]} 
              />
              <View style={styles.verifiedCheckBadge}>
                {ownerProfile.avatar !== 'null' ? (
                  <ShieldCheck color="#FFFFFF" size={14} />
                ) : (
                  <Upload color="#FFFFFF" size={14} />
                )}
              </View>
              {ownerProfile.avatar === 'null' && (
                <View style={styles.uploadRequiredBadge}>
                  <Text style={styles.uploadRequiredText}>UPLOAD REQUIRED</Text>
                </View>
              )}
            </TouchableOpacity>
            <View style={styles.infoCol}>
              <View style={styles.nameRow}>
                <Text style={styles.profileName}>{ownerProfile.name}</Text>
                {ownerProfile.is_verified && <Badge text="TRUSTED OWNER" type="success" dot />}
                {ownerProfile.is_verified && <Badge text="AI VERIFIED" type="primary" dot />}
              </View>
              <Text style={styles.profileRole}>Property Owner · RentShield Platform</Text>
              <View style={styles.scoreBadgeRow}>
                <ScoreBadge label="Trust" score={trustScore} size="small" />
                <ScoreBadge label="Portfolio" score={avgPropertyTrust} size="small" />
              </View>
            </View>
          </View>

          <View style={styles.reputationBox}>
            <TrustScoreRing score={trustScore} size={100} sublabel={getPropertyTrustCategory(trustScore)} />
            <View style={styles.repIndicator}>
              <Zap color={Theme.colors.warning} size={12} style={{ marginRight: 4 }} />
              <Text style={styles.repIndicatorText}>{reputationScore} REP</Text>
            </View>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCol}>
            <Building color={Theme.colors.primary} size={18} />
            <Text style={styles.statVal}>{totalProperties}</Text>
            <Text style={styles.statLabel}>Properties</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCol}>
            <Star color={Theme.colors.warning} size={18} />
            <Text style={styles.statVal}>{avgRating.toFixed(1)}</Text>
            <Text style={styles.statLabel}>Avg Rating</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCol}>
            <CheckCircle2 color={Theme.colors.success} size={18} />
            <Text style={styles.statVal}>{stats.verified}</Text>
            <Text style={styles.statLabel}>Verified</Text>
          </View>
        </View>
      </Card>

      <Card style={styles.summaryCard} className="card-tint-trust">
        <Text style={styles.sectionTitle}>Verification Summary</Text>
        <View style={styles.summaryGrid}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{stats.verified}</Text>
            <Text style={styles.summaryLabel}>Verified</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: Theme.colors.warning }]}>{stats.expiringSoon}</Text>
            <Text style={styles.summaryLabel}>Expiring</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: Theme.colors.primary }]}>{stats.pendingVerification}</Text>
            <Text style={styles.summaryLabel}>Pending</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: Theme.colors.danger }]}>{stats.rejected}</Text>
            <Text style={styles.summaryLabel}>Rejected</Text>
          </View>
        </View>
      </Card>

      <Card style={styles.privacyCard}>
        <View style={styles.privacyHeader}>
          <EyeOff color={Theme.colors.primary} size={20} />
          <View style={styles.privacyHeaderText}>
            <Text style={styles.sectionTitle}>Contact Privacy</Text>
            <Text style={styles.privacyDesc}>
              Your contact details are private and never shown to tenants on listings, search, or recommendations.
            </Text>
          </View>
        </View>
        <View style={styles.privacyRows}>
          <View style={styles.privacyRow}>
            <Text style={styles.privacyLabel}>Email</Text>
            <Text style={styles.privacyMasked}>{ownerProfile.email.replace(/(.{2}).*(@.*)/, '$1••••••$2')}</Text>
            <Badge text="Owner Only" type="neutral" />
          </View>
          <View style={styles.privacyRow}>
            <Text style={styles.privacyLabel}>Phone</Text>
            <Text style={styles.privacyMasked}>{ownerProfile.phone.replace(/\d(?=\d{4})/g, '•')}</Text>
            <Badge text="Owner Only" type="neutral" />
          </View>
        </View>
        <Text style={styles.privacyFootnote}>Tenants can reach you via Chat and Book Appointment only.</Text>
      </Card>

      <View style={styles.tabsRow}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'documents' && styles.tabBtnActive]}
          onPress={() => setActiveTab('documents')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabBtnText, activeTab === 'documents' && styles.tabBtnTextActive]}>Credentials</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'settings' && styles.tabBtnActive]}
          onPress={() => setActiveTab('settings')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabBtnText, activeTab === 'settings' && styles.tabBtnTextActive]}>Settings</Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'documents' ? (
        <Card style={styles.tabContentCard} className="card-tint-statistics">
          <Text style={styles.tabHeader}>Verification Document Vault</Text>
          <Text style={styles.tabSubtitle}>AI-validated credentials for automated property verification.</Text>

          <View style={styles.aiOwnerRow}>
            <View style={[styles.aiOwnerIcon, { backgroundColor: verificationStatus.aiVerified ? 'rgba(16, 185, 129, 0.10)' : 'rgba(245, 158, 11, 0.10)' }]}>
              <Bot color={verificationStatus.aiVerified ? Theme.colors.success : Theme.colors.warning} size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.docTitle}>AI Owner Verification</Text>
              <Text style={styles.docDesc}>Fully automated — no manual admin approval required.</Text>
            </View>
            <Badge text={verificationStatus.aiVerified ? 'VERIFIED' : 'PENDING'} type={verificationStatus.aiVerified ? 'success' : 'warning'} />
          </View>

          <View style={styles.documentList}>
            {ownerProfile.is_verified ? (
              <View style={{alignItems: 'center', padding: 20}}>
                <CheckCircle2 color={Theme.colors.success} size={48} style={{marginBottom: 16}}/>
                <Text style={{fontSize: 18, fontWeight: '700', color: Theme.colors.success, marginBottom: 8}}>You are a Trusted Owner!</Text>
                <Text style={{fontSize: 14, color: Theme.colors.textSecondary, textAlign: 'center'}}>Your PAN, Aadhaar, and Property documents have been successfully verified by our AI.</Text>
              </View>
            ) : (
              <>
                <View style={styles.documentRow}>
                  <View style={styles.docLeft}>
                    <FileCheck color={panBase64 ? Theme.colors.success : Theme.colors.textMuted} size={20} style={{ marginRight: Theme.spacing.md }} />
                    <View>
                      <Text style={styles.docTitle}>PAN Card</Text>
                      <Text style={styles.docDesc}>Used for identity and tax verification.</Text>
                    </View>
                  </View>
                  {panBase64 ? <Badge text="UPLOADED" type="success" /> : <Button title="Upload" icon={Upload} variant="outline" size="small" onPress={() => handlePickDocument(setPanBase64)} />}
                </View>

                <View style={styles.documentRow}>
                  <View style={styles.docLeft}>
                    <FileCheck color={aadhaarBase64 ? Theme.colors.success : Theme.colors.textMuted} size={20} style={{ marginRight: Theme.spacing.md }} />
                    <View>
                      <Text style={styles.docTitle}>Aadhaar Card</Text>
                      <Text style={styles.docDesc}>Used for biometric and address verification.</Text>
                    </View>
                  </View>
                  {aadhaarBase64 ? <Badge text="UPLOADED" type="success" /> : <Button title="Upload" icon={Upload} variant="outline" size="small" onPress={() => handlePickDocument(setAadhaarBase64)} />}
                </View>

                <View style={styles.documentRow}>
                  <View style={styles.docLeft}>
                    <FileCheck color={propertyBase64 ? Theme.colors.success : Theme.colors.textMuted} size={20} style={{ marginRight: Theme.spacing.md }} />
                    <View>
                      <Text style={styles.docTitle}>Property Ownership Document</Text>
                      <Text style={styles.docDesc}>Title deed or registry papers.</Text>
                    </View>
                  </View>
                  {propertyBase64 ? <Badge text="UPLOADED" type="success" /> : <Button title="Upload" icon={Upload} variant="outline" size="small" onPress={() => handlePickDocument(setPropertyBase64)} />}
                </View>

                <View style={{marginTop: 16}}>
                  <Button title={submittingVerification ? "Processing..." : "Submit for AI Verification"} variant="primary" disabled={!panBase64 || !aadhaarBase64 || !propertyBase64 || submittingVerification} onPress={handleSubmitVerification} />
                </View>
              </>
            )}
          </View>
        </Card>
      ) : (
        <Card style={styles.tabContentCard} className="card-tint-statistics">
          <Text style={styles.tabHeader}>Account Settings</Text>
          <Text style={styles.tabSubtitle}>Manage notifications and automated AI workflows.</Text>

          <View style={styles.settingsList}>
            <View style={styles.settingsRow}>
              <View style={styles.settingsLabelCol}>
                <Text style={styles.settingTitle}>SMS Tenant Inquiries</Text>
                <Text style={styles.settingDesc}>Receive texts when tenants request booking slots.</Text>
              </View>
              <Switch
                value={notifySms}
                onValueChange={setNotifySms}
                trackColor={{ false: '#CBD5E1', true: '#BFDBFE' }}
                thumbColor={notifySms ? Theme.colors.primary : '#94A3B8'}
              />
            </View>

            <View style={styles.settingsRow}>
              <View style={styles.settingsLabelCol}>
                <Text style={styles.settingTitle}>Email Summary Reports</Text>
                <Text style={styles.settingDesc}>Weekly analytics highlights on listing views.</Text>
              </View>
              <Switch
                value={notifyEmail}
                onValueChange={setNotifyEmail}
                trackColor={{ false: '#CBD5E1', true: '#BFDBFE' }}
                thumbColor={notifyEmail ? Theme.colors.primary : '#94A3B8'}
              />
            </View>

            <View style={styles.settingsRow}>
              <View style={styles.settingsLabelCol}>
                <Text style={styles.settingTitle}>Automated AI Fraud Precheck</Text>
                <Text style={styles.settingDesc}>Let AI automatically validate listings against registry records.</Text>
              </View>
              <Switch
                value={autoApproveShield}
                onValueChange={setAutoApproveShield}
                trackColor={{ false: '#CBD5E1', true: '#BFDBFE' }}
                thumbColor={autoApproveShield ? Theme.colors.primary : '#94A3B8'}
              />
            </View>

            <TouchableOpacity style={styles.settingsLinkRow} activeOpacity={0.7} onPress={() => setPwdModalVisible(true)}>
              <View style={styles.settingsLinkLeft}>
                <Lock color={Theme.colors.textSecondary} size={18} style={{ marginRight: Theme.spacing.md }} />
                <Text style={styles.settingsLinkLabel}>Password & Security</Text>
              </View>
              <ChevronRight color={Theme.colors.textMuted} size={18} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.settingsLinkRow} activeOpacity={0.7} onPress={() => setIntModalVisible(true)}>
              <View style={styles.settingsLinkLeft}>
                <Settings color={Theme.colors.textSecondary} size={18} style={{ marginRight: Theme.spacing.md }} />
                <Text style={styles.settingsLinkLabel}>Platform Integrations</Text>
              </View>
              <ChevronRight color={Theme.colors.textMuted} size={18} />
            </TouchableOpacity>
          </View>
        </Card>
      )}

      {/* Password Modal */}
      <Modal visible={pwdModalVisible} animationType="slide" transparent={true} onRequestClose={() => setPwdModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Password & Security</Text>
            <Text style={styles.modalDesc}>Update your account password. For security, please enter your current password first.</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Current Password</Text>
              <TextInput 
                style={styles.textInput} 
                secureTextEntry 
                value={currentPwd}
                onChangeText={setCurrentPwd}
                placeholder="Enter current password"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>New Password</Text>
              <TextInput 
                style={styles.textInput} 
                secureTextEntry 
                value={newPwd}
                onChangeText={setNewPwd}
                placeholder="Enter new password"
              />
            </View>
            
            <View style={styles.modalBtnRow}>
              <Button title="Cancel" variant="outline" onPress={() => setPwdModalVisible(false)} />
              <Button 
                title="Update" 
                variant="primary" 
                onPress={() => {
                  if(!currentPwd || !newPwd) return Alert.alert('Error', 'Please fill all fields');
                  Alert.alert('Success', 'Password updated successfully');
                  setCurrentPwd('');
                  setNewPwd('');
                  setPwdModalVisible(false);
                }} 
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Integrations Modal */}
      <Modal visible={intModalVisible} animationType="slide" transparent={true} onRequestClose={() => setIntModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Platform Integrations</Text>
            <Text style={styles.modalDesc}>Connect third-party apps to streamline your workflow.</Text>
            
            <View style={styles.integrationRow}>
              <View>
                <Text style={styles.integrationTitle}>Google Calendar</Text>
                <Text style={styles.integrationDesc}>Sync appointments automatically.</Text>
              </View>
              <Button title="Connect" variant="outline" size="small" onPress={() => Alert.alert('Coming Soon', 'Google Calendar integration is coming soon!')} />
            </View>
            
            <View style={styles.integrationRow}>
              <View>
                <Text style={styles.integrationTitle}>Stripe Connect</Text>
                <Text style={styles.integrationDesc}>Receive payments directly to your bank.</Text>
              </View>
              <Button title="Connect" variant="outline" size="small" onPress={() => Alert.alert('Coming Soon', 'Stripe integration is coming soon!')} />
            </View>

            <View style={{ marginTop: 24, alignItems: 'center' }}>
              <Button title="Close" variant="secondary" onPress={() => setIntModalVisible(false)} />
            </View>
          </View>
        </View>
      </Modal>

    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  contentContainer: { padding: Theme.spacing.lg },
  headerCard: { padding: Theme.spacing.xl, marginBottom: Theme.spacing.lg },
  headerRow: { gap: Theme.spacing.lg, paddingBottom: Theme.spacing.xl, borderBottomWidth: 1, borderBottomColor: 'rgba(255, 255, 255, 0.20)' },
  rowLayout: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  profileSection: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  avatarWrapper: { position: 'relative', marginRight: Theme.spacing.lg },
  profileAvatar: { width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: 'rgba(37, 99, 235, 0.20)' },
  verifiedCheckBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: Theme.colors.success,
    borderRadius: Theme.radius.round,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.40)',
  },
  uploadRequiredBadge: {
    position: 'absolute',
    top: -8,
    right: -24,
    backgroundColor: Theme.colors.danger,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  uploadRequiredText: {
    fontFamily: Theme.typography.sans,
    fontSize: 9,
    color: '#fff',
    fontWeight: '800',
  },
  infoCol: { flex: 1 },
  nameRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 4 },
  profileName: { fontFamily: Theme.typography.sans, fontSize: 22, fontWeight: '800', color: Theme.colors.textPrimary, letterSpacing: -0.3 },
  profileRole: { fontFamily: Theme.typography.sans, fontSize: 13, color: Theme.colors.textSecondary, marginBottom: Theme.spacing.sm },
  scoreBadgeRow: { flexDirection: 'row', gap: Theme.spacing.sm },
  reputationBox: { alignItems: 'center', gap: Theme.spacing.sm },
  repIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.lightWarning,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: Theme.radius.round,
  },
  repIndicatorText: { color: '#B45309', fontSize: 10, fontWeight: '800' },
  statsRow: { flexDirection: 'row', paddingTop: Theme.spacing.xl, alignItems: 'center' },
  statCol: { alignItems: 'center', flex: 1 },
  statDivider: { width: 1, height: 40, backgroundColor: 'rgba(255, 255, 255, 0.20)' },
  statVal: { fontFamily: Theme.typography.sans, fontSize: 18, fontWeight: '800', color: Theme.colors.textPrimary, marginTop: 6 },
  statLabel: { fontFamily: Theme.typography.sans, fontSize: 11, color: Theme.colors.textSecondary, fontWeight: '500', marginTop: 2 },
  summaryCard: { padding: Theme.spacing.lg, marginBottom: Theme.spacing.lg },
  sectionTitle: { fontFamily: Theme.typography.sans, fontSize: 15, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: Theme.spacing.md },
  summaryGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryItem: { alignItems: 'center', flex: 1 },
  summaryValue: { fontFamily: Theme.typography.sans, fontSize: 22, fontWeight: '800', color: Theme.colors.textPrimary },
  summaryLabel: { fontFamily: Theme.typography.sans, fontSize: 11, color: Theme.colors.textSecondary, marginTop: 4 },
  privacyCard: { padding: Theme.spacing.lg, marginBottom: Theme.spacing.lg, backgroundColor: 'rgba(37, 99, 235, 0.08)', borderColor: 'rgba(37, 99, 235, 0.20)', borderWidth: 1 },
  privacyHeader: { flexDirection: 'row', gap: Theme.spacing.md, marginBottom: Theme.spacing.md },
  privacyHeaderText: { flex: 1 },
  privacyDesc: { fontFamily: Theme.typography.sans, fontSize: 12, color: Theme.colors.textSecondary, lineHeight: 17, marginTop: 2 },
  privacyRows: { gap: Theme.spacing.sm, marginBottom: Theme.spacing.sm },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    padding: Theme.spacing.md,
    borderRadius: Theme.radius.medium,
    gap: Theme.spacing.sm,
  },
  privacyLabel: { fontFamily: Theme.typography.sans, fontSize: 12, fontWeight: '600', color: Theme.colors.textSecondary, width: 48 },
  privacyMasked: { fontFamily: Theme.typography.sans, fontSize: 13, fontWeight: '600', color: Theme.colors.textPrimary, flex: 1 },
  privacyFootnote: { fontFamily: Theme.typography.sans, fontSize: 11, color: Theme.colors.textMuted, fontStyle: 'italic' },
  tabsRow: { flexDirection: 'row', marginBottom: Theme.spacing.lg, gap: Theme.spacing.sm },
  tabBtn: {
    flex: 1,
    paddingVertical: Theme.spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.30)',
    borderRadius: Theme.radius.medium,
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.15)',
    alignItems: 'center',
  },
  tabBtnActive: { borderColor: Theme.colors.primary, backgroundColor: 'rgba(37, 99, 235, 0.12)' },
  tabBtnText: { fontFamily: Theme.typography.sans, fontSize: 13, fontWeight: '600', color: Theme.colors.textSecondary },
  tabBtnTextActive: { color: Theme.colors.primary, fontWeight: '700' },
  tabContentCard: { padding: Theme.spacing.xl },
  tabHeader: { fontFamily: Theme.typography.sans, fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 4 },
  tabSubtitle: { fontFamily: Theme.typography.sans, fontSize: 12, color: Theme.colors.textSecondary, marginBottom: Theme.spacing.xl },
  aiOwnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(37, 99, 235, 0.05)',
    padding: Theme.spacing.md,
    borderRadius: Theme.radius.medium,
    marginBottom: Theme.spacing.lg,
    gap: Theme.spacing.sm,
  },
  aiOwnerIcon: { width: 40, height: 40, borderRadius: Theme.radius.medium, justifyContent: 'center', alignItems: 'center' },
  documentList: { gap: Theme.spacing.xs },
  documentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.20)',
  },
  docLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 8 },
  docTitle: { fontFamily: Theme.typography.sans, fontSize: 13, fontWeight: '700', color: Theme.colors.textPrimary },
  docDesc: { fontFamily: Theme.typography.sans, fontSize: 11, color: Theme.colors.textSecondary, marginTop: 2, lineHeight: 14 },
  settingsList: { gap: Theme.spacing.xs },
  settingsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.20)',
  },
  settingsLabelCol: { flex: 1, paddingRight: Theme.spacing.lg },
  settingTitle: { fontFamily: Theme.typography.sans, fontSize: 13, fontWeight: '700', color: Theme.colors.textPrimary },
  settingDesc: { fontFamily: Theme.typography.sans, fontSize: 11, color: Theme.colors.textSecondary, marginTop: 2, lineHeight: 15 },
  settingsLinkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.20)',
  },
  settingsLinkLeft: { flexDirection: 'row', alignItems: 'center' },
  settingsLinkLabel: { fontFamily: Theme.typography.sans, fontSize: 13, color: Theme.colors.textPrimary, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: Theme.spacing.xl },
  modalContent: { backgroundColor: '#fff', padding: Theme.spacing.xl, borderRadius: Theme.radius.large, width: '100%', maxWidth: 400 },
  modalTitle: { fontFamily: Theme.typography.sans, fontSize: 18, fontWeight: '800', color: Theme.colors.textPrimary, marginBottom: 8 },
  modalDesc: { fontFamily: Theme.typography.sans, fontSize: 12, color: Theme.colors.textSecondary, marginBottom: 24, lineHeight: 18 },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontFamily: Theme.typography.sans, fontSize: 12, fontWeight: '600', color: Theme.colors.textPrimary, marginBottom: 8 },
  textInput: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: Theme.radius.medium, padding: 12, fontFamily: Theme.typography.sans, fontSize: 14 },
  modalBtnRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 16 },
  integrationRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  integrationTitle: { fontFamily: Theme.typography.sans, fontSize: 14, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 4 },
  integrationDesc: { fontFamily: Theme.typography.sans, fontSize: 11, color: Theme.colors.textSecondary },
});
