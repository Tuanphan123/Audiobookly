// File: src/components/customer/InlineReviewForm.tsx
import React, { useState } from 'react';
import { ReviewsService } from '../../services/manager/ReviewsService';

interface InlineReviewFormProps {
  audiobookId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

const InlineReviewForm: React.FC<InlineReviewFormProps> = ({
  audiobookId,
  onSuccess,
  onCancel
}) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [hoveredRating, setHoveredRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!comment.trim()) {
      setError('Vui lòng nhập nội dung đánh giá');
      return;
    }

    if (comment.length > 2000) {
      setError('Nội dung không được vượt quá 2000 ký tự');
      return;
    }

    if (rating < 1 || rating > 5) {
      setError('Vui lòng chọn số sao từ 1-5');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      console.log('📤 Submitting review:', {
        audiobookId,
        rating,
        comment: comment.trim()
      });

      const response = await ReviewsService.createReview({
        audiobookId,
        rating,
        comment: comment.trim()
      });

      console.log('✅ Review created:', response);
      alert('Đã tạo đánh giá thành công!');
      onSuccess();
    } catch (error: any) {
      console.error('❌ Create review error:', error);
      console.error('📋 Error response:', error.response?.data);
      
      const errorMessage = error.response?.data?.message || 
                          error.message || 
                          'Không thể tạo đánh giá. Vui lòng thử lại!';
      
      setError(errorMessage);
      alert(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = () => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onMouseEnter={() => setHoveredRating(star)}
            onMouseLeave={() => setHoveredRating(0)}
            onClick={() => setRating(star)}
            className="focus:outline-none transition-transform hover:scale-110"
          >
            <svg
              className={`w-8 h-8 ${
                star <= (hoveredRating || rating)
                  ? 'text-amber-500 fill-amber-500'
                  : 'text-slate-300 fill-slate-300'
              }`}
              viewBox="0 0 20 20"
            >
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          </button>
        ))}
        <span className="ml-2 text-slate-800 font-medium">{rating}/5</span>
      </div>
    );
  };

  return (
    <div className="bg-white shadow-lg rounded-xl p-6 mb-6 border border-blue-200">
      <h3 className="text-xl font-semibold text-slate-800 mb-4">Viết đánh giá</h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Rating */}
        <div>
          <label className="block text-slate-800 mb-2 font-medium">
            Đánh giá của bạn
          </label>
          {renderStars()}
        </div>

        {/* Comment */}
        <div>
          <label className="block text-slate-800 mb-2 font-medium">
            Nhận xét
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Chia sẻ cảm nhận của bạn về audiobook này..."
            className="w-full px-4 py-3 bg-white text-slate-800 rounded-lg border border-slate-300 focus:border-blue-500 focus:outline-none resize-none"
            rows={5}
            maxLength={2000}
            disabled={submitting}
          />
          <div className="flex justify-between items-center mt-2">
            <span className="text-sm text-slate-600">
              {comment.length}/2000 ký tự
            </span>
            {error && (
              <span className="text-sm text-rose-500">{error}</span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting || !comment.trim()}
            className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {submitting ? 'Đang gửi...' : 'Gửi đánh giá'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="px-6 py-3 bg-slate-200 text-slate-700 rounded-lg font-semibold hover:bg-slate-300 disabled:opacity-50 transition"
          >
            Hủy
          </button>
        </div>
      </form>
    </div>
  );
};

export default InlineReviewForm;