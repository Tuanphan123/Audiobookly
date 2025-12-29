import type { Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as managerReviewService from '../../services/management/managerReviewService';
import Review from '../../models/social/Review';
import mongoose from 'mongoose';

export const getAllReportsController = async (req: AuthRequest, res: Response) => {
  try {
    const { status, page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    const filters: any = {
      page: typeof page === 'string' ? parseInt(page) : Number(page),
      limit: typeof limit === 'string' ? parseInt(limit) : Number(limit),
      sortBy: sortBy as string,
      sortOrder: sortOrder as 'asc' | 'desc'
    };

    if (status && ['pending', 'reviewed', 'resolved', 'rejected'].includes(status as string)) {
      filters.status = status as string;
    }

    const result = await managerReviewService.getAllReports(filters);

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const getReportDetailController = async (req: AuthRequest, res: Response) => {
  try {
    const reportId = req.params.id as string;
    const report = await managerReviewService.getReportDetail(reportId);

    res.status(200).json({
      success: true,
      data: report
    });
  } catch (error: any) {
    res.status(404).json({
      success: false,
      message: error.message
    });
  }
};

export const updateReportStatusController = async (req: AuthRequest, res: Response) => {
  try {
    const managerId = req.userId as string;
    const reportId = req.params.id as string;
    const { status, action } = req.body;

    if (!status || !['reviewed', 'resolved', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be: reviewed, resolved, or rejected'
      });
    }

    const result = await managerReviewService.updateReportStatus(
      managerId,
      reportId,
      status,
      action
    );

    res.status(200).json({
      success: true,
      message: 'Report status updated',
      data: result
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const deleteReviewByManagerController = async (req: AuthRequest, res: Response) => {
  try {
    const managerId = req.userId as string;
    const reviewId = req.params.id as string;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'Reason is required'
      });
    }

    await managerReviewService.deleteReviewByManager(managerId, reviewId, reason);

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const getReviewStatsController = async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate } = req.query;

    const filters: any = {};

    if (startDate && typeof startDate === 'string') {
      filters.startDate = new Date(startDate);
    }

    if (endDate && typeof endDate === 'string') {
      filters.endDate = new Date(endDate);
    }

    const stats = await managerReviewService.getReviewStats(filters);

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const getAllReviewsController = async (req: AuthRequest, res: Response) => {
  try {
    const { page = 1, limit = 20, search, filter } = req.query;

    const query: any = {};

    // Filter reported reviews
    if (filter === 'reported') {
      query.isReported = true;
    }

    // Search in comment
    if (search && typeof search === 'string') {
      query.$or = [
        { comment: { $regex: search, $options: 'i' } }
      ];
    }

    const pageNum = typeof page === 'string' ? parseInt(page) : Number(page);
    const limitNum = typeof limit === 'string' ? parseInt(limit) : Number(limit);

    const reviews = await Review.find(query)
      .populate('userId', 'name email avatar')
      .populate('audiobookId', 'title coverImage')
      .sort({ createdAt: -1 })
      .limit(limitNum)
      .skip((pageNum - 1) * limitNum);

    const total = await Review.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        reviews,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum)
        }
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getReviewStatsForManagerController = async (req: AuthRequest, res: Response) => {
  try {
    const totalReviews = await Review.countDocuments();
    const reportedReviews = await Review.countDocuments({ isReported: true });

    // Average rating
    const avgRatingResult = await Review.aggregate([
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' }
        }
      }
    ]);

    const avgRating = avgRatingResult[0]?.avgRating || 0;

    // Rating distribution
    const ratingDist = await Review.aggregate([
      {
        $group: {
          _id: '$rating',
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: -1 } }
    ]);

    const ratingDistribution = {
      5: 0,
      4: 0,
      3: 0,
      2: 0,
      1: 0
    };

    ratingDist.forEach(item => {
      ratingDistribution[item._id as keyof typeof ratingDistribution] = item.count;
    });

    res.status(200).json({
      success: true,
      data: {
        total: totalReviews,
        avgRating: Math.round(avgRating * 10) / 10,
        ratingDistribution,
        reported: reportedReviews
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteReviewDirectController = async (req: AuthRequest, res: Response) => {
  try {
    const reviewId = req.params.reviewId as string;

    // Kiểm tra reviewId hợp lệ
    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: 'Review ID không hợp lệ'
      });
    }

    // ✅ Lấy review trước khi xóa để biết audiobookId
    const review = await Review.findById(reviewId);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy review này (có thể đã bị xóa)'
      });
    }

    const audiobookId = review.audiobookId;

    // ✅ XÓA review
    await Review.findByIdAndDelete(reviewId);

    // ✅ CẬP NHẬT lại rating và totalReviews của audiobook
    try {
      const Audiobook = mongoose.model('Audiobook');

      // Tính lại rating từ các reviews còn lại
      const remainingReviews = await Review.find({ audiobookId });

      const totalReviews = remainingReviews.length;
      const avgRating = totalReviews > 0
        ? remainingReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
        : 0;

      // Cập nhật audiobook
      await Audiobook.findByIdAndUpdate(audiobookId, {
        rating: Math.round(avgRating * 10) / 10,
        totalReviews: totalReviews
      });

      console.log('✅ Updated audiobook stats:', {
        audiobookId,
        newRating: Math.round(avgRating * 10) / 10,
        totalReviews
      });
    } catch (updateError) {
      console.error('⚠️ Error updating audiobook stats:', updateError);
      // Không throw error vì review đã xóa thành công
    }

    res.status(200).json({
      success: true,
      message: 'Đã xóa review thành công',
      data: { deletedId: reviewId }
    });

  } catch (error: any) {
    console.error('❌ Delete review error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi xóa review',
      error: error.message
    });
  }
};

// ✅ THÊM MỚI: Dọn dẹp reviews không hợp lệ
export const cleanupInvalidReviewsController = async (req: AuthRequest, res: Response) => {
  try {
    const Audiobook = mongoose.model('Audiobook');
    const User = mongoose.model('User');

    // Tìm tất cả reviews
    const allReviews = await Review.find();
    const invalidIds = [];

    for (const review of allReviews) {
      // Kiểm tra xem audiobook và user có tồn tại không
      const [audiobookExists, userExists] = await Promise.all([
        Audiobook.findById(review.audiobookId),
        User.findById(review.userId)
      ]);

      if (!audiobookExists || !userExists) {
        invalidIds.push(review._id);
      }
    }

    // Xóa tất cả reviews không hợp lệ
    let deletedCount = 0;
    if (invalidIds.length > 0) {
      const result = await Review.deleteMany({ _id: { $in: invalidIds } });
      deletedCount = result.deletedCount || 0;
    }

    res.status(200).json({
      success: true,
      message: `Đã xóa ${deletedCount} reviews không hợp lệ`,
      data: { deletedCount }
    });

  } catch (error: any) {
    console.error('Cleanup error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi dọn dẹp reviews'
    });
  }
};