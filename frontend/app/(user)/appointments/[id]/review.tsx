import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Theme } from '../../../../src/owner_portal/constants/dashboardTheme';
import { ArrowLeft, Star } from 'lucide-react-native';
import { useSubmitReview } from '../../../../src/api/reviewHooks';

export default function ReviewAppointmentScreen() {
  const { id, propertyId, ownerId } = useLocalSearchParams();
  const submitReview = useSubmitReview();

  const [comment, setComment] = useState('');
  const [overall, setOverall] = useState(0);
  const [communication, setCommunication] = useState(0);
  const [trustworthiness, setTrustworthiness] = useState(0);
  const [accuracy, setAccuracy] = useState(0);
  const [professionalism, setProfessionalism] = useState(0);

  const handleSubmit = async () => {
    if (!overall || !communication || !trustworthiness || !accuracy || !professionalism) {
      Alert.alert('Error', 'Please provide a rating for all categories');
      return;
    }

    try {
      await submitReview.mutateAsync({
        reviewee_id: ownerId as string,
        property_id: propertyId as string,
        appointment_id: id as string,
        review_type: 'tenant_to_property',
        comment,
        communication,
        trustworthiness,
        accuracy,
        professionalism,
      });
      Alert.alert('Success', 'Review submitted successfully');
      router.back();
    } catch (error) {
      Alert.alert('Error', 'Failed to submit review');
    }
  };

  const StarRating = ({ value, onChange, label }: any) => (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ fontSize: 14, fontWeight: '600', color: Theme.colors.textPrimary, marginBottom: 8 }}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity key={star} onPress={() => onChange(star)}>
            <Star 
              size={28} 
              color={star <= value ? '#F59E0B' : '#D1D5DB'} 
              fill={star <= value ? '#F59E0B' : 'none'} 
            />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: Theme.colors.background }}>
      <View style={{ padding: 20, paddingTop: 60, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: Theme.colors.border, flexDirection: 'row', alignItems: 'center' }}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
          <ArrowLeft size={24} color={Theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={{ fontSize: 20, fontWeight: '800', color: Theme.colors.textPrimary }}>Write a Review</Text>
      </View>

      <ScrollView style={{ flex: 1, padding: 20 }}>
        <View style={{ backgroundColor: '#FFFFFF', padding: 20, borderRadius: 16, marginBottom: 24 }}>
          <StarRating label="Overall Experience" value={overall} onChange={setOverall} />
          <StarRating label="Communication" value={communication} onChange={setCommunication} />
          <StarRating label="Trustworthiness" value={trustworthiness} onChange={setTrustworthiness} />
          <StarRating label="Listing Accuracy" value={accuracy} onChange={setAccuracy} />
          <StarRating label="Professionalism" value={professionalism} onChange={setProfessionalism} />

          <Text style={{ fontSize: 14, fontWeight: '600', color: Theme.colors.textPrimary, marginBottom: 8, marginTop: 12 }}>Comments</Text>
          <TextInput
            multiline
            numberOfLines={4}
            placeholder="Share your experience about the property and owner..."
            value={comment}
            onChangeText={setComment}
            style={{ backgroundColor: Theme.colors.background, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: Theme.colors.border, minHeight: 100, textAlignVertical: 'top' }}
          />
        </View>

        <TouchableOpacity 
          onPress={handleSubmit}
          disabled={submitReview.isPending}
          style={{ backgroundColor: Theme.colors.primary, padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 40 }}
        >
          {submitReview.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '700' }}>Submit Review</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
