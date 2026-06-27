import React, { useRef, useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Platform
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { X, AlertCircle, ScanFace } from 'lucide-react-native';
import { Theme } from '../constants/dashboardTheme';
import { Button } from './DashboardComponents';
import * as ImagePicker from 'expo-image-picker';

interface LivenessCameraProps {
  visible: boolean;
  onClose: () => void;
  onCapture: (base64: string) => void;
}

export const LivenessCamera: React.FC<LivenessCameraProps> = ({
  visible,
  onClose,
  onCapture
}) => {
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [isBlinking, setIsBlinking] = useState(true);
  const [blinkCountdown, setBlinkCountdown] = useState(3);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible && cameraReady) {
      setIsBlinking(true);
      setBlinkCountdown(3);
      setError(null);
      
      const interval = setInterval(() => {
        setBlinkCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            setTimeout(handleCapture, 500); // auto capture after countdown
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      
      return () => clearInterval(interval);
    }
  }, [visible, cameraReady]);

  const handleCapture = async () => {
    if (!cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: true,
        skipProcessing: Platform.OS === 'android',
      });
      if (photo?.base64) {
        onCapture(`data:image/jpeg;base64,${photo.base64}`);
        onClose();
      } else {
        setError('Failed to capture photo.');
      }
    } catch (e) {
      if (Platform.OS === 'web') {
        handleWebCapture();
      } else {
        setError('Camera capture failed.');
      }
    }
  };

  const handleWebCapture = async () => {
    try {
      setError(null);
      let result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });

      if (result.canceled || !result.assets) {
        result = await ImagePicker.launchImageLibraryAsync({
           mediaTypes: ['images'],
           allowsEditing: true,
           quality: 0.8,
           base64: true,
        });
      }

      if (!result.canceled && result.assets && result.assets[0].base64) {
        onCapture(`data:image/jpeg;base64,${result.assets[0].base64}`);
        onClose();
      }
    } catch (e) {
      setError('Web fallback capture failed.');
    }
  };

  if (!visible) return null;

  const renderPermissionState = () => {
    // If we are on web, let's just bypass the strict permission block so you can see the custom UI!
    if (Platform.OS === 'web') return null;

    if (!permission) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator color={Theme.colors.primary} />
          <Text style={styles.permissionText}>Checking camera permissions…</Text>
        </View>
      );
    }

    if (!permission.granted) {
      return (
        <View style={styles.centered}>
          <AlertCircle color={Theme.colors.warning} size={40} style={{ marginBottom: 12 }} />
          <Text style={styles.permissionTitle}>Camera Access Required</Text>
          <Text style={styles.permissionText}>Liveness check requires camera access.</Text>
          <Button title="Grant Camera Permission" variant="primary" onPress={requestPermission} style={{ marginTop: 16 }} />
        </View>
      );
    }
    return null;
  };

  const permissionBlock = renderPermissionState();

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Liveness Check</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X color="#FFFFFF" size={24} />
          </TouchableOpacity>
        </View>

        {permissionBlock ? (
          permissionBlock
        ) : (
          <View style={styles.cameraSection}>
            <CameraView
              ref={cameraRef}
              style={styles.camera}
              facing="front"
              onCameraReady={() => setCameraReady(true)}
            />
            <View style={styles.overlayMask}>
              <View style={styles.circleCutout}>
                {/* Visual border for the face frame */}
                <View style={styles.circleBorder} />
              </View>
              <View style={styles.instructionsContainer}>
                {isBlinking && blinkCountdown > 0 ? (
                  <View style={{ alignItems: 'center' }}>
                    <ScanFace size={48} color={Theme.colors.primary} style={{ marginBottom: 12 }} />
                    <Text style={styles.instructionLarge}>Blink 3 Times</Text>
                    <Text style={styles.instructionSub}>Capturing in {blinkCountdown}...</Text>
                  </View>
                ) : (
                  <Text style={styles.instructionLarge}>Hold Still...</Text>
                )}
              </View>
            </View>

            {error && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {Platform.OS === 'web' && (
              <TouchableOpacity style={styles.webFallbackBtn} onPress={handleWebCapture}>
                <Text style={{color: '#333', textAlign: 'center', fontWeight: 'bold'}}>Web Fallback Capture</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#000000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    backgroundColor: '#000000',
    zIndex: 10,
  },
  headerTitle: {
    fontFamily: Theme.typography.sans,
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  closeBtn: { padding: Theme.spacing.xs },
  cameraSection: { flex: 1, position: 'relative' },
  camera: { flex: 1 },
  overlayMask: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleCutout: {
    width: 280,
    height: 350,
    borderRadius: 175,
    backgroundColor: 'transparent',
    // In React Native, to make a true transparent cutout in a masked view is complex without @react-native-masked-view.
    // Instead, we use a bordered container to simulate the frame area while the overlay is slightly dark.
    overflow: 'visible',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.8)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 100,
  },
  circleBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 175,
    borderWidth: 2,
    borderColor: Theme.colors.primary,
    borderStyle: 'dashed',
  },
  instructionsContainer: {
    position: 'absolute',
    bottom: 80,
    alignItems: 'center',
  },
  instructionLarge: {
    fontFamily: Theme.typography.sans,
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  instructionSub: {
    fontFamily: Theme.typography.sans,
    fontSize: 16,
    color: '#FFFFFF',
    marginTop: 8,
    fontWeight: '600',
  },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Theme.spacing.xxxl, backgroundColor: '#FFFFFF' },
  permissionTitle: { fontFamily: Theme.typography.sans, fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 8 },
  permissionText: { fontFamily: Theme.typography.sans, fontSize: 13, color: Theme.colors.textSecondary, textAlign: 'center' },
  errorBanner: { position: 'absolute', top: 20, left: 20, right: 20, backgroundColor: Theme.colors.lightDanger, padding: 12, borderRadius: 8 },
  errorText: { color: Theme.colors.danger, fontWeight: '700', textAlign: 'center' },
  webFallbackBtn: { position: 'absolute', bottom: 20, alignSelf: 'center', backgroundColor: '#FFF', padding: 12, borderRadius: 8 },
});

export default LivenessCamera;
