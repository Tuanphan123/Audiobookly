// ==================== ANALYTICS TYPES ====================
export interface DashboardAnalytics {
  pageViews: number;
  uniqueVisitors: number;
  orders: number;
  revenue: number;
  demoPlays: number;
  purchases: number;
  conversionRate: string;
}

export interface ConversionFunnelStep {
  step: 'view' | 'add_to_cart' | 'checkout' | 'purchase';
  count: number;
  uniqueCount: number;
  conversionRate?: string;
  dropOffRate?: string;
}

export interface TopAudiobook {
  _id: string;
  title: string;
  author: string;
  coverImage: string;
  totalDemoPlays: number;
  totalPurchases: number;
  totalRevenue: number;
  conversionRate: number;
}

export interface RetentionReport {
  cohortDate: string;
  totalUsers: number;
  day7Retention: {
    users: number;
    rate: string;
  };
  day30Retention: {
    users: number;
    rate: string;
  };
}

export interface ChatbotAnalytics {
  totalMessages: number;
  userMessages: number;
  botMessages: number;
  uniqueUsers: number;
  averageMessagesPerUser: string;
  interactionRate: string;
  dailyStats: Array<{
    date: string;
    count: number;
    uniqueUsers: number;
  }>;
}

// ==================== AUDIOBOOK TYPES ====================
export interface Audiobook {
  _id: string;
  title: string;
  description: string;
  author: string;
  narrator?: string;
  genre: string;
  language: string;
  duration?: number;
  price: number;
  isFree: boolean;
  coverImage: string;
  demoAudioUrl?: string;
  fullAudioUrl: string;
  rating?: number;
  totalReviews?: number;
  totalListens?: number;
  publisher?: string;
  publishedDate?: string;
  status?: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface AudiobookFormData {
  title: string;
  description: string;
  author: string;
  narrator?: string;
  genre: string;
  language: string;
  duration?: number;
  price: number;
  isFree: boolean;
  publisher?: string;
  publishedDate?: string;
  coverImage?: File;
  demoAudio?: File;
  fullAudio?: File;
}

export interface AudiobookFilters {
  genre?: string;
  isFree?: string;
  search?: string;
  sortBy?: string;
  minPrice?: number;
  maxPrice?: number;
  language?: string;
  status?: 'pending' | 'approved' | 'rejected';
  page?: number;
  limit?: number;
}

export interface AudiobookStats {
  total: number;
  free: number;
  paid: number;
  avgPrice: number;
  genreStats: {
    _id: string;
    count: number;
  }[];
}

// ==================== AUTHOR TYPES ====================
export interface Author {
  _id: string;
  userId: string;
  name: string;
  email: string;
  avatar?: string;
  bio?: string;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  isVerified: boolean;
  totalAudiobooks: number;
  totalRevenue: number;
  totalListens: number;
  rating: number;
  createdAt: string;
  approvedAt?: string;
  rejectedAt?: string;
  rejectionReason?: string;
}

export interface AuthorPerformance {
  authorId: string;
  period: string;
  audiobooks: number;
  revenue: number;
  listens: number;
  purchases: number;
  averageRating: number;
  topAudiobooks: {
    id: string;
    title: string;
    revenue: number;
    listens: number;
  }[];
}

export interface AuthorFilters {
  status?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface ApprovalData {
  status: 'approved' | 'rejected';
  reason?: string;
  note?: string;
}

export interface EmailData {
  subject: string;
  message: string;
  authorIds: string[];
}

// ==================== COUPON TYPES ====================
export interface Coupon {
  _id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  validFrom: string;
  validTo: string;
  minOrderValue: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  stats?: {
    usageCount: number;
    totalDiscount: number;
  };
}

export interface CouponFormData {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  validFrom: string;
  validTo: string;
  minOrderValue: number;
  maxDiscount?: number;
  usageLimit: number;
  isActive: boolean;
}

export interface CouponStats {
  totalCoupons: number;
  activeCoupons: number;
  inactiveCoupons: number;
  totalAssigned: number;
  totalUsed: number;
  totalDiscount: number;
  totalOrders: number;
}

// ==================== CUSTOMER TYPES ====================
export interface Customer {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  isActive: boolean;
  totalOrders: number;
  totalSpent: number;
  totalAudiobooks: number;
  lastOrderDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerStats {
  total: number;
  active: number;
  inactive: number;
  totalRevenue: number;
  avgOrderValue: number;
  newThisMonth: number;
}

export interface CustomerOrder {
  _id: string;
  orderNumber: string;
  orderDate: string;
  totalAmount: number;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  items: Array<{
    _id: string;
    title: string;
    price: number;
  }>;
}

export interface CustomerMessage {
  _id: string;
  message: string;
  isManager: boolean;
  createdAt: string;
}

export interface RefundRequest {
  orderId: string;
  amount: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
}

// ==================== ORDER TYPES ====================
export interface Order {
  _id: string;
  orderNumber: string;
  userId: {
    _id: string;
    name: string;
    email: string;
  };
  couponId?: {
    _id: string;
    code: string;
    discountValue: number;
  };
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  status: 'pending' | 'processing' | 'completed' | 'cancelled' | 'failed';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  orderDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderDetail {
  _id: string;
  orderId: string;
  audiobookId: {
    _id: string;
    title: string;
    author: string;
    price: number;
    coverImage: string;
  };
  quantity: number;
  price: number;
}

export interface OrderStats {
  total: number;
  pending: number;
  completed: number;
  cancelled: number;
  totalRevenue: number;
  ordersByDate: Array<{
    _id: string;
    count: number;
  }>;
  ordersByStatus: Array<{
    status: string;
    count: number;
  }>;
}

// ==================== REVIEW TYPES ====================
export interface Review {
  _id: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    avatar?: string;
  };
  audiobookId: {
    _id: string;
    title: string;
    author: string;
    coverImage: string;
  };
  orderId: string;
  rating: number;
  comment: string;
  images: string[];
  videos: string[];
  isEdited: boolean;
  isReported: boolean;
  reportCount: number;
  likes: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewReport {
  _id: string;
  userId: {
    _id: string;
    name: string;
    email: string;
  };
  reviewId: {
    _id: string;
    rating: number;
    comment: string;
    userId: {
      name: string;
    };
    audiobookId: {
      title: string;
    };
  };
  reason: 'spam' | 'inappropriate' | 'offensive' | 'fake' | 'other';
  description?: string;
  status: 'pending' | 'reviewed' | 'resolved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface ReviewStats {
  total: {
    reviews: number;
    reports: number;
    reviewsWithMedia: number;
    avgRating: number;
  };
  reportsByStatus: {
    [key: string]: number;
  };
  reportsByReason: Array<{
    _id: string;
    count: number;
  }>;
  ratingDistribution: {
    [key: number]: number;
  };
  topReviewers: Array<{
    userId: string;
    name: string;
    email: string;
    reviewCount: number;
    avgRating: number;
  }>;
  mostReportedReviews: Array<{
    reviewId: string;
    reportCount: number;
    rating: number;
    comment: string;
    audiobookTitle: string;
    isReported: boolean;
  }>;
}