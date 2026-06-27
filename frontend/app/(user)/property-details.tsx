import React, { useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, Image, Platform, Dimensions, Modal, TextInput, Share } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { usePropertyDetails, useAddToWishlist, useBookAppointment, useWishlist, useRemoveFromWishlist } from '../../src/api/userHooks';
import { useCreateConversation } from '../../src/api/chatHooks';
import { usePropertyReviews, useReviewEligibility, useSubmitReview } from '../../src/api/reviewHooks';
import { Theme } from '../../src/owner_portal/constants/dashboardTheme';
import { ArrowLeft, Heart, MapPin, Share2, ShieldCheck, Bed, Bath, Maximize, Calendar, MessageCircle, Wifi, Car, Check, Star } from 'lucide-react-native';
import { TrustBadge } from '../../src/components/TrustBadge';

const { width } = Dimensions.get('window');

function PropertyReviewsSection({ propertyId }: { propertyId: string }) {
  const { data: reviews, isLoading } = usePropertyReviews(propertyId);
  const { data: eligibility } = useReviewEligibility(propertyId);
  const submitReview = useSubmitReview();

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = () => {
    if (rating === 0 || !comment) return;
    submitReview.mutate({
      property_id: propertyId,
      appointment_id: eligibility.appointmentId,
      rating,
      comment
    }, {
      onSuccess: () => {
        setSuccessMsg('Review Submitted Successfully');
        setRating(0);
        setComment('');
      }
    });
  };

  const renderStars = (selectedRating: number, onSelect?: (r: number) => void) => (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {[1, 2, 3, 4, 5].map(star => (
        <TouchableOpacity key={star} disabled={!onSelect} onPress={() => onSelect && onSelect(star)}>
          <Star 
            size={18} 
            color={star <= selectedRating ? "#F59E0B" : "#E5E7EB"} 
            fill={star <= selectedRating ? "#F59E0B" : "transparent"} 
            style={{ marginRight: 4 }} 
          />
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <View style={{ marginBottom: 24 }}>
      {isLoading ? <ActivityIndicator color={Theme.colors.primary} /> : (!reviews || reviews.length === 0) ? (
        <View style={{ backgroundColor: '#FFFFFF', padding: 20, borderRadius: 16, alignItems: 'center', marginBottom: 24 }}>
          <Text style={{ color: Theme.colors.textSecondary }}>No reviews yet for this property.</Text>
        </View>
      ) : (
        <View style={{ marginBottom: 24 }}>
          {reviews.map((r: any) => (
            <View key={r.id} style={{ backgroundColor: '#FFFFFF', padding: 16, borderRadius: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                <View>
                  {renderStars(r.rating)}
                  <Text style={{ color: Theme.colors.textSecondary, fontSize: 13, marginTop: 4, fontStyle: 'italic' }}>
                    "{r.comment}"
                  </Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                <ShieldCheck size={14} color={Theme.colors.success} style={{ marginRight: 4 }} />
                <Text style={{ fontSize: 12, fontWeight: '600', color: Theme.colors.success, marginRight: 8 }}>Verified Visitor</Text>
                {r.appointment_date && (
                  <Text style={{ fontSize: 12, color: Theme.colors.textMuted }}>Visited on {r.appointment_date}</Text>
                )}
              </View>
            </View>
          ))}
        </View>
      )}

      {eligibility?.canReview && !successMsg && (
        <View style={{ backgroundColor: '#FFFFFF', padding: 20, borderRadius: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 12 }}>Leave a Review</Text>
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 14, color: Theme.colors.textSecondary, marginBottom: 8 }}>Rate your experience</Text>
            {renderStars(rating, setRating)}
          </View>
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Write your review here..."
            multiline
            numberOfLines={4}
            style={{ borderWidth: 1, borderColor: Theme.colors.border, borderRadius: 8, padding: 12, marginBottom: 16, textAlignVertical: 'top' }}
          />
          <TouchableOpacity 
            onPress={handleSubmit} 
            disabled={submitReview.isPending || rating === 0 || !comment}
            style={{ backgroundColor: (rating === 0 || !comment) ? Theme.colors.border : Theme.colors.primary, paddingVertical: 12, borderRadius: 8, alignItems: 'center' }}
          >
            <Text style={{ color: '#FFF', fontWeight: '700' }}>{submitReview.isPending ? 'Submitting...' : 'Submit Review'}</Text>
          </TouchableOpacity>
        </View>
      )}

      {successMsg ? (
        <View style={{ backgroundColor: '#E0F2FE', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 16 }}>
          <Text style={{ color: Theme.colors.primary, fontWeight: '600' }}>{successMsg}</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function PropertyDetails() {
  const { id } = useLocalSearchParams();
  const { data: property, isLoading } = usePropertyDetails(id as string);
  const { data: wishlist } = useWishlist();
  const addToWishlist = useAddToWishlist();
  const removeFromWishlist = useRemoveFromWishlist();
  const bookAppointment = useBookAppointment();
  const createConversation = useCreateConversation();
  const [activeImage, setActiveImage] = useState(0);
  
  // Booking Modal State
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTime, setBookingTime] = useState('');

  if (isLoading || !property) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Theme.colors.background }}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
      </View>
    );
  }

  const isSaved = wishlist?.some((w: any) => w.property_id === property.id || w.id === property.id);

  const handleToggleWishlist = () => {
    if (isSaved) {
      removeFromWishlist.mutate(property.id);
    } else {
      addToWishlist.mutate(property.id);
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out this property: ${property.name} at ${property.location} for $${property.rent}/mo!`,
      });
    } catch (error) {
      console.error(error);
    }
  };

  const handleBookVisit = () => {
    if (!bookingDate || !bookingTime) return;
    bookAppointment.mutate({
      property_id: property.id,
      owner_id: property.owner_id,
      appointment_date: bookingDate,
      appointment_time: bookingTime
    });
    setShowBookingModal(false);
    router.push('/(user)/appointments');
  };

  const handleChatOwner = async () => {
    try {
      const conv = await createConversation.mutateAsync(property.id);
      router.push(`/(user)/chat/${conv.id}`);
    } catch (err) {
      console.error('Error starting chat', err);
    }
  };

  const images = property.images?.length > 0 ? property.images : [property.primary_image || 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80'];

  return (
    <View style={{ flex: 1, backgroundColor: Theme.colors.background }}>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        {/* Image Carousel */}
        <View style={{ height: 320, position: 'relative' }}>
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={(e) => setActiveImage(Math.round(e.nativeEvent.contentOffset.x / width))} scrollEventThrottle={16}>
            {images.map((img: string, idx: number) => (
              <Image key={idx} source={{ uri: img }} style={{ width, height: 320 }} />
            ))}
          </ScrollView>
          <View style={{ position: 'absolute', top: Platform.OS === 'ios' ? 60 : 40, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between' }}>
            <TouchableOpacity onPress={() => router.back()} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.8)', justifyContent: 'center', alignItems: 'center' }}>
              <ArrowLeft size={20} color={Theme.colors.textPrimary} />
            </TouchableOpacity>
            <View style={{ flexDirection: 'row' }}>
              <TouchableOpacity onPress={handleShare} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.8)', justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
                <Share2 size={20} color={Theme.colors.textPrimary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleToggleWishlist} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.8)', justifyContent: 'center', alignItems: 'center' }}>
                <Heart size={20} color={isSaved ? Theme.colors.danger : Theme.colors.textPrimary} fill={isSaved ? Theme.colors.danger : "transparent"} />
              </TouchableOpacity>
            </View>
          </View>
          <View style={{ position: 'absolute', bottom: 20, alignSelf: 'center', flexDirection: 'row' }}>
            {images.map((_: any, idx: number) => (
              <View key={idx} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: activeImage === idx ? '#FFFFFF' : 'rgba(255,255,255,0.5)', marginHorizontal: 4 }} />
            ))}
          </View>
        </View>

        <View style={{ padding: 24, paddingBottom: 100 }}>
          {/* Title & Price */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
            <View style={{ flex: 1, marginRight: 16 }}>
              <Text style={{ fontSize: 24, fontWeight: '800', color: Theme.colors.textPrimary, marginBottom: 8 }}>{property.name}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <MapPin size={16} color={Theme.colors.textSecondary} style={{ marginRight: 6 }} />
                <Text style={{ fontSize: 14, color: Theme.colors.textSecondary }}>{property.location}</Text>
              </View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 28, fontWeight: '800', color: Theme.colors.primary }}>${property.rent}</Text>
              <Text style={{ fontSize: 12, color: Theme.colors.textMuted }}>per month</Text>
            </View>
          </View>

          {/* Key Features */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#FFFFFF', padding: 16, borderRadius: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, marginBottom: 24 }}>
            <Feature icon={Bed} value={`${property.bedrooms || 1} Beds`} />
            <Feature icon={Bath} value={`${property.bathrooms || 1} Baths`} />
            <Feature icon={Maximize} value={`${property.area_sqft || 500} sqft`} />
            <Feature icon={Car} value={property.parking !== 'None' ? 'Parking' : 'No Parking'} />
          </View>

          {/* Description */}
          <Text style={{ fontSize: 18, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 12 }}>Description</Text>
          <Text style={{ fontSize: 14, color: Theme.colors.textSecondary, lineHeight: 22, marginBottom: 24 }}>
            {property.description}
          </Text>

          {/* Amenities */}
          <Text style={{ fontSize: 18, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 12 }}>Amenities</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 24 }}>
            {property.amenities?.map((amenity: string, idx: number) => (
              <View key={idx} style={{ width: '50%', flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                <Check size={16} color={Theme.colors.success} style={{ marginRight: 8 }} />
                <Text style={{ fontSize: 14, color: Theme.colors.textPrimary }}>{amenity}</Text>
              </View>
            ))}
          </View>

          {/* Owner Info & Trust */}
          <Text style={{ fontSize: 18, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 12 }}>Listed By</Text>
          <View style={{ backgroundColor: '#FFFFFF', padding: 16, borderRadius: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, marginBottom: 24 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: Theme.colors.lightBlue, justifyContent: 'center', alignItems: 'center', marginRight: 16, overflow: 'hidden' }}>
                {property.owner_avatar ? (
                  <Image source={{ uri: property.owner_avatar }} style={{ width: '100%', height: '100%' }} />
                ) : (
                  <Text style={{ fontSize: 20, color: Theme.colors.primary, fontWeight: 'bold' }}>{property.owner_name?.charAt(0) || 'O'}</Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: Theme.colors.textPrimary }}>{property.owner_name}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                  <TrustBadge type="owner" verified={property.owner_verified === 'Verified'} />
                </View>
              </View>
              <TouchableOpacity onPress={handleChatOwner} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: Theme.colors.lightBlue, justifyContent: 'center', alignItems: 'center' }}>
                <MessageCircle size={20} color={Theme.colors.primary} />
              </TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: Theme.colors.border, paddingTop: 16 }}>
              <View>
                <Text style={{ fontSize: 12, color: Theme.colors.textSecondary, marginBottom: 4 }}>Trust Score</Text>
                <Text style={{ fontSize: 18, fontWeight: '800', color: Theme.colors.success }}>{property.trust_score || 85}/100</Text>
              </View>
              <View>
                <Text style={{ fontSize: 12, color: Theme.colors.textSecondary, marginBottom: 4 }}>Property Status</Text>
                <TrustBadge type="property" verified={property.property_verified === 'Verified'} size="small" />
              </View>
            </View>
          </View>

          {/* Reviews Section */}
          <Text style={{ fontSize: 18, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 12 }}>Property Reviews</Text>
          <PropertyReviewsSection propertyId={property.id} />
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FFFFFF', padding: 20, paddingBottom: Platform.OS === 'ios' ? 34 : 20, borderTopWidth: 1, borderTopColor: Theme.colors.border, flexDirection: 'row' }}>
        <TouchableOpacity style={{ flex: 1, backgroundColor: Theme.colors.lightBlue, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginRight: 12 }} onPress={() => router.push('/(user)/compare-properties')}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: Theme.colors.primary }}>Compare</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => setShowBookingModal(true)}
          style={{ flex: 2, backgroundColor: Theme.colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', flexDirection: 'row', justifyContent: 'center' }}
        >
          <Calendar size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>Schedule Visit</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={showBookingModal} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <View style={{ backgroundColor: '#FFF', borderRadius: 16, padding: 24, width: '100%', maxWidth: 400 }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: Theme.colors.textPrimary, marginBottom: 16 }}>Schedule a Visit</Text>
            
            <Text style={{ fontSize: 13, color: Theme.colors.textSecondary, marginBottom: 4, fontWeight: '600' }}>Date (YYYY-MM-DD)</Text>
            <TextInput 
              value={bookingDate} 
              onChangeText={setBookingDate} 
              placeholder="e.g. 2026-06-10" 
              style={{ borderWidth: 1, borderColor: Theme.colors.border, borderRadius: 8, padding: 12, marginBottom: 16 }}
            />
            
            <Text style={{ fontSize: 13, color: Theme.colors.textSecondary, marginBottom: 4, fontWeight: '600' }}>Time (HH:MM AM/PM)</Text>
            <TextInput 
              value={bookingTime} 
              onChangeText={setBookingTime} 
              placeholder="e.g. 10:00 AM" 
              style={{ borderWidth: 1, borderColor: Theme.colors.border, borderRadius: 8, padding: 12, marginBottom: 24 }}
            />

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity onPress={() => setShowBookingModal(false)} style={{ flex: 1, padding: 14, alignItems: 'center', borderRadius: 8, backgroundColor: Theme.colors.cardBackground }}>
                <Text style={{ fontWeight: '600', color: Theme.colors.textSecondary }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleBookVisit} style={{ flex: 1, padding: 14, alignItems: 'center', borderRadius: 8, backgroundColor: Theme.colors.primary }}>
                <Text style={{ fontWeight: '600', color: '#FFF' }}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Feature({ icon: Icon, value }: any) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Icon size={24} color={Theme.colors.textSecondary} style={{ marginBottom: 4 }} />
      <Text style={{ fontSize: 12, fontWeight: '600', color: Theme.colors.textPrimary }}>{value}</Text>
    </View>
  );
}
