export interface Author {
    _id: string;
    name: string;
    email: string;
    avatar?: string;
    bio?: string;
    status: 'pending' | 'approved' | 'rejected' | 'suspended';
    totalAudiobooks: number;
    totalRevenue: number;
    totalListens: number;
    rating: number;
}