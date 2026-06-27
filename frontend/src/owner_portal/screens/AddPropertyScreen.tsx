import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
  useWindowDimensions
} from 'react-native';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Upload,
  Info,
  MapPin,
  ListPlus,
  Image as ImageIcon,
  CheckCircle2,
  FileCheck
} from 'lucide-react-native';
import { Theme } from '../constants/dashboardTheme';
import { useApp } from '../context/AppContext';
import { Card, Button, Input, Badge } from '../components/DashboardComponents';
import * as ImagePicker from 'expo-image-picker';

const AMENITY_OPTIONS = [
  'Wi-Fi High-Speed',
  'Private Parking',
  'Fitness Center / Gym',
  '24/7 Security Gate',
  'Air Conditioning',
  'Swimming Pool',
  'Pet Friendly',
  'Furnished Unit',
  'In-unit Washer/Dryer',
];

export const AddPropertyScreen: React.FC = () => {
  const { addProperty, setActiveScreen } = useApp();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= 768;

  // Wizard active step: 1 to 5
  const [currentStep, setCurrentStep] = useState(1);

  // Form State variables
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [rent, setRent] = useState('');
  const [propertyType, setPropertyType] = useState('Apartment');

  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zip, setZip] = useState('');
  
  const [deposit, setDeposit] = useState('');
  const [bedrooms, setBedrooms] = useState('1');
  const [bathrooms, setBathrooms] = useState('1');
  const [area, setArea] = useState('500');
  const [furnishing, setFurnishing] = useState('Unfurnished');
  const [parking, setParking] = useState('None');
  const [petFriendly, setPetFriendly] = useState(false);

  const [amenities, setAmenities] = useState<string[]>([]);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const pickImage = async () => {
    // No permissions request is necessary for launching the image library
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled) {
      const asset = result.assets[0];
      if (asset.base64) {
        const mimeType = asset.mimeType || 'image/jpeg';
        setUploadedImages([`data:${mimeType};base64,${asset.base64}`]);
      } else if (Platform.OS === 'web' && asset.uri) {
        const response = await fetch(asset.uri);
        const blob = await response.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
          setUploadedImages([reader.result as string]);
        };
        reader.readAsDataURL(blob);
      } else {
        setUploadedImages([asset.uri]);
      }
    }
  };

  // Toggle amenities check
  const handleToggleAmenity = (amenity: string) => {
    if (amenities.includes(amenity)) {
      setAmenities(amenities.filter(a => a !== amenity));
    } else {
      setAmenities([...amenities, amenity]);
    }
  };

  // Step Validation logic
  const validateStep = (step: number) => {
    const stepErrors: { [key: string]: string } = {};

    if (step === 1) {
      if (!name.trim()) stepErrors.name = 'Property name is required';
      if (!description.trim()) stepErrors.description = 'Description is required';
      if (!rent.trim()) stepErrors.rent = 'Monthly rent is required';
      else if (isNaN(Number(rent.replace(/[^0-9]/g, '')))) stepErrors.rent = 'Rent must be a numeric value';
    } else if (step === 2) {
      if (!address.trim()) stepErrors.address = 'Street address is required';
      if (!city.trim()) stepErrors.city = 'City is required';
      if (!state.trim()) stepErrors.state = 'State is required';
    } else if (step === 2) {
      if (!address.trim()) stepErrors.address = 'Street address is required';
      if (!city.trim()) stepErrors.city = 'City is required';
      if (!state.trim()) stepErrors.state = 'State is required';
      if (!zip.trim()) stepErrors.zip = 'Zip code is required';
    } else if (step === 4) {
      if (uploadedImages.length === 0) stepErrors.images = 'Please upload at least one image';
    }

    setErrors(stepErrors);
    return Object.keys(stepErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, 5));
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = () => {
    // Format rent string
    const cleanRentVal = rent.startsWith('$') ? rent : `$${rent}`;
    
    // Add to global state context
    addProperty({
      name,
      description,
      location: `${address}, ${city}, ${state} ${zip}`,
      rent: cleanRentVal,
      status: 'Published', // Automatically publish for easier testing on user portal
      image: uploadedImages[0] || 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=400&q=80',
      deposit,
      bedrooms: parseInt(bedrooms) || 1,
      bathrooms: parseInt(bathrooms) || 1,
      area_sqft: parseInt(area) || 500,
      furnishing,
      parking,
      pet_friendly: petFriendly,
      property_type: propertyType,
      amenities
    });

    // Reset wizard
    setCurrentStep(1);
    setName('');
    setDescription('');
    setRent('');
    setAddress('');
    setCity('');
    setState('');
    setZip('');
    setAmenities([]);

    // Redirect to Properties screen where tracker can be watched
    setActiveScreen('properties');
  };

  // Step names mapping
  const stepsMeta = [
    { label: 'Details', icon: ListPlus },
    { label: 'Location', icon: MapPin },
    { label: 'Amenities', icon: Check },
    { label: 'Images', icon: ImageIcon },
    { label: 'Review', icon: FileCheck },
  ];

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      {/* Dynamic Progress indicator */}
      <Card style={styles.progressCard} className="card-tint-statistics">
        <View style={styles.progressHeader}>
          {stepsMeta.map((sMeta, idx) => {
            const stepNum = idx + 1;
            const isCompleted = currentStep > stepNum;
            const isActive = currentStep === stepNum;
            const isPending = currentStep < stepNum;

            let stepColor = Theme.colors.border;
            if (isCompleted) stepColor = Theme.colors.success;
            else if (isActive) stepColor = Theme.colors.primary;

            return (
              <React.Fragment key={idx}>
                <View style={styles.stepBubbleContainer}>
                  <View style={[
                    styles.stepBubble,
                    { borderColor: stepColor },
                    isCompleted && { backgroundColor: Theme.colors.success },
                    isActive && { backgroundColor: Theme.colors.primary }
                  ]}>
                    {isCompleted ? (
                      <Check color="#FFFFFF" size={12} />
                    ) : (
                      <Text style={[
                        styles.stepBubbleText,
                        (isActive || isCompleted) && { color: '#FFFFFF' }
                      ]}>{stepNum}</Text>
                    )}
                  </View>
                  <Text style={[
                    styles.stepLabel,
                    isActive && { color: Theme.colors.primary, fontWeight: '700' }
                  ]}>{sMeta.label}</Text>
                </View>
                {idx < stepsMeta.length - 1 && (
                  <View style={[
                    styles.stepConnector,
                    currentStep > stepNum && { backgroundColor: Theme.colors.success }
                  ]} />
                )}
              </React.Fragment>
            );
          })}
        </View>
      </Card>

      {/* Main Wizard Form View */}
      <Card style={styles.formCard} className="card-tint-property">
        {/* STEP 1: Property Details */}
        {currentStep === 1 && (
          <View style={styles.stepBody}>
            <Text style={styles.formHeader}>Tell Us About the Property</Text>
            <Text style={styles.formSubheader}>Provide simple details to start the fraud checking engine.</Text>

            <Input
              label="Listing Title / Property Name"
              placeholder="e.g. Skyline Luxury Penthouse"
              value={name}
              onChangeText={setName}
              error={errors.name}
            />

            <View style={styles.rowInputs}>
              <Input
                label="Monthly Rent (USD)"
                placeholder="e.g. 2100"
                value={rent}
                onChangeText={setRent}
                keyboardType="numeric"
                error={errors.rent}
                style={styles.flex1}
              />
              <View style={{ width: 12 }} />
              <Input
                label="Deposit (USD)"
                placeholder="e.g. 2100"
                value={deposit}
                onChangeText={setDeposit}
                keyboardType="numeric"
                style={styles.flex1}
              />
            </View>

            <View style={styles.rowInputs}>
              <Input
                label="Bedrooms"
                value={bedrooms}
                onChangeText={setBedrooms}
                keyboardType="numeric"
                style={styles.flex1}
              />
              <View style={{ width: 12 }} />
              <Input
                label="Bathrooms"
                value={bathrooms}
                onChangeText={setBathrooms}
                keyboardType="numeric"
                style={styles.flex1}
              />
            </View>

            <View style={styles.rowInputs}>
              <Input
                label="Area (SqFt)"
                value={area}
                onChangeText={setArea}
                keyboardType="numeric"
                style={styles.flex1}
              />
              <View style={{ width: 12 }} />
              <Input
                label="Furnishing"
                value={furnishing}
                onChangeText={setFurnishing}
                placeholder="Furnished"
                style={styles.flex1}
              />
            </View>

            <View style={styles.dropdownContainer}>
              <Text style={styles.dropdownLabel}>Property Category</Text>
              <View style={styles.categoryGrid}>
                {['Apartment', 'House', 'Studio Loft', 'Townhouse'].map(type => {
                  const isSelected = propertyType === type;
                  return (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.categoryPill,
                        isSelected && styles.categoryPillActive
                      ]}
                      onPress={() => setPropertyType(type)}
                      activeOpacity={0.7}
                    >
                      <Text style={[
                        styles.categoryPillText,
                        isSelected && styles.categoryPillTextActive
                      ]}>
                        {type}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <Input
              label="Property Description"
              placeholder="Describe the unit layout, nearby transit options, landlord policies..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              error={errors.description}
            />
          </View>
        )}

        {/* STEP 2: Location Details */}
        {currentStep === 2 && (
          <View style={styles.stepBody}>
            <Text style={styles.formHeader}>Where is the Property Located?</Text>
            <Text style={styles.formSubheader}>Location accuracy determines fraud security score verification.</Text>

            <Input
              label="Street Address"
              placeholder="e.g. 1204 Pine Street, Apt 3B"
              value={address}
              onChangeText={setAddress}
              error={errors.address}
            />

            <View style={styles.rowInputs}>
              <Input
                label="City"
                placeholder="e.g. Seattle"
                value={city}
                onChangeText={setCity}
                style={styles.flex2}
                error={errors.city}
              />
              <View style={{ width: 12 }} />
              <Input
                label="State"
                placeholder="WA"
                value={state}
                onChangeText={setState}
                style={styles.flex1}
                error={errors.state}
              />
            </View>

            <Input
              label="Zip / Postal Code"
              placeholder="e.g. 98101"
              value={zip}
              onChangeText={setZip}
              keyboardType="numeric"
              error={errors.zip}
            />
          </View>
        )}

        {/* STEP 3: Amenities Select */}
        {currentStep === 3 && (
          <View style={styles.stepBody}>
            <Text style={styles.formHeader}>Select Amenities Offered</Text>
            <Text style={styles.formSubheader}>Marking key conveniences increases views conversion rate.</Text>

            <View style={styles.amenitiesGrid}>
              {AMENITY_OPTIONS.map(amenity => {
                const isChecked = amenities.includes(amenity);
                return (
                  <TouchableOpacity
                    key={amenity}
                    style={[
                      styles.amenityItem,
                      isChecked && styles.amenityItemActive
                    ]}
                    onPress={() => handleToggleAmenity(amenity)}
                    activeOpacity={0.8}
                  >
                    <View style={[
                      styles.checkBox,
                      isChecked && styles.checkBoxActive
                    ]}>
                      {isChecked && <Check color="#FFFFFF" size={12} />}
                    </View>
                    <Text style={[
                      styles.amenityText,
                      isChecked && styles.amenityTextActive
                    ]}>{amenity}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* STEP 4: Image Selector */}
        {currentStep === 4 && (
          <View style={styles.stepBody}>
            <Text style={styles.formHeader}>Upload Property Images</Text>
            <Text style={styles.formSubheader}>Provide clear photos of rooms and utilities for safety check.</Text>

            <TouchableOpacity style={styles.uploadArea} activeOpacity={0.8} onPress={pickImage}>
              <Upload color={Theme.colors.primary} size={36} />
              <Text style={styles.uploadTitle}>Tap to Browse Images</Text>
              <Text style={styles.uploadSubtitle}>Supports JPG, PNG formats up to 10MB per file</Text>
            </TouchableOpacity>
            
            {errors.images && <Text style={{ color: Theme.colors.danger, marginBottom: 8, fontSize: 12 }}>{errors.images}</Text>}

            <Text style={styles.previewHeader}>Photos Selected ({uploadedImages.length})</Text>
            <View style={styles.imagesPreviewRow}>
              {uploadedImages.length === 0 && (
                 <Text style={{ color: Theme.colors.textMuted, fontSize: 13, fontStyle: 'italic' }}>No images uploaded yet.</Text>
              )}
              {uploadedImages.map((imgUrl, idx) => (
                <View key={idx} style={styles.previewImageWrapper}>
                  <Image source={{ uri: imgUrl }} style={styles.previewImage} />
                  <Badge text="COVER" type="primary" style={styles.coverBadge} />
                </View>
              ))}
            </View>
          </View>
        )}

        {/* STEP 5: Final Review & Submit */}
        {currentStep === 5 && (
          <View style={styles.stepBody}>
            <Text style={styles.formHeader}>Review Property Credentials</Text>
            <Text style={styles.formSubheader}>Confirm details before initiating automated identity check.</Text>

            {/* Verification summary panel */}
            <View style={styles.reviewWrapper}>
              <Image source={{ uri: uploadedImages[0] }} style={styles.reviewImage} />
              <View style={styles.reviewMain}>
                <Text style={styles.reviewName}>{name}</Text>
                <Text style={styles.reviewRent}>{rent} <Text style={{ fontWeight: 'normal', color: Theme.colors.textSecondary, fontSize: 12 }}>per month</Text></Text>
                <Text style={styles.reviewLoc}>{address}, {city}, {state} {zip}</Text>
              </View>
            </View>

            <View style={styles.reviewDetailsList}>
              <View style={styles.reviewDetailRow}>
                <Text style={styles.reviewDetailLabel}>Property Type</Text>
                <Text style={styles.reviewDetailVal}>{propertyType}</Text>
              </View>
              <View style={styles.reviewDetailRow}>
                <Text style={styles.reviewDetailLabel}>Description</Text>
                <Text style={styles.reviewDetailVal} numberOfLines={3}>{description}</Text>
              </View>
              <View style={styles.reviewDetailRow}>
                <Text style={styles.reviewDetailLabel}>Amenities ({amenities.length})</Text>
                <Text style={styles.reviewDetailVal} numberOfLines={2}>
                  {amenities.length > 0 ? amenities.join(', ') : 'None selected'}
                </Text>
              </View>
            </View>

            <View style={[styles.infoBanner, { backgroundColor: 'rgba(37, 99, 235, 0.10)' }]}>
              <Info color={Theme.colors.primary} size={18} style={{ marginRight: Theme.spacing.sm, marginTop: 2 }} />
              <Text style={styles.infoText}>
                Submitting this listing launches the automated RentShield fraud pipeline. Processing normally completes within 3 minutes.
              </Text>
            </View>
          </View>
        )}

        {/* Wizard Footer Controls */}
        <View style={styles.formFooter}>
          {currentStep > 1 ? (
            <Button
              title="Back"
              icon={ArrowLeft}
              variant="outline"
              onPress={handleBack}
              style={styles.footerBtn}
            />
          ) : (
            <View style={{ flex: 1 }} />
          )}

          <View style={{ width: 12 }} />

          {currentStep < 5 ? (
            <Button
              title="Next Step"
              icon={ArrowRight}
              variant="primary"
              onPress={handleNext}
              style={styles.footerBtn}
            />
          ) : (
            <Button
              title="Submit Property"
              icon={CheckCircle2}
              variant="success"
              onPress={handleSubmit}
              style={styles.footerBtn}
            />
          )}
        </View>
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  contentContainer: {
    padding: Theme.spacing.lg,
  },
  progressCard: {
    paddingVertical: Theme.spacing.lg,
    paddingHorizontal: Theme.spacing.sm,
    marginBottom: Theme.spacing.lg,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Theme.spacing.xs,
  },
  stepBubbleContainer: {
    alignItems: 'center',
    flex: 1,
  },
  stepBubble: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: Theme.colors.border,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  stepBubbleText: {
    fontFamily: Theme.typography.sans,
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  stepLabel: {
    fontFamily: Theme.typography.sans,
    fontSize: 9,
    fontWeight: '600',
    color: Theme.colors.textMuted,
    textAlign: 'center',
  },
  stepConnector: {
    height: 2,
    backgroundColor: Theme.colors.border,
    flex: 1,
    marginTop: -16, // align with bubble height center
  },
  formCard: {
    padding: Theme.spacing.xl,
  },
  stepBody: {
    minHeight: 320,
  },
  formHeader: {
    fontFamily: Theme.typography.sans,
    fontSize: 18,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: 4,
  },
  formSubheader: {
    fontFamily: Theme.typography.sans,
    fontSize: 13,
    color: Theme.colors.textSecondary,
    marginBottom: Theme.spacing.xl,
  },
  dropdownContainer: {
    marginBottom: Theme.spacing.md,
  },
  dropdownLabel: {
    fontFamily: Theme.typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginBottom: Theme.spacing.sm,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryPill: {
    paddingVertical: Theme.spacing.sm,
    paddingHorizontal: Theme.spacing.md,
    borderRadius: Theme.radius.medium,
    backgroundColor: 'rgba(255, 255, 255, 0.40)',
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.15)',
  },
  categoryPillActive: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  categoryPillText: {
    fontFamily: Theme.typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  categoryPillTextActive: {
    color: '#FFFFFF',
  },
  rowInputs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  flex1: {
    flex: 1,
  },
  flex2: {
    flex: 2,
  },
  amenitiesGrid: {
    flexDirection: Platform.OS === 'web' ? 'row' : 'column',
    flexWrap: 'wrap',
    gap: Theme.spacing.md,
  },
  amenityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.40)',
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.15)',
    paddingVertical: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.md,
    borderRadius: Theme.radius.medium,
    width: Platform.OS === 'web' ? '30%' : '100%',
    minWidth: Platform.OS === 'web' ? 180 : '100%',
  },
  amenityItemActive: {
    borderColor: Theme.colors.primary,
    backgroundColor: Theme.colors.lightBlue,
  },
  checkBox: {
    width: 18,
    height: 18,
    borderWidth: 2,
    borderColor: Theme.colors.border,
    borderRadius: 4,
    marginRight: Theme.spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkBoxActive: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  amenityText: {
    fontFamily: Theme.typography.sans,
    fontSize: 13,
    color: Theme.colors.textSecondary,
    fontWeight: '500',
  },
  amenityTextActive: {
    color: Theme.colors.primary,
    fontWeight: '700',
  },
  uploadArea: {
    height: 160,
    borderWidth: 2,
    borderColor: Theme.colors.primary,
    borderStyle: 'dashed',
    borderRadius: Theme.radius.large,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(37, 99, 235, 0.10)',
    marginBottom: Theme.spacing.xl,
  },
  uploadTitle: {
    fontFamily: Theme.typography.sans,
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginTop: Theme.spacing.sm,
  },
  uploadSubtitle: {
    fontFamily: Theme.typography.sans,
    fontSize: 11,
    color: Theme.colors.textMuted,
    marginTop: 4,
  },
  previewHeader: {
    fontFamily: Theme.typography.sans,
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: Theme.spacing.md,
  },
  imagesPreviewRow: {
    flexDirection: 'row',
  },
  previewImageWrapper: {
    position: 'relative',
    width: 100,
    height: 100,
    borderRadius: Theme.radius.medium,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  coverBadge: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    transform: [{ scale: 0.85 }],
  },
  reviewWrapper: {
    flexDirection: 'row',
    backgroundColor: 'rgba(37, 99, 235, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.10)',
    padding: Theme.spacing.md,
    borderRadius: Theme.radius.medium,
    marginBottom: Theme.spacing.xl,
  },
  reviewImage: {
    width: 70,
    height: 70,
    borderRadius: Theme.radius.small,
    marginRight: Theme.spacing.md,
  },
  reviewMain: {
    flex: 1,
    justifyContent: 'center',
  },
  reviewName: {
    fontFamily: Theme.typography.sans,
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  reviewRent: {
    fontFamily: Theme.typography.sans,
    fontSize: 14,
    fontWeight: '800',
    color: Theme.colors.primary,
    marginTop: 2,
  },
  reviewLoc: {
    fontFamily: Theme.typography.sans,
    fontSize: 11,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  reviewDetailsList: {
    marginBottom: Theme.spacing.xl,
  },
  reviewDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.20)',
  },
  reviewDetailLabel: {
    fontFamily: Theme.typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  reviewDetailVal: {
    fontFamily: Theme.typography.sans,
    fontSize: 13,
    color: Theme.colors.textPrimary,
    fontWeight: '600',
    textAlign: 'right',
    maxWidth: '65%',
  },
  infoBanner: {
    flexDirection: 'row',
    padding: Theme.spacing.md,
    borderRadius: Theme.radius.medium,
    alignItems: 'flex-start',
  },
  infoText: {
    fontFamily: Theme.typography.sans,
    fontSize: 11,
    color: '#0369A1',
    flex: 1,
    lineHeight: 15,
  },
  formFooter: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.20)',
    paddingTop: Theme.spacing.lg,
    marginTop: Theme.spacing.xl,
  },
  footerBtn: {
    flex: 1,
  },
});
