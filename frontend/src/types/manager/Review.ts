export interface Review {
    _id: string;
    userId: {
        name: string;
        email: string;
    };
    audiobookId: {
        _id: string;
        title: string;
        coverImage: string;
    };
    rating: number;
    comment: string;
    isReported: boolean;
    reportCount: number;
    likes: number;
    createdAt: string;
}