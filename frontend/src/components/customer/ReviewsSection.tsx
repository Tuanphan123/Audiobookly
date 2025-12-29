import React from 'react';
import RatingSummary from './RatingSummary';
import ReviewItem from './ReviewItem';

interface Review {
    _id: string;
    userId: {
        _id: string;
        name: string;
        avatar: string;
    };
    rating: number;
    comment: string;
    images: string[];
    videos: string[];
    likes: number;
    createdAt: string;
    updatedAt: string;
}

interface Audiobook {
    _id: string;
    rating: number;
    totalReviews: number;
}

interface ReviewsSectionProps {
    audiobook: Audiobook;
    reviews: Review[];
    reviewFilter: number | null;
    hasAccess: boolean;
    currentUserId?: string;
    onFilterChange: (filter: number | null) => void;
    onNavigateToReview: () => void;
    onReviewsChanged?: () => void;
}

const ReviewsSection: React.FC<ReviewsSectionProps> = ({
    audiobook,
    reviews,
    reviewFilter,
    hasAccess,
    currentUserId,
    onFilterChange,
    onNavigateToReview,
    onReviewsChanged
}) => {
    return (
        <div className="space-y-6">
            {/* Rating Summary */}
            <RatingSummary
                rating={audiobook.rating}
                totalReviews={audiobook.totalReviews}
                reviews={reviews}
            />

            {/* Filter Reviews */}
            <div className="flex gap-2 overflow-x-auto">
                <button
                    onClick={() => onFilterChange(null)}
                    className={`px-4 py-2 rounded-lg whitespace-nowrap transition ${reviewFilter === null
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                >
                    Tất cả
                </button>
                {[5, 4, 3, 2, 1].map((star) => (
                    <button
                        key={star}
                        onClick={() => onFilterChange(star)}
                        className={`px-4 py-2 rounded-lg whitespace-nowrap transition flex items-center gap-1 ${reviewFilter === star
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                    >
                        {star}
                        <svg className="w-4 h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                    </button>
                ))}
            </div>

            {/* Reviews List */}
            <div className="space-y-4">
                {reviews.length === 0 ? (
                    <div className="bg-white shadow-md border border-slate-200 rounded-xl p-12 text-center">
                        <svg className="w-16 h-16 text-slate-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                        <p className="text-slate-600">Chưa có đánh giá nào</p>
                    </div>
                ) : (
                    reviews.map((review) => (
                        <ReviewItem 
                            key={review._id} 
                            review={review}
                            currentUserId={currentUserId}
                            onReviewDeleted={onReviewsChanged}
                        />
                    ))
                )}
            </div>

            {/* Write Review Button */}
            {hasAccess && (
                <div className="text-center">
                    <button
                        onClick={onNavigateToReview}
                        className="bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-blue-700 transition"
                    >
                        Viết đánh giá
                    </button>
                </div>
            )}
        </div>
    );
};

export default ReviewsSection;