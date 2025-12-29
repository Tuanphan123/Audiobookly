import React, { useState, useEffect } from 'react';
import { ReviewsService } from '../../services/manager/ReviewsService';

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
  isEdited?: boolean;
}

interface Reply {
  _id: string;
  userId: {
    _id: string;
    name: string;
    avatar: string;
  };
  comment: string;
  createdAt: string;
  isEdited: boolean;
}

interface ReviewItemProps {
  review: Review;
  currentUserId?: string;
  onReviewDeleted?: () => void;
  onReviewUpdated?: () => void;
}

const ReviewItem: React.FC<ReviewItemProps> = ({
  review,
  currentUserId,
  onReviewDeleted,
  onReviewUpdated
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(review.likes || 0);
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replies, setReplies] = useState<Reply[]>([]);
  const [showAllReplies, setShowAllReplies] = useState(false);
  const [replyCount, setReplyCount] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [editComment, setEditComment] = useState(review.comment);
  const [editRating, setEditRating] = useState(review.rating);

  useEffect(() => {
    loadReplies();
  }, [review._id]);

  const loadReplies = async () => {
    try {
      const response = await ReviewsService.getReviewReplies(review._id, 1, 3);
      if (response.success) {
        setReplies(response.data.replies);
        setReplyCount(response.data.pagination.total);
      }
    } catch (error) {
      console.error('Error loading replies:', error);
    }
  };

  const renderStars = (rating: number, interactive: boolean = false, onRate?: (rating: number) => void) => {
    return Array.from({ length: 5 }, (_, i) => (
      <svg
        key={i}
        onClick={() => interactive && onRate && onRate(i + 1)}
        className={`w-5 h-5 ${i < rating ? 'text-amber-500' : 'text-slate-300'} ${
          interactive ? 'cursor-pointer hover:scale-110 transition' : ''
        }`}
        fill="currentColor"
        viewBox="0 0 20 20"
      >
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
    ));
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const handleLike = async () => {
    try {
      if (liked) {
        await ReviewsService.unlikeReview(review._id);
        setLiked(false);
        setLikeCount(prev => prev - 1);
      } else {
        await ReviewsService.likeReview(review._id);
        setLiked(true);
        setLikeCount(prev => prev + 1);
      }
    } catch (error: any) {
      console.error('Error toggling like:', error);
      alert(error.response?.data?.message || 'Không thể thực hiện thao tác');
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
    setEditComment(review.comment);
    setEditRating(review.rating);
    setShowMenu(false);
  };

  const handleSaveEdit = async () => {
    if (!editComment.trim()) {
      alert('Vui lòng nhập nội dung đánh giá');
      return;
    }

    if (editRating < 1 || editRating > 5) {
      alert('Vui lòng chọn số sao từ 1-5');
      return;
    }

    try {
      await ReviewsService.updateReview(review._id, {
        rating: editRating,
        comment: editComment.trim()
      });
      alert('Đã cập nhật đánh giá thành công!');
      setIsEditing(false);
      if (onReviewUpdated) {
        onReviewUpdated();
      }
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể cập nhật đánh giá');
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditComment(review.comment);
    setEditRating(review.rating);
  };

  const handleDelete = async () => {
    if (!confirm('Bạn có chắc muốn xóa đánh giá này?')) return;

    try {
      await ReviewsService.deleteReview(review._id);
      alert('Đã xóa đánh giá thành công!');
      if (onReviewDeleted) {
        onReviewDeleted();
      }
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể xóa đánh giá');
    }
  };

  const handleReport = async () => {
    const reason = prompt('Lý do báo cáo:\n1. Spam\n2. Không phù hợp\n3. Xúc phạm\n4. Giả mạo\n5. Khác\n\nNhập số (1-5):');
    
    if (!reason) return;

    const reasons = ['spam', 'inappropriate', 'offensive', 'fake', 'other'];
    const reasonIndex = parseInt(reason) - 1;

    if (reasonIndex < 0 || reasonIndex > 4) {
      alert('Lựa chọn không hợp lệ');
      return;
    }

    try {
      await ReviewsService.reportReview(review._id, reasons[reasonIndex]);
      alert('Đã báo cáo đánh giá. Chúng tôi sẽ xem xét!');
      setShowMenu(false);
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể báo cáo');
    }
  };

  const handleReply = async () => {
    if (!replyText.trim()) {
      alert('Vui lòng nhập nội dung trả lời');
      return;
    }

    try {
      await ReviewsService.replyToReview(review._id, replyText.trim());
      alert('Đã trả lời thành công!');
      setShowReplyForm(false);
      setReplyText('');
      loadReplies();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể trả lời');
    }
  };

  const isOwnReview = currentUserId === review.userId._id;

  return (
    <div className="bg-white shadow-md border border-slate-200 rounded-xl p-6">
      <div className="flex items-start gap-4">
        <img
          src={review.userId.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(review.userId.name)}
          alt={review.userId.name}
          className="w-12 h-12 rounded-full flex-shrink-0"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="text-slate-800 font-semibold">{review.userId.name}</div>
              <div className="flex items-center gap-2">
                {isEditing ? (
                  <div className="flex items-center gap-1">
                    {renderStars(editRating, true, setEditRating)}
                  </div>
                ) : (
                  <div className="flex">
                    {renderStars(review.rating)}
                  </div>
                )}
                <span className="text-slate-500 text-sm">
                  {formatDate(review.createdAt)}
                  {review.isEdited && ' (đã chỉnh sửa)'}
                </span>
              </div>
            </div>

            {!isEditing && (
              <div className="relative">
                <button
                  onClick={() => setShowMenu(!showMenu)}
                  className="text-slate-600 hover:text-slate-800"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                  </svg>
                </button>

                {showMenu && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)}></div>
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl border border-slate-200 z-20">
                      {isOwnReview ? (
                        <>
                          <button
                            onClick={handleEdit}
                            className="w-full text-left px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-t-lg"
                          >
                            Chỉnh sửa
                          </button>
                          <button
                            onClick={handleDelete}
                            className="w-full text-left px-4 py-2 text-rose-500 hover:bg-slate-50 rounded-b-lg"
                          >
                            Xóa
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={handleReport}
                          className="w-full text-left px-4 py-2 text-amber-500 hover:bg-slate-50 rounded-lg"
                        >
                          Báo cáo
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Comment */}
          {isEditing ? (
            <div className="space-y-3">
              <textarea
                value={editComment}
                onChange={(e) => setEditComment(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 text-slate-800 rounded-lg border border-slate-200 focus:outline-none focus:border-indigo-500"
                rows={4}
                maxLength={2000}
              />
              <div className="flex gap-2">
                <button
                  onClick={handleSaveEdit}
                  className="px-4 py-2 bg-blue-600 text-slate-800 rounded-lg hover:bg-indigo-700 transition"
                >
                  Lưu
                </button>
                <button
                  onClick={handleCancelEdit}
                  className="px-4 py-2 bg-slate-50 text-slate-800 rounded-lg hover:bg-slate-200 transition"
                >
                  Hủy
                </button>
              </div>
            </div>
          ) : (
            <p className="text-slate-800/80 mb-3">{review.comment}</p>
          )}

          {/* Actions */}
          {!isEditing && (
            <div className="flex items-center gap-4">
              {/* Like Button */}
              <button
                onClick={handleLike}
                className={`flex items-center gap-1 transition ${
                  liked ? 'text-blue-600' : 'text-slate-800/70 hover:text-slate-800'
                }`}
              >
                <svg className="w-5 h-5" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                </svg>
                <span className="text-sm">{likeCount}</span>
              </button>

              {/* Reply Button */}
              <button
                onClick={() => setShowReplyForm(!showReplyForm)}
                className="flex items-center gap-1 text-slate-800/70 hover:text-slate-800 transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-sm">Trả lời {replyCount > 0 && `(${replyCount})`}</span>
              </button>
            </div>
          )}

          {/* Reply Form */}
          {showReplyForm && (
            <div className="mt-4 space-y-2">
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Viết câu trả lời..."
                className="w-full px-3 py-2 bg-slate-800 text-slate-800 rounded-lg border border-slate-200 focus:outline-none focus:border-indigo-500"
                rows={3}
                maxLength={1000}
              />
              <div className="flex gap-2">
                <button
                  onClick={handleReply}
                  className="px-4 py-2 bg-blue-600 text-slate-800 rounded-lg hover:bg-indigo-700 transition"
                >
                  Gửi
                </button>
                <button
                  onClick={() => {
                    setShowReplyForm(false);
                    setReplyText('');
                  }}
                  className="px-4 py-2 bg-slate-50 text-slate-800 rounded-lg hover:bg-slate-200 transition"
                >
                  Hủy
                </button>
              </div>
            </div>
          )}

          {/* Replies List */}
          {replies.length > 0 && (
            <div className="mt-4 space-y-3 pl-4 border-l-2 border-slate-200">
              {replies.slice(0, showAllReplies ? replies.length : 3).map((reply) => (
                <div key={reply._id} className="flex items-start gap-3">
                  <img
                    src={reply.userId.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(reply.userId.name)}
                    alt={reply.userId.name}
                    className="w-8 h-8 rounded-full flex-shrink-0"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-slate-800/90 text-sm font-medium">{reply.userId.name}</span>
                      <span className="text-slate-800/50 text-xs">
                        {formatDate(reply.createdAt)}
                        {reply.isEdited && ' (đã chỉnh sửa)'}
                      </span>
                    </div>
                    <p className="text-slate-800/80 text-sm">{reply.comment}</p>
                  </div>
                </div>
              ))}
              
              {replyCount > 3 && !showAllReplies && (
                <button
                  onClick={() => setShowAllReplies(true)}
                  className="text-blue-600 hover:text-indigo-300 text-sm"
                >
                  Xem thêm {replyCount - 3} câu trả lời
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReviewItem;