// src/types/Wishlist.ts

export interface WishlistAudiobook {
  _id: string;
  title: string;
  author: string;
  coverImage: string;
  price: number;
  genre: string;
  rating: number;
  totalReviews: number;
  duration: number;
  language: string;
  isFree: boolean;
}

export interface WishlistItem {
  _id: string;
  userId: string;
  audiobookId: WishlistAudiobook | string; // Có thể là object hoặc string
  audiobook?: WishlistAudiobook | string; // Backup field name
  addedAt: string;
  notifyOnDiscount: boolean;
  originalPrice?: number;
  currentPrice?: number;
  hasDiscount?: boolean;
  discountPercentage?: number;
}

export interface WishlistResponse {
  success: boolean;
  data: {
    items: WishlistItem[];
    total: number;
  };
}