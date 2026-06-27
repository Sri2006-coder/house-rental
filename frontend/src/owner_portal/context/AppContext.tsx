import React, { createContext, useState, useContext, useEffect, useCallback, useRef } from 'react';
import { ownerServices } from '../../api/ownerServices';
import {
  AI_PIPELINE_SEQUENCE,
  buildWatermarkMetadata,
  calculateDaysRemaining,
  computeDescriptionCompleteness,
  calculateExpiresAt,
  calculateListingHealthScore,
  calculatePropertyTrustScore,
  computeDelistingState,
  computeVerificationFreshness,
  computeVerificationStats,
  daysSinceVerification,
  getExpiryNotificationType,
  getHealthScoreCategory,
  getTrustScoreCategory,
  isPropertyTenantVisible,
  normalizePipelineStatus,
  simulateAIValidation,
  toISODate,
  type PropertyListingStatus,
  type PropertyPipelineStatus,
  type PropertyVerificationState,
  type PropertyVisibility,
  type ScoreCategory,
  type VerificationImage,
  type VerificationRecord,
  type VerificationStats,
  type VerificationStatusHistoryEntry,
} from '../utils/verificationHelpers';

// Re-export types for consumers
export type {
  PropertyListingStatus,
  PropertyPipelineStatus,
  PropertyVerificationState,
  PropertyVisibility,
  ScoreCategory,
  VerificationImage,
  VerificationRecord,
  VerificationStats,
};

export interface Property {
  id: string;
  name: string;
  location: string;
  rent: string;
  /** Automated AI pipeline stage */
  status: PropertyPipelineStatus;
  image: string;
  views: number;
  favorites: number;
  appointments: number;
  rating: number;
  reviewsCount: number;
  description: string;
  imageCount: number;
  publishedAt: string;
  expiresAt: string;
  daysRemaining: number;
  listingStatus: PropertyListingStatus;
  visibility: PropertyVisibility;
  verificationState: PropertyVerificationState;
  trustScore: number;
  listingHealthScore: number;
  complaintCount: number;
  lastVerifiedAt: string | null;
  previousVerifiedAt: string | null;
  verificationHistory: VerificationRecord[];
  duplicateRisk: boolean;
  expiryNotified7: boolean;
  expiryNotified3: boolean;
  expiryNotified0: boolean;
  deposit?: string;
  bedrooms?: number;
  bathrooms?: number;
  area_sqft?: number;
  furnishing?: string;
  parking?: string;
  pet_friendly?: boolean;
  property_type?: string;
  amenities?: string[];
}

export interface Appointment {
  id: string;
  userName: string;
  propertyName: string;
  date: string;
  time: string;
  status: 'Upcoming' | 'Pending' | 'Approved' | 'Completed' | 'Cancelled' | 'Rescheduled' | 'Rejected';
}

export interface ChatMessage {
  id: string;
  sender: 'owner' | 'user';
  text: string;
  time: string;
}

export interface Conversation {
  id: string;
  userName: string;
  avatar: string;
  lastMessage: string;
  unreadCount: number;
  typing: boolean;
  messages: ChatMessage[];
}

export interface Review {
  id: string;
  userName: string;
  rating: number;
  text: string;
  date: string;
  propertyName: string;
  reply?: string;
}

export type NotificationType =
  | 'all'
  | 'appointments'
  | 'reviews'
  | 'verification'
  | 'propertyUpdates'
  | 'expiryWarning7'
  | 'expiryWarning3'
  | 'expired'
  | 'verificationRequired'
  | 'verificationSuccess'
  | 'verificationFailed'
  | 'trustScoreChange';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  description: string;
  time: string;
  read: boolean;
  propertyId?: string;
}

export interface VerificationStatus {
  email: boolean;
  mobile: boolean;
  aadhaar: boolean;
  aiVerified: boolean;
  /** @deprecated Synced with aiVerified for legacy screens */
  admin: boolean;
}

export interface OwnerProfile {
  name: string;
  email: string;
  phone: string;
  avatar: string;
  is_verified?: boolean;
}

export interface FraudMetrics {
  score: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  duplicateCount: number;
  complaints: number;
}

export interface AddPropertyInput {
  name: string;
  location: string;
  rent: string;
  status?: PropertyPipelineStatus;
  image: string;
  description?: string;
  imageCount?: number;
  deposit?: string;
  bedrooms?: number;
  bathrooms?: number;
  area_sqft?: number;
  furnishing?: string;
  parking?: string;
  pet_friendly?: boolean;
  property_type?: string;
  amenities?: string[];
}

export interface ReVerifyImageInput {
  uri: string;
  type: VerificationImage['type'];
}

interface AppContextProps {
  activeScreen: string;
  setActiveScreen: (screen: string) => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  properties: Property[];
  tenantVisibleProperties: Property[];
  addProperty: (property: AddPropertyInput) => void;
  deleteProperty: (id: string) => void;
  updatePropertyStatus: (id: string, status: PropertyPipelineStatus) => void;
  reVerifyProperty: (propertyId: string, images: ReVerifyImageInput[]) => Promise<void>;
  processPropertyPipeline: (propertyId: string) => void;
  isReVerifying: boolean;
  appointments: Appointment[];
  updateAppointmentStatus: (id: string, status: string, options?: { rescheduled_date: string, rescheduled_time: string }) => Promise<void>;
  conversations: Conversation[];
  sendChatMessage: (conversationId: string, text: string) => void;
  reviews: Review[];
  replyToReview: (reviewId: string, replyText: string) => void;
  notifications: Notification[];
  markAllNotificationsRead: () => void;
  addNotification: (notification: Omit<Notification, 'id' | 'read'>) => void;
  verificationStatus: VerificationStatus;
  updateVerification: (type: keyof VerificationStatus, val: boolean) => void;
  ownerProfile: OwnerProfile;
  trustScore: number;
  reputationScore: number;
  fraudMetrics: FraudMetrics;
  updateFraudScore: (score: number) => void;
  getVerificationStats: () => VerificationStats;
  getPropertyTrustCategory: (score: number) => ScoreCategory;
  getPropertyHealthCategory: (score: number) => ScoreCategory;
  isPropertyTenantVisible: (property: Property) => boolean;
  refreshPropertyExpiry: () => void;
  uploadAvatar: (base64Image: string) => Promise<void>;
}

const AppContext = createContext<AppContextProps | undefined>(undefined);

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function enrichProperty(base: Omit<Property, 'daysRemaining'>): Property {
  const delisting = computeDelistingState(base.publishedAt);
  const expiresAt = base.expiresAt ?? calculateExpiresAt(base.publishedAt);
  const daysRemaining = calculateDaysRemaining(expiresAt);
  return {
    ...base,
    expiresAt,
    daysRemaining,
    listingStatus: delisting.listingStatus,
    visibility: delisting.visibility,
  };
}

function buildPropertyScores(
  property: Property,
  verifiedOwner: boolean,
  overrides?: Partial<Pick<Property, 'trustScore' | 'listingHealthScore' | 'lastVerifiedAt'>>
): Pick<Property, 'trustScore' | 'listingHealthScore'> {
  const lastVerified = overrides?.lastVerifiedAt ?? property.lastVerifiedAt;
  const trustScore =
    overrides?.trustScore ??
    calculatePropertyTrustScore({
      recentVerification: property.verificationState === 'Verified',
      activeListing: property.listingStatus === 'Active' || property.listingStatus === 'Expiring Soon',
      noComplaints: property.complaintCount === 0,
      successfulAiValidation: property.verificationState === 'Verified',
      verifiedOwner,
      noDuplicateDetection: !property.duplicateRisk,
      daysSinceVerification: daysSinceVerification(lastVerified),
    });

  const listingHealthScore =
    overrides?.listingHealthScore ??
    calculateListingHealthScore({
      descriptionCompleteness: computeDescriptionCompleteness(property.description),
      imageCount: property.imageCount,
      verificationFreshness: computeVerificationFreshness(lastVerified),
      trustScore,
      complaintCount: property.complaintCount,
    });

  return { trustScore, listingHealthScore };
}

function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toISODate(d);
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeScreen, setActiveScreen] = useState('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isReVerifying, setIsReVerifying] = useState(false);
  const pipelineTimers = useRef<Record<string, ReturnType<typeof setTimeout>[]>>({});

  const [userProfileData, setUserProfileData] = useState<any>(null);

  useEffect(() => {
    const fetchOwnerProfile = async () => {
      try {
        const data = await ownerServices.getProfile();
        setUserProfileData(data);
      } catch (error: any) {
        console.warn('Error fetching owner profile:', error?.message);
      }
    };
    fetchOwnerProfile();
  }, []);

  const [ownerProfile, setOwnerProfile] = useState<OwnerProfile>({
    name: 'Loading...',
    email: 'loading@enterprise.com',
    phone: '',
    avatar: 'null', // will be evaluated as null if not set
  });

  useEffect(() => {
    if (userProfileData) {
      setOwnerProfile({
        name: userProfileData.name || userProfileData.full_name || 'Owner',
        email: userProfileData.email || '',
        phone: userProfileData.phone || '',
        avatar: userProfileData.avatar || 'null', // use literal 'null' to indicate empty vs placeholder
        is_verified: userProfileData.is_verified === 1 || userProfileData.is_verified === true
      });
    }
  }, [userProfileData]);

  const uploadAvatar = async (base64Image: string) => {
    try {
      const response = await ownerServices.uploadAvatar(base64Image);
      if (response && response.avatar) {
        setOwnerProfile(prev => ({ ...prev, avatar: response.avatar }));
      }
    } catch (error) {
      console.error('Error uploading avatar:', error);
      throw error;
    }
  };

  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>({
    email: true,
    mobile: true,
    aadhaar: true,
    aiVerified: true,
    admin: true,
  });

  const [trustScore, setTrustScore] = useState(96);
  const [reputationScore, setReputationScore] = useState(888);



  const buildInitialProperties = (): Property[] => [];

  const [properties, setProperties] = useState<Property[]>(buildInitialProperties);

  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const [conversations, setConversations] = useState<Conversation[]>([]);

  const [reviews, setReviews] = useState<Review[]>([]);

  const [notifications, setNotifications] = useState<Notification[]>([]);

  const [fraudMetrics, setFraudMetrics] = useState<FraudMetrics>({
    score: 4,
    riskLevel: 'Low',
    duplicateCount: 0,
    complaints: 0,
  });

  useEffect(() => {
    const fetchApiData = async () => {
      let sessionExpired = false;
      const handleApiError = (err: any, fallback: any) => {
        console.warn('API call failed:', err?.config?.url || 'unknown url', err?.message);
        if (err?.response?.status === 401) {
          sessionExpired = true;
        }
        return fallback;
      };

      try {
        const [propsRes, apptsRes, notifsRes, reviewsRes, profileRes, verifRes] = await Promise.all([
          ownerServices.getProperties().catch((err) => handleApiError(err, [])),
          ownerServices.getAppointments().catch((err) => handleApiError(err, [])),
          ownerServices.getNotifications().catch((err) => handleApiError(err, [])),
          ownerServices.getReviews().catch((err) => handleApiError(err, [])),
          ownerServices.getProfile().catch((err) => handleApiError(err, null)),
          ownerServices.getVerificationStatus().catch((err) => handleApiError(err, { status: 'None' }))
        ]);

        if (sessionExpired) {
          import('expo-router').then(({ router }) => {
            router.replace('/(auth)/login');
          });
          return;
        }

        let newTrustScore = 0;
        let isAiVerified = false;
        if (verifRes) {
          switch (verifRes.status) {
            case 'Pending': newTrustScore = 25; break;
            case 'Pending_Admin_Review': newTrustScore = 70; break;
            case 'Verified': newTrustScore = 100; isAiVerified = true; break;
            default: newTrustScore = 0;
          }
          setTrustScore(newTrustScore);
          setReputationScore(600 + newTrustScore * 3);
          setVerificationStatus(prev => ({
            ...prev,
            aiVerified: isAiVerified,
            admin: isAiVerified
          }));
          
          if (!isAiVerified && verifRes.status !== 'Verified') {
            setActiveScreen('verification');
          }
        }
        
        if (propsRes) {
          setProperties(propsRes.map((p: any) => ({
            ...p,
            id: p.id.toString(),
            image: p.primary_image || p.image || 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=400&q=80',
            publishedAt: p.published_at || new Date().toISOString(),
            expiresAt: p.expires_at || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            listingStatus: p.listing_status || 'Active',
            visibility: isAiVerified ? (p.visibility || 'public') : 'hidden',
            verificationState: p.verification_state || 'Verification Pending',
            trustScore: p.trust_score || 40,
            listingHealthScore: p.listing_health_score || 45,
            complaintCount: p.complaint_count || 0,
            lastVerifiedAt: p.last_verified_at || null,
            previousVerifiedAt: p.previous_verified_at || null,
            duplicateRisk: !!p.duplicate_risk,
            expiryNotified7: !!p.expiry_notified_7,
            expiryNotified3: !!p.expiry_notified_3,
            expiryNotified0: !!p.expiry_notified_0,
            verificationHistory: [],
            reviewsCount: p.reviews_count || 0,
            imageCount: p.image_count || 1,
          })));
        }
        
        if (apptsRes) {
          setAppointments(apptsRes.map((a: any) => ({
            ...a,
            id: a.id?.toString(),
            userName: a.user_name || 'User',
            date: a.appointment_date ? a.appointment_date.split('T')[0] : 'N/A',
            time: a.appointment_time,
            propertyName: a.property_name,
          })));
        }
        
        if (notifsRes) {
          setNotifications(notifsRes.map((n: any) => ({
            id: n.id.toString(),
            type: n.type || 'propertyUpdates',
            title: n.title,
            description: n.description,
            time: n.created_at,
            read: !!n.is_read,
            propertyId: n.property_id?.toString()
          })));
        }
        
        if (reviewsRes) {
          setReviews(reviewsRes.map((r: any) => ({
            id: r.id.toString(),
            userName: r.user_name || 'User',
            rating: r.rating || 5,
            text: r.comment || r.text || '',
            date: r.created_at,
            propertyName: r.property_name || 'Property',
            reply: r.reply
          })));
        }
        if (profileRes && profileRes.name) setOwnerProfile({ ...ownerProfile, ...profileRes });
      } catch (err: any) {
        console.warn('API fetch failed, falling back to mock data:', err);
        if (err?.response?.status === 401) {
          import('expo-router').then(({ router }) => {
            router.replace('/(auth)/login');
          });
        }
      }
    };
    fetchApiData();
  }, []);

  const addNotification = useCallback((notification: Omit<Notification, 'id' | 'read'>) => {
    setNotifications((prev) => [
      { ...notification, id: createId(), read: false },
      ...prev,
    ]);
  }, []);

  const applyExpiryToProperty = useCallback((property: Property): Property => {
    const delisting = computeDelistingState(property.publishedAt);
    const daysRemaining = calculateDaysRemaining(property.expiresAt);
    const enriched = enrichProperty({
      ...property,
      listingStatus: delisting.listingStatus,
      visibility: delisting.visibility,
    });
    const scores = buildPropertyScores(enriched, verificationStatus.aiVerified);
    return { ...enriched, daysRemaining, ...scores };
  }, [verificationStatus.aiVerified]);

  const refreshPropertyExpiry = useCallback(() => {
    setProperties((prev) =>
      prev.map((property) => {
        const updated = applyExpiryToProperty(property);
        const notifType = getExpiryNotificationType(updated.daysRemaining);
        let flags = { ...updated };

        if (notifType === 'expiryWarning7' && !property.expiryNotified7) {
          flags = { ...flags, expiryNotified7: true };
          addNotification({
            type: 'expiryWarning7',
            title: 'Property Expires in 7 Days',
            description: `"${property.name}" expires in 7 days. Schedule live re-verification to stay published.`,
            time: 'Just now',
            propertyId: property.id,
          });
        } else if (notifType === 'expiryWarning3' && !property.expiryNotified3) {
          flags = { ...flags, expiryNotified3: true };
          addNotification({
            type: 'expiryWarning3',
            title: 'Property Expires in 3 Days',
            description: `"${property.name}" expires in 3 days. Re-verify now to avoid delisting.`,
            time: 'Just now',
            propertyId: property.id,
          });
        } else if (notifType === 'expired' && !property.expiryNotified0) {
          flags = { ...flags, expiryNotified0: true };
          addNotification({
            type: 'expired',
            title: 'Property Listing Expired',
            description: `"${property.name}" has expired. It is now hidden from tenant search until re-verified.`,
            time: 'Just now',
            propertyId: property.id,
          });
        }

        if (
          updated.listingStatus === 'Hidden' &&
          property.listingStatus !== 'Hidden' &&
          property.listingStatus !== 'Archived'
        ) {
          addNotification({
            type: 'expired',
            title: 'Listing Hidden from Tenants',
            description: `"${property.name}" was hidden from search 7 days after expiry.`,
            time: 'Just now',
            propertyId: property.id,
          });
        }

        if (updated.listingStatus === 'Archived' && property.listingStatus !== 'Archived') {
          addNotification({
            type: 'expired',
            title: 'Listing Archived',
            description: `"${property.name}" has been archived. Re-verify to reactivate.`,
            time: 'Just now',
            propertyId: property.id,
          });
        }

        return flags;
      })
    );
  }, [addNotification, applyExpiryToProperty]);

  useEffect(() => {
    refreshPropertyExpiry();
    const interval = setInterval(refreshPropertyExpiry, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, [refreshPropertyExpiry]);

  useEffect(() => {
    return () => {
      Object.values(pipelineTimers.current).forEach((timers) => timers.forEach(clearTimeout));
    };
  }, []);

  const processPropertyPipeline = useCallback(
    (propertyId: string) => {
      if (pipelineTimers.current[propertyId]) {
        pipelineTimers.current[propertyId].forEach(clearTimeout);
      }

      const timers: ReturnType<typeof setTimeout>[] = [];
      pipelineTimers.current[propertyId] = timers;

      AI_PIPELINE_SEQUENCE.forEach((step, index) => {
        const timer = setTimeout(() => {
          setProperties((prev) =>
            prev.map((p) => {
              if (p.id !== propertyId) return p;

              const verificationState: PropertyVerificationState =
                step === 'Verified' || step === 'Published'
                  ? 'Verified'
                  : step === 'Live Verification'
                    ? 'Verification Pending'
                    : 'AI Analysis';

              const updated: Property = {
                ...p,
                status: step,
                verificationState,
              };

              if (step === 'Published') {
                const publishedAt = toISODate(new Date());
                return applyExpiryToProperty({
                  ...updated,
                  publishedAt,
                  expiresAt: calculateExpiresAt(publishedAt),
                  expiryNotified7: false,
                  expiryNotified3: false,
                  expiryNotified0: false,
                });
              }

              return applyExpiryToProperty(updated);
            })
          );

          if (step === 'Published') {
            const property = properties.find((p) => p.id === propertyId);
            addNotification({
              type: 'verificationSuccess',
              title: 'Property Verified & Published',
              description: `"${property?.name ?? 'Property'}" passed AI verification and is now live.`,
              time: 'Just now',
              propertyId,
            });
          }
        }, index * 800);

        timers.push(timer);
      });
    },
    [addNotification, applyExpiryToProperty, properties]
  );

  const reVerifyProperty = useCallback(
    async (propertyId: string, images: ReVerifyImageInput[]): Promise<void> => {
      setIsReVerifying(true);

      const property = properties.find((p) => p.id === propertyId);
      if (!property) {
        setIsReVerifying(false);
        return;
      }

      const capturedAt = new Date();
      const verificationImages: VerificationImage[] = images.map((img) => ({
        uri: img.uri,
        type: img.type,
        watermarked: true,
        watermark: buildWatermarkMetadata(propertyId, capturedAt),
      }));

      setProperties((prev) =>
        prev.map((p) =>
          p.id === propertyId
            ? {
                ...p,
                status: 'AI Analysis',
                verificationState: 'AI Analysis',
              }
            : p
        )
      );

      addNotification({
        type: 'verificationRequired',
        title: 'AI Verification In Progress',
        description: `"${property.name}" captures submitted for automated analysis.`,
        time: 'Just now',
        propertyId,
      });

      await new Promise((resolve) => setTimeout(resolve, 1500));

      const result = simulateAIValidation(
        {
          propertyId,
          images: verificationImages,
          previousVerifiedAt: property.lastVerifiedAt,
          complaintCount: property.complaintCount,
          duplicateRisk: property.duplicateRisk,
        },
        {
          verifiedOwner: verificationStatus.aiVerified,
          descriptionCompleteness: computeDescriptionCompleteness(property.description),
          imageCount: property.imageCount,
          activeListing: property.listingStatus !== 'Archived',
        }
      );

      const statusHistory: VerificationStatusHistoryEntry[] = [
        { status: 'Verification Pending', timestamp: toISODate(capturedAt), note: 'Live captures received' },
        { status: 'AI Analysis', timestamp: toISODate(new Date()), note: 'Automated checks running' },
        {
          status: result.verificationState,
          timestamp: toISODate(new Date()),
          note: result.passed ? 'All AI checks passed' : 'Risk detected during AI analysis',
        },
      ];

      const record: VerificationRecord = {
        id: createId(),
        date: toISODate(capturedAt),
        images: verificationImages,
        trustScore: result.trustScore,
        listingHealthScore: result.listingHealthScore,
        statusHistory,
        aiChecks: result.checks,
      };

      setProperties((prev) =>
        prev.map((p) => {
          if (p.id !== propertyId) return p;

          const previousVerifiedAt = p.lastVerifiedAt;
          const lastVerifiedAt = result.passed ? toISODate(capturedAt) : p.lastVerifiedAt;

          let next: Property = {
            ...p,
            status: result.pipelineStatus,
            verificationState: result.verificationState,
            previousVerifiedAt,
            lastVerifiedAt,
            trustScore: result.trustScore,
            listingHealthScore: result.listingHealthScore,
            verificationHistory: [record, ...p.verificationHistory],
            duplicateRisk: result.passed ? false : p.duplicateRisk,
          };

          if (result.passed) {
            const publishedAt = toISODate(new Date());
            next = applyExpiryToProperty({
              ...next,
              status: 'Published',
              verificationState: 'Verified',
              publishedAt,
              expiresAt: calculateExpiresAt(publishedAt),
              listingStatus: 'Active',
              visibility: 'public',
              expiryNotified7: false,
              expiryNotified3: false,
              expiryNotified0: false,
            });
          }

          return next;
        })
      );

      const priorTrust = property.trustScore;
      if (priorTrust !== result.trustScore) {
        addNotification({
          type: 'trustScoreChange',
          title: 'Trust Score Updated',
          description: `"${property.name}" trust score changed from ${priorTrust}% to ${result.trustScore}%.`,
          time: 'Just now',
          propertyId,
        });
      }

      addNotification({
        type: result.passed ? 'verificationSuccess' : 'verificationFailed',
        title: result.passed ? 'Verification Successful' : 'Verification Failed',
        description: result.passed
          ? `"${property.name}" passed AI validation and listing validity renewed for 30 days.`
          : `"${property.name}" failed AI validation. Please capture fresh live photos and retry.`,
        time: 'Just now',
        propertyId,
      });

      setIsReVerifying(false);
    },
    [addNotification, applyExpiryToProperty, properties, verificationStatus.aiVerified]
  );

  const addProperty = async (newProp: AddPropertyInput) => {
    try {
      const response = await ownerServices.addProperty(newProp);
      const id = response.id || createId();
      const publishedAt = toISODate(new Date());
      const base: Property = enrichProperty({
        id,
        name: newProp.name,
        location: newProp.location,
        rent: newProp.rent,
        status: newProp.status ?? 'Submitted',
        image: newProp.image,
        views: 0,
        favorites: 0,
        appointments: 0,
        rating: 0,
        reviewsCount: 0,
        description: newProp.description ?? '',
        imageCount: newProp.imageCount ?? 1,
        deposit: newProp.deposit ?? '0',
        bedrooms: newProp.bedrooms ?? 1,
        bathrooms: newProp.bathrooms ?? 1,
        area_sqft: newProp.area_sqft ?? 500,
        furnishing: newProp.furnishing ?? 'Unfurnished',
        parking: newProp.parking ?? 'None',
        pet_friendly: newProp.pet_friendly ?? false,
        property_type: newProp.property_type ?? 'Apartment',
        amenities: newProp.amenities ?? [],
        publishedAt,
        expiresAt: calculateExpiresAt(publishedAt),
        listingStatus: 'Active',
        visibility: verificationStatus.aiVerified ? 'public' : 'hidden',
        verificationState: 'Verification Pending',
        trustScore: 40,
        listingHealthScore: 45,
        complaintCount: 0,
        lastVerifiedAt: null,
        previousVerifiedAt: null,
        verificationHistory: [],
        duplicateRisk: false,
        expiryNotified7: false,
        expiryNotified3: false,
        expiryNotified0: false,
      });

      setProperties((prev) => [base, ...prev]);

      addNotification({
        type: 'propertyUpdates',
        title: 'Property Submitted',
        description: `"${base.name}" has been submitted to the automated AI verification pipeline.`,
        time: 'Just now',
        propertyId: id,
      });

      processPropertyPipeline(id);
    } catch (err) {
      console.warn('Error adding property (falling back to mock behavior):', err);
    }
  };

  const deleteProperty = async (id: string) => {
    try {
      await ownerServices.deleteProperty(id);
      setProperties((prev) => prev.filter((p) => p.id !== id));
      if (pipelineTimers.current[id]) {
        pipelineTimers.current[id].forEach(clearTimeout);
        delete pipelineTimers.current[id];
      }
    } catch (err) {
      console.error('Error deleting property', err);
    }
  };

  const updatePropertyStatus = async (id: string, status: PropertyPipelineStatus) => {
    try {
      await ownerServices.updatePropertyStatus(id, status);
      setProperties((prev) =>
        prev.map((p) => (p.id === id ? applyExpiryToProperty({ ...p, status: normalizePipelineStatus(status) }) : p))
      );
    } catch (err) {
      console.error('Error updating property status', err);
    }
  };

  const updateAppointmentStatus = async (id: string, status: string, options?: { rescheduled_date: string, rescheduled_time: string }) => {
    try {
      if (status === 'Approved') await ownerServices.approveAppointment(id);
      else if (status === 'Rejected') await ownerServices.rejectAppointment(id);
      else if (status === 'Completed') await ownerServices.completeAppointment(id);
      else if (status === 'Rescheduled' && options) await ownerServices.rescheduleAppointment({ id, ...options });

      // After updating, refetch all appointments to keep it consistent
      const apptsRes = await ownerServices.getAppointments();
      if (apptsRes) {
        setAppointments(apptsRes.map((a: any) => ({
          ...a,
          id: a.id?.toString(),
          userName: a.user_name || 'User',
          date: a.appointment_date ? a.appointment_date.split('T')[0] : 'N/A',
          time: a.appointment_time,
          propertyName: a.property_name,
        })));
      }

      addNotification({
        type: 'appointments',
        title: `Appointment ${status}`,
        description: `You have marked the appointment as ${status}.`,
        time: 'Just now',
      });
    } catch (err) {
      console.error('Error updating appointment status', err);
    }
  };

  const sendChatMessage = (conversationId: string, text: string) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newMessage: ChatMessage = {
      id: createId(),
      sender: 'owner',
      text,
      time,
    };

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === conversationId) {
          return {
            ...c,
            messages: [...c.messages, newMessage],
            lastMessage: text,
            unreadCount: 0,
          };
        }
        return c;
      })
    );

    setTimeout(() => {
      setConversations((prev) =>
        prev.map((c) => (c.id === conversationId ? { ...c, typing: true } : c))
      );

      setTimeout(() => {
        const replyTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const autoReply: ChatMessage = {
          id: createId(),
          sender: 'user',
          text: 'Thanks for responding! I am review this and will get back to you shortly.',
          time: replyTime,
        };

        setConversations((prev) =>
          prev.map((c) => {
            if (c.id === conversationId) {
              return {
                ...c,
                typing: false,
                messages: [...c.messages, autoReply],
                lastMessage: autoReply.text,
              };
            }
            return c;
          })
        );

        setConversations((prev) => {
          const chatPartner = prev.find((c) => c.id === conversationId)?.userName || 'User';
          addNotification({
            type: 'all',
            title: `New message from ${chatPartner}`,
            description: autoReply.text,
            time: 'Just now',
          });
          return prev;
        });
      }, 1500);
    }, 1000);
  };

  const replyToReview = (reviewId: string, replyText: string) => {
    setReviews((prev) => prev.map((r) => (r.id === reviewId ? { ...r, reply: replyText } : r)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const updateVerification = (type: keyof VerificationStatus, val: boolean) => {
    setVerificationStatus((prev) => {
      const next = { ...prev, [type]: val };
      if (type === 'aiVerified') next.admin = val;
      if (type === 'admin') next.aiVerified = val;
      return next;
    });
  };

  const updateFraudScore = (score: number) => {
    let level: 'Low' | 'Medium' | 'High' = 'Low';
    if (score > 30) level = 'Medium';
    if (score > 60) level = 'High';

    setFraudMetrics((prev) => ({
      ...prev,
      score,
      riskLevel: level,
    }));
  };

  const tenantVisibleProperties = properties.filter((p) =>
    isPropertyTenantVisible(p.listingStatus, p.visibility, p.status)
  );

  const getVerificationStats = () =>
    computeVerificationStats(
      properties.map((p) => ({
        verificationState: p.verificationState,
        listingStatus: p.listingStatus,
      }))
    );

  return (
    <AppContext.Provider
      value={{
        activeScreen,
        setActiveScreen,
        drawerOpen,
        setDrawerOpen,
        properties,
        tenantVisibleProperties,
        addProperty,
        deleteProperty,
        updatePropertyStatus,
        reVerifyProperty,
        processPropertyPipeline,
        isReVerifying,
        appointments,
        updateAppointmentStatus,
        conversations,
        sendChatMessage,
        reviews,
        replyToReview,
        notifications,
        markAllNotificationsRead,
        addNotification,
        verificationStatus,
        updateVerification,
        ownerProfile,
        trustScore,
        reputationScore,
        fraudMetrics,
        updateFraudScore,
        getVerificationStats,
        getPropertyTrustCategory: getTrustScoreCategory,
        getPropertyHealthCategory: getHealthScoreCategory,
        isPropertyTenantVisible: (property) =>
          isPropertyTenantVisible(property.listingStatus, property.visibility, property.status),
        refreshPropertyExpiry,
        uploadAvatar,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
