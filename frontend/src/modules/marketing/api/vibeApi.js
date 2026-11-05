import { apiClient, safeApiCall } from '@/shared/api/client';

export const DEFAULT_VIBE_DATA = {
  overallScore: 4.8,
  totalReviews: 184,
  recommendationRate: 96,
  breakdown: {
    ambience: 4.9,
    service: 4.8,
    cleanliness: 5.0,
    value: 4.7,
    musicNoise: 4.6
  },
  popularVibeTags: [
    { tag: '✨ Ocean View Balconies', count: 142, icon: 'Sparkles', color: 'teal' },
    { tag: '🌿 Peaceful & Quiet', count: 128, icon: 'Leaf', color: 'emerald' },
    { tag: '👨‍👩‍👧 Family Friendly', count: 115, icon: 'Users', color: 'blue' },
    { tag: '💻 Fast Wi-Fi & Work Friendly', count: 98, icon: 'Wifi', color: 'indigo' },
    { tag: '☕ Cozy Aesthetics', count: 87, icon: 'Coffee', color: 'amber' },
    { tag: '🎉 Late Night Dining', count: 76, icon: 'Moon', color: 'purple' },
    { tag: '🐾 Pet Friendly', count: 45, icon: 'Heart', color: 'rose' }
  ],
  reviews: [
    {
      id: 'rev-01',
      guestName: 'Dr. Alok Mishra',
      guestAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      rating: 5.0,
      vibeScore: 5.0,
      date: 'Yesterday at 4:15 PM',
      stayDetails: 'Deluxe Heritage Room #101 • 3-Night Stay',
      verified: true,
      sentiment: 'POSITIVE',
      vibeTags: ['✨ Ocean View Balconies', '🌿 Peaceful & Quiet'],
      dimensionRatings: {
        ambience: 5.0,
        service: 5.0,
        cleanliness: 5.0,
        value: 4.5
      },
      comment: 'Exceptional stay near the Golden Beach! The sea breeze from our private balcony was mesmerizing. Digital check-in with e-KYC was done in literally 40 seconds at the front desk. Housekeeping was pristine and breakfast was royal.',
      photos: [
        'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=500&q=80',
        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=500&q=80'
      ],
      reply: 'Namaste Dr. Mishra! We are thrilled to hear you enjoyed the ocean views and our paperless digital check-in. It was a pleasure hosting you and your family. Looking forward to your next visit to Puri!',
      repliedAt: 'Yesterday at 6:30 PM',
      repliedBy: 'General Manager, Kalinga Residency'
    },
    {
      id: 'rev-02',
      guestName: 'Sarah Jenkins',
      guestAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
      rating: 5.0,
      vibeScore: 4.9,
      date: '3 days ago',
      stayDetails: 'Royal Ocean View Suite #201 • Leisure Trip',
      verified: true,
      sentiment: 'POSITIVE',
      vibeTags: ['💻 Fast Wi-Fi & Work Friendly', '✨ Ocean View Balconies'],
      dimensionRatings: {
        ambience: 5.0,
        service: 5.0,
        cleanliness: 5.0,
        value: 4.8
      },
      comment: 'Working remotely from the rooftop cafe overlooking the Bay of Bengal was the highlight of my trip to Odisha. High-speed 300 Mbps Wi-Fi worked flawlessly even during video calls with London.',
      photos: [
        'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=500&q=80'
      ],
      reply: 'Thank you Sarah! Delighted that our high-speed guest fiber supported your work seamlessly. Hope to see you back on your next seaside workcation!',
      repliedAt: '2 days ago',
      repliedBy: 'Operations Lead'
    },
    {
      id: 'rev-03',
      guestName: 'Capt. Vikramaditya Rath',
      guestAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      rating: 4.5,
      vibeScore: 4.7,
      date: '5 days ago',
      stayDetails: 'Royal Ocean View Suite #202 • Family Holiday',
      verified: true,
      sentiment: 'POSITIVE',
      vibeTags: ['👨‍👩‍👧 Family Friendly', '☕ Cozy Aesthetics'],
      dimensionRatings: {
        ambience: 4.5,
        service: 5.0,
        cleanliness: 5.0,
        value: 4.5
      },
      comment: 'Very polite front desk staff and hassle-free valet parking. Food at the multicuisine restaurant was delicious, specially the authentic prawn malai curry and hot chhena poda for dessert.',
      photos: [],
      reply: null,
      repliedAt: null,
      repliedBy: null
    },
    {
      id: 'rev-04',
      guestName: 'Priya Mohanty',
      guestAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
      rating: 4.8,
      vibeScore: 4.8,
      date: '1 week ago',
      stayDetails: 'Deluxe Heritage Room #103 • Weekend Stay',
      verified: true,
      sentiment: 'POSITIVE',
      vibeTags: ['🌿 Peaceful & Quiet', '🐾 Pet Friendly'],
      dimensionRatings: {
        ambience: 5.0,
        service: 4.8,
        cleanliness: 5.0,
        value: 4.5
      },
      comment: 'One of the few high-standard pet-friendly hotels near the coast. Our golden retriever loved running on the lawn in the morning. Cleanliness was top-tier.',
      photos: [
        'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=500&q=80'
      ],
      reply: 'Namaste Priya! We love hosting our furry friends. Give your puppy our warm regards and we hope to welcome both of you back soon!',
      repliedAt: '6 days ago',
      repliedBy: 'Guest Relations Manager'
    }
  ]
};

export const vibeApi = {
  getVibeOverview: async (propertyId) => {
    return safeApiCall(
      () => apiClient.get('/business/hotel/reviews', { params: { propertyId } }),
      DEFAULT_VIBE_DATA
    );
  },

  postReply: async (reviewId, replyText, senderName) => {
    return safeApiCall(
      () => apiClient.post(`/business/hotel/reviews/${reviewId}/reply`, { reply: replyText, senderName }),
      { success: true, reviewId, reply: replyText, repliedAt: new Date().toISOString() }
    );
  },

  reportReview: async (reviewId, reason) => {
    return safeApiCall(
      () => apiClient.post(`/business/hotel/reviews/${reviewId}/report`, { reason }),
      { success: true, reviewId, reason }
    );
  },

  submitNewReview: async (reviewData) => {
    return safeApiCall(
      () => apiClient.post('/business/hotel/reviews', reviewData),
      { success: true, ...reviewData, id: `rev-${Date.now()}` }
    );
  }
};

