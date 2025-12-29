// src/types/Library.ts

export interface LibraryAudiobook {
  _id: string;
  title: string;
  author: string;
  narrator: string;
  coverImage: string;
  genre: string;
  rating: number;
  totalReviews: number;
  duration: number;
  language: string;
  price: number;
  isFree: boolean;
}

export interface LibraryItem {
  _id: string;
  userId: string;
  audiobookId: LibraryAudiobook | string; // Có thể là object hoặc string ID
  title?: string;
  author?: string;
  narrator?: string;
  coverImage?: string;
  genre?: string;
  rating?: number;
  totalReviews?: number;
  duration?: number;
  language?: string;
  progress: number;
  lastPlayed: string | null;
  addedAt: string;
  purchaseDate: string;
}

export interface MappedLibraryBook {
  _id: string;
  title: string;
  author: string;
  narrator: string;
  coverImage: string;
  genre: string;
  rating: number;
  totalReviews: number;
  duration: number;
  language: string;
  progress: number;
  lastPlayed: string | null;
  addedAt: string;
}