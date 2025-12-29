// types/Author.ts

export interface BankAccount {
    bankName: string;
    accountNumber: string;
    accountHolder: string;
}

// ✅ THÊM: Interface cho stats
export interface AuthorStats {
    totalAudiobooks: number;
    totalFollowers: number;
    totalListens: number;
    averageRating: number;
}

export interface Author {
    _id: string;
    userId: {
        _id: string;
        name: string;
        email: string;
        avatar?: string;
    };
    bio?: string;
    profileImage?: string;
    
    // ✅ THÊM: Các field mới
    phone?: string;
    location?: string;
    specialization?: string;
    yearsOfExperience?: number;
    
    socialLinks?: {
        facebook?: string;
        twitter?: string;
        instagram?: string;
        website?: string;
    };
    bankAccount?: BankAccount;
    
    stats?: AuthorStats;
    
    isVerified: boolean;
    totalBooks: number;
    totalRevenue: number;
    createdAt: string;
    updatedAt: string;
}

export interface NavigationState {
    refresh?: boolean;
    updated?: boolean;
    updatedBookId?: string;
}