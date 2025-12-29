import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { SearchBar, ConfirmDialog } from '../../components/manager/SharedComponents';
import { ReviewStats } from '../../components/manager/ReviewManagement';
import { ReviewsService } from '../../services/manager/ReviewsService';

// Local interface với đầy đủ properties
interface ReviewData {
  _id: string;
  audiobookId: {
    _id: string;
    title: string;
    coverImage: string;
  };
  userId: {
    _id: string;
    name: string;
    email: string;
    avatar?: string;
  };
  rating: number;
  comment: string;
  images?: string[];
  videos?: string[];
  likes: number;
  isReported: boolean;
  reportCount?: number;
  createdAt: string;
  updatedAt: string;
}

const Reviews: React.FC = () => {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState<ReviewData[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'reported'>('all');
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [showReportDetails, setShowReportDetails] = useState(false);
  
  const [stats, setStats] = useState({
    total: 0,
    avgRating: 0,
    ratingDistribution: {
      5: 0,
      4: 0,
      3: 0,
      2: 0,
      1: 0
    },
    reported: 0
  });

  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 20,
    pages: 0
  });
  
  useEffect(() => {
    fetchReviews();
    fetchStats();
  }, [filter, search, pagination.page]);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const response = await ReviewsService.getAllReviews({
        filter,
        search,
        page: pagination.page,
        limit: pagination.limit
      });
      
      console.log('📊 API Response:', response);
      console.log('📝 Reviews:', response.data.reviews);
      
      setReviews(response.data.reviews);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Failed to fetch reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await ReviewsService.getReviewStats();
      console.log('📈 Stats Response:', response.data);
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const fetchReportDetails = async (reviewId: string) => {
    try {
      const response = await ReviewsService.getReportDetails(reviewId);
      setSelectedReport(response.data);
      setShowReportDetails(true);
    } catch (error) {
      console.error('Failed to fetch report details:', error);
      alert('Không thể tải thông tin báo cáo');
    }
  };

  const handleCleanupInvalid = async () => {
    if (!confirm('Bạn có chắc muốn xóa TẤT CẢ các reviews có dữ liệu không hợp lệ?')) {
      return;
    }

    try {
      setLoading(true);
      const response = await ReviewsService.cleanupInvalidReviews();
      alert(`✅ Đã xóa ${response.deletedCount} reviews không hợp lệ`);
      fetchReviews();
      fetchStats();
    } catch (error: any) {
      console.error('Cleanup error:', error);
      alert('❌ Lỗi khi cleanup: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      await ReviewsService.deleteReviewAsManager(deleteId);
      setReviews(reviews.filter(r => r._id !== deleteId));
      setShowDeleteDialog(false);
      setDeleteId(null);
      await fetchStats();
      alert('Đã xóa đánh giá thành công!');
    } catch (error: any) {
      console.error('Delete error:', error);
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error || 
                          'Không thể xóa đánh giá. Vui lòng thử lại!';
      alert(`Lỗi ${error.response?.status || 'Unknown'}: ${errorMessage}`);
    }
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => (
          <svg
            key={star}
            className={`w-5 h-5 ${
              star <= rating ? 'text-yellow-400' : 'text-gray-300'
            }`}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        ))}
      </div>
    );
  };

  const getReasonLabel = (reason: string) => {
    const reasons: { [key: string]: string } = {
      spam: '🚫 Spam',
      inappropriate: '⚠️ Không phù hợp',
      offensive: '😡 Xúc phạm',
      fake: '🎭 Giả mạo',
      other: '❓ Khác'
    };
    return reasons[reason] || reason;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reviews Management</h1>
        <p className="text-gray-600 mt-1">Quản lý đánh giá và phản hồi từ khách hàng</p>
      </div>

      <ReviewStats stats={stats} />

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0 md:space-x-4">
          <div className="flex-1 max-w-md">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Tìm kiếm đánh giá..."
            />
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                filter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Tất cả ({stats.total})
            </button>
            <button
              onClick={() => setFilter('reported')}
              className={`px-4 py-2 rounded-lg font-medium transition flex items-center gap-2 ${
                filter === 'reported'
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <span>🚨 Bị báo cáo</span>
              {stats.reported > 0 && (
                <span className="px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">
                  {stats.reported}
                </span>
              )}
            </button>
            <button
              onClick={handleCleanupInvalid}
              className="px-4 py-2 rounded-lg font-medium bg-orange-600 text-white hover:bg-orange-700 transition"
              title="Xóa tất cả reviews có dữ liệu không hợp lệ"
            >
              🧹 Dọn dẹp
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : reviews.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">Không có đánh giá</h3>
          <p className="mt-1 text-sm text-gray-500">
            {filter === 'reported' 
              ? 'Không có review nào bị báo cáo' 
              : 'Chưa có đánh giá nào được tìm thấy'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow divide-y divide-gray-200">
          {reviews.map((review) => {
            if (!review.audiobookId || !review.userId) {
              return (
                <div key={review._id} className="p-6 bg-red-50 border-l-4 border-red-400">
                  <div className="flex items-start">
                    <svg className="w-6 h-6 text-red-400 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <div className="flex-1">
                      <h3 className="font-medium text-red-800">Dữ liệu không hợp lệ</h3>
                      <p className="text-sm text-red-700 mt-1">
                        Review này có dữ liệu bị thiếu (audiobook hoặc user đã bị xóa)
                      </p>
                      <button
                        onClick={() => {
                          setDeleteId(review._id);
                          setShowDeleteDialog(true);
                        }}
                        className="mt-2 text-red-600 hover:text-red-700 font-medium text-sm"
                      >
                        Xóa review này
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div key={review._id} className="p-6 hover:bg-gray-50 transition">
                <div className="flex items-start space-x-4">
                  <img
                    src={review.audiobookId.coverImage || '/placeholder-cover.jpg'}
                    alt={review.audiobookId.title || 'Audiobook'}
                    className="w-20 h-20 rounded object-cover flex-shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/placeholder-cover.jpg';
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900 text-lg">
                          {review.audiobookId.title || 'Không có tiêu đề'}
                        </h3>
                        <div className="flex items-center gap-2 mt-1">
                          <p className="text-sm text-gray-600">
                            bởi {review.userId.name || 'Người dùng ẩn danh'}
                          </p>
                          <span className="text-gray-400">•</span>
                          <span className="text-sm text-gray-500">
                            {new Date(review.createdAt).toLocaleDateString('vi-VN')}
                          </span>
                        </div>
                        <div className="mt-2">{renderStars(review.rating)}</div>
                      </div>
                      
                      {review.isReported && (
                        <div className="flex flex-col items-end gap-2">
                          <span className="px-3 py-1 bg-red-100 text-red-800 text-xs font-medium rounded-full whitespace-nowrap">
                            🚨 Bị báo cáo ({review.reportCount})
                          </span>
                          <button
                            onClick={() => fetchReportDetails(review._id)}
                            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                          >
                            Xem chi tiết báo cáo →
                          </button>
                        </div>
                      )}
                    </div>
                    
                    <p className="mt-3 text-gray-700 leading-relaxed">{review.comment}</p>
                    
                    {review.images && review.images.length > 0 && (
                      <div className="mt-3 flex gap-2 flex-wrap">
                        {review.images.map((image, index) => (
                          <img
                            key={index}
                            src={image}
                            alt={`Review ${index + 1}`}
                            className="w-20 h-20 rounded object-cover"
                          />
                        ))}
                      </div>
                    )}
                    
                    <div className="mt-4 flex items-center justify-between">
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                          </svg>
                          {review.likes} likes
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          setDeleteId(review._id);
                          setShowDeleteDialog(true);
                        }}
                        className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg font-medium text-sm transition"
                      >
                        Xóa review
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="bg-white rounded-lg shadow p-4 flex items-center justify-between">
          <button
            onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
            disabled={pagination.page === 1}
            className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition"
          >
            ← Trước
          </button>
          <span className="text-sm text-gray-600">
            Trang {pagination.page} / {pagination.pages}
          </span>
          <button
            onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
            disabled={pagination.page === pagination.pages}
            className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition"
          >
            Sau →
          </button>
        </div>
      )}

      {/* Report Details Modal */}
      {showReportDetails && selectedReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <h3 className="text-lg font-semibold text-gray-900">Chi tiết báo cáo</h3>
              <button
                onClick={() => {
                  setShowReportDetails(false);
                  setSelectedReport(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              {selectedReport.reports?.map((report: any, index: number) => (
                <div key={index} className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <span className="text-sm font-medium text-red-600">
                      {getReasonLabel(report.reason)}
                    </span>
                    <span className="text-xs text-gray-500">
                      {new Date(report.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 mb-2">
                    <span className="font-medium">Người báo cáo:</span> {report.reportedBy?.name || 'Unknown'}
                  </p>
                  {report.description && (
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Mô tả:</span> {report.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={showDeleteDialog}
        title="Xóa đánh giá"
        message="Bạn có chắc chắn muốn xóa đánh giá này? Hành động này không thể hoàn tác."
        confirmText="Xóa"
        cancelText="Hủy"
        onConfirm={handleDelete}
        onCancel={() => {
          setShowDeleteDialog(false);
          setDeleteId(null);
        }}
        type="danger"
      />
    </div>
  );
};

export default Reviews;