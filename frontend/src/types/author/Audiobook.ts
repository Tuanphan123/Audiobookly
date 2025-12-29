export interface AudiobookFormData {
  title: string;
  description: string;
  genre: string;
  price: number;
  language: string;
  author: string;
  narrator: string;
  duration: number;
  publisher: string;
  isbn: string;
  publishedDate: string;
  isFree: boolean;
}

export interface Chapter {
  id: string;
  title: string;
  duration: number;
  file?: File;
  order: number;
  audioUrl?: string;
}

export interface Audiobook {
  _id: string;
  title: string;
  description: string;
  author: string;
  narrator: string;
  publisher: string;
  publishedDate: string;
  coverImage: string;
  price: number;
  isFree: boolean;
  rating: number;
  totalReviews: number;
  totalListens: number;
  duration: number;
  genre: string;
  language: string;
  isbn: string;
  demoAudioUrl?: string;
  chapters: Chapter[];
  status: 'pending' | 'approved' | 'rejected';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AudiobookStats {
  totalBooks: number;
  totalRevenue: number;
  totalListens: number;
  averageRating: number;
}