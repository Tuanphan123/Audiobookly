import apiClient from '../../utils/axios';

export interface CreateReviewData {
  audiobookId: string;
  rating: number;
  comment: string;
  orderId?: string;
}

export interface UpdateReviewData {
  rating?: number;
  comment?: string;
}

export interface ReviewFilters {
  rating?: number;
  sortBy?: 'recent' | 'helpful' | 'rating_high' | 'rating_low';
  page?: number;
  limit?: number;
}

export const ReviewsService = {
  // ==================== CUSTOMER REVIEWS ====================
  
  /**
   * Tạo review mới
   */
  createReview: async (data: CreateReviewData, files?: { images?: File[], videos?: File[] }) => {
    const formData = new FormData();
    formData.append('audiobookId', data.audiobookId);
    formData.append('rating', data.rating.toString());
    formData.append('comment', data.comment);
    
    // orderId là optional
    if (data.orderId) {
      formData.append('orderId', data.orderId);
    }

    // Thêm images
    if (files?.images) {
      files.images.forEach(image => {
        formData.append('images', image);
      });
    }

    // Thêm videos
    if (files?.videos) {
      files.videos.forEach(video => {
        formData.append('videos', video);
      });
    }

    const response = await apiClient.post('/customer/reviews', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  /**
   * Cập nhật review
   */
  updateReview: async (reviewId: string, data: UpdateReviewData, files?: { images?: File[], videos?: File[] }) => {
    const formData = new FormData();
    
    if (data.rating !== undefined) {
      formData.append('rating', data.rating.toString());
    }
    if (data.comment !== undefined) {
      formData.append('comment', data.comment);
    }

    if (files?.images) {
      files.images.forEach(image => formData.append('images', image));
    }
    if (files?.videos) {
      files.videos.forEach(video => formData.append('videos', video));
    }

    const response = await apiClient.put(`/customer/reviews/${reviewId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  /**
   * Xóa review của user
   */
  deleteReview: async (reviewId: string) => {
    const response = await apiClient.delete(`/customer/reviews/${reviewId}`);
    return response.data;
  },

  /**
   * Lấy reviews của một audiobook
   */
  getAudiobookReviews: async (audiobookId: string, filters?: ReviewFilters) => {
    const response = await apiClient.get(`/customer/reviews/audiobook/${audiobookId}`, {
      params: filters
    });
    return response.data;
  },

  /**
   * Lấy reviews của user hiện tại
   */
  getUserReviews: async () => {
    const response = await apiClient.get('/customer/reviews/my-reviews');
    return response.data;
  },

  /**
   * Like review
   */
  likeReview: async (reviewId: string) => {
    const response = await apiClient.post(`/customer/reviews/${reviewId}/like`);
    return response.data;
  },

  /**
   * Unlike review
   */
  unlikeReview: async (reviewId: string) => {
    const response = await apiClient.delete(`/customer/reviews/${reviewId}/like`);
    return response.data;
  },

  /**
   * Report review
   */
  reportReview: async (reviewId: string, reason: string, description?: string) => {
    const response = await apiClient.post(`/customer/reviews/${reviewId}/report`, {
      reason,
      description
    });
    return response.data;
  },

  /**
   * Reply to review
   */
  replyToReview: async (reviewId: string, comment: string) => {
    const response = await apiClient.post(`/customer/reviews/${reviewId}/reply`, {
      comment
    });
    return response.data;
  },

  /**
   * Update reply
   */
  updateReply: async (replyId: string, comment: string) => {
    const response = await apiClient.put(`/customer/reviews/reply/${replyId}`, {
      comment
    });
    return response.data;
  },

  /**
   * Delete reply
   */
  deleteReply: async (replyId: string) => {
    const response = await apiClient.delete(`/customer/reviews/reply/${replyId}`);
    return response.data;
  },

  /**
   * Get review replies
   */
  getReviewReplies: async (reviewId: string, page: number = 1, limit: number = 10) => {
    const response = await apiClient.get(`/customer/reviews/${reviewId}/replies`, {
      params: { page, limit }
    });
    return response.data;
  },

  // ==================== MANAGER REVIEWS ====================

  /**
   * Lấy tất cả reviews (Manager)
   */
  getAllReviews: async (filters: {
    filter?: 'all' | 'reported';
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const response = await apiClient.get('/manager/reviews/all', {
      params: filters
    });
    return response.data;
  },

  /**
   * Lấy thống kê reviews (Manager)
   */
  getReviewStats: async () => {
    const response = await apiClient.get('/manager/reviews/stats');
    return response.data;
  },

  /**
   * Lấy chi tiết báo cáo của review (Manager)
   */
  getReportDetails: async (reviewId: string) => {
    const response = await apiClient.get(`/manager/reviews/${reviewId}/reports`);
    return response.data;
  },

  /**
   * Xóa review (Manager)
   */
  deleteReviewAsManager: async (reviewId: string) => {
    const response = await apiClient.delete(`/manager/reviews/${reviewId}`);
    return response.data;
  },

  /**
   * Cleanup invalid reviews (Manager)
   */
  cleanupInvalidReviews: async () => {
    const response = await apiClient.delete('/manager/reviews/cleanup/invalid');
    return response.data;
  },

  /**
   * Bulk delete reviews (Manager)
   */
  bulkDeleteReviews: async (reviewIds: string[]) => {
    const response = await apiClient.post('/manager/reviews/bulk-delete', {
      reviewIds
    });
    return response.data;
  },

  /**
   * Update report status (Manager)
   */
  updateReportStatus: async (reportId: string, status: string, action?: string) => {
    const response = await apiClient.put(`/manager/reviews/reports/${reportId}`, {
      status,
      action
    });
    return response.data;
  },

  /**
   * Get review detail (Manager)
   */
  getReviewDetail: async (reviewId: string) => {
    const response = await apiClient.get(`/manager/reviews/${reviewId}`);
    return response.data;
  }
};