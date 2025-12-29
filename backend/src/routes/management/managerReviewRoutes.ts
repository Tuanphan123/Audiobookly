import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../../middlewares/authMiddleware';
import { isManager } from '../../middlewares/roleMiddleware';
import Review from '../../models/social/Review';
import ReviewReport from '../../models/social/ReviewReport';
import ReviewLike from '../../models/social/ReviewLike';
import ReviewReply from '../../models/social/ReviewReply';
import Audiobook from '../../models/content/Audiobook';
import type { Response } from 'express';

const router = Router();

// ✅ Áp dụng middleware cho TẤT CẢ manager routes
router.use(authMiddleware);
router.use(isManager);

// ==================== GET ALL REVIEWS ====================
// GET /api/manager/reviews/all
// Lấy tất cả reviews với filter và search
router.get('/all', async (req: AuthRequest, res: Response) => {
  try {
    const { filter = 'all', search = '', page = 1, limit = 20 } = req.query;
    let query: any = {};

    // Filter reported reviews
    if (filter === 'reported') {
      const reportedReviewIds = await ReviewReport.distinct('reviewId');
      query._id = { $in: reportedReviewIds };
    }

    // Search in comment
    if (search && typeof search === 'string') {
      query.comment = { $regex: search, $options: 'i' };
    }

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;
    const total = await Review.countDocuments(query);

    // Fetch reviews with populated data
    const reviews = await Review.find(query)
      .populate('userId', 'name email avatar')
      .populate('audiobookId', 'title coverImage')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean();

    // Add report count to each review
    const reviewsWithReports = await Promise.all(
      reviews.map(async (review) => {
        const reportCount = await ReviewReport.countDocuments({ reviewId: review._id });
        return {
          ...review,
          isReported: reportCount > 0,
          reportCount,
          likes: review.likes || 0
        };
      })
    );

    res.json({
      success: true,
      data: {
        reviews: reviewsWithReports,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum)
        }
      }
    });
  } catch (error: any) {
    console.error('❌ Error fetching reviews:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy danh sách reviews',
      error: error.message
    });
  }
});

// ==================== GET REVIEW STATS ====================
// GET /api/manager/reviews/stats
// Lấy thống kê tổng quan về reviews
router.get('/stats', async (req: AuthRequest, res: Response) => {
  try {
    // Total reviews
    const total = await Review.countDocuments();

    // Reported reviews count
    const reportedReviewIds = await ReviewReport.distinct('reviewId');
    const reported = reportedReviewIds.length;

    // Rating distribution
    const ratingDist = await Review.aggregate([
      { $group: { _id: '$rating', count: { $sum: 1 } } }
    ]);

    const ratingDistribution: any = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    ratingDist.forEach(item => { 
      ratingDistribution[item._id] = item.count; 
    });

    // Average rating
    const avgResult = await Review.aggregate([
      { $group: { _id: null, avgRating: { $avg: '$rating' } } }
    ]);
    const avgRating = avgResult[0]?.avgRating || 0;

    res.json({
      success: true,
      data: {
        total,
        avgRating: Math.round(avgRating * 10) / 10,
        ratingDistribution,
        reported
      }
    });
  } catch (error: any) {
    console.error('❌ Error fetching stats:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy thống kê',
      error: error.message
    });
  }
});

// ==================== GET REPORT DETAILS ====================
// GET /api/manager/reviews/:reviewId/reports
// Lấy chi tiết các báo cáo của một review
router.get('/:reviewId/reports', async (req: AuthRequest, res: Response) => {
  try {
    const { reviewId } = req.params;

    // Validate reviewId
    if (!reviewId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Review ID không hợp lệ'
      });
    }

    // Get all reports for this review
    const reports = await ReviewReport.find({ reviewId })
      .populate('userId', 'name email avatar')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      data: { 
        reviewId, 
        reportCount: reports.length, 
        reports 
      }
    });
  } catch (error: any) {
    console.error('❌ Error fetching report details:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy chi tiết báo cáo',
      error: error.message
    });
  }
});

// ==================== DELETE REVIEW ====================
// DELETE /api/manager/reviews/:id
// Xóa một review (bao gồm cả likes, replies, reports liên quan)
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const reviewId = req.params.id;

    // Validate reviewId
    if (!reviewId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Review ID không hợp lệ'
      });
    }

    // Find review
    const review = await Review.findById(reviewId);
    
    if (!review) {
      return res.status(404).json({ 
        success: false, 
        message: 'Review không tồn tại (có thể đã bị xóa)' 
      });
    }

    const audiobookId = review.audiobookId;

    // Delete all related data
    await Promise.all([
      ReviewLike.deleteMany({ reviewId }),
      ReviewReply.deleteMany({ reviewId }),
      ReviewReport.deleteMany({ reviewId })
    ]);

    // Delete the review
    await Review.findByIdAndDelete(reviewId);

    // Update audiobook rating and totalReviews
    const remainingReviews = await Review.find({ audiobookId });
    const totalReviews = remainingReviews.length;
    const avgRating = totalReviews > 0
      ? remainingReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
      : 0;

    await Audiobook.findByIdAndUpdate(audiobookId, {
      rating: Math.round(avgRating * 10) / 10,
      totalReviews
    });

    console.log(`✅ Deleted review ${reviewId} and updated audiobook stats`);

    res.json({ 
      success: true, 
      message: 'Đã xóa review thành công',
      data: {
        deletedReviewId: reviewId,
        updatedAudiobook: {
          id: audiobookId,
          newRating: Math.round(avgRating * 10) / 10,
          newTotalReviews: totalReviews
        }
      }
    });
  } catch (error: any) {
    console.error('❌ Error deleting review:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi xóa review',
      error: error.message
    });
  }
});

// ==================== CLEANUP INVALID REVIEWS ====================
// DELETE /api/manager/reviews/cleanup/invalid
// Xóa tất cả reviews có dữ liệu không hợp lệ (user hoặc audiobook đã bị xóa)
router.delete('/cleanup/invalid', async (req: AuthRequest, res: Response) => {
  try {
    // Find reviews with missing userId or audiobookId
    const invalidReviews = await Review.find({
      $or: [
        { userId: null },
        { audiobookId: null },
        { userId: { $exists: false } },
        { audiobookId: { $exists: false } }
      ]
    });

    const invalidIds = invalidReviews.map(r => r._id);

    if (invalidIds.length === 0) {
      return res.json({
        success: true,
        message: 'Không có review nào cần dọn dẹp',
        deletedCount: 0
      });
    }

    // Delete related data
    await Promise.all([
      ReviewLike.deleteMany({ reviewId: { $in: invalidIds } }),
      ReviewReply.deleteMany({ reviewId: { $in: invalidIds } }),
      ReviewReport.deleteMany({ reviewId: { $in: invalidIds } })
    ]);

    // Delete invalid reviews
    const result = await Review.deleteMany({ _id: { $in: invalidIds } });

    console.log(`✅ Cleaned up ${result.deletedCount} invalid reviews`);

    res.json({
      success: true,
      message: `Đã xóa ${result.deletedCount} reviews không hợp lệ`,
      deletedCount: result.deletedCount
    });
  } catch (error: any) {
    console.error('❌ Error cleaning up reviews:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi dọn dẹp reviews',
      error: error.message
    });
  }
});

// ==================== BULK DELETE REVIEWS ====================
// POST /api/manager/reviews/bulk-delete
// Xóa nhiều reviews cùng lúc
router.post('/bulk-delete', async (req: AuthRequest, res: Response) => {
  try {
    const { reviewIds } = req.body;

    if (!Array.isArray(reviewIds) || reviewIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp danh sách review IDs'
      });
    }

    // Validate all IDs
    const invalidIds = reviewIds.filter(id => !id.match(/^[0-9a-fA-F]{24}$/));
    if (invalidIds.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Có ${invalidIds.length} ID không hợp lệ`
      });
    }

    // Get all reviews to update audiobooks later
    const reviews = await Review.find({ _id: { $in: reviewIds } });
    const audiobookIds = [...new Set(reviews.map(r => r.audiobookId.toString()))];

    // Delete related data
    await Promise.all([
      ReviewLike.deleteMany({ reviewId: { $in: reviewIds } }),
      ReviewReply.deleteMany({ reviewId: { $in: reviewIds } }),
      ReviewReport.deleteMany({ reviewId: { $in: reviewIds } })
    ]);

    // Delete reviews
    const result = await Review.deleteMany({ _id: { $in: reviewIds } });

    // Update audiobook ratings
    for (const audiobookId of audiobookIds) {
      const remainingReviews = await Review.find({ audiobookId });
      const totalReviews = remainingReviews.length;
      const avgRating = totalReviews > 0
        ? remainingReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
        : 0;

      await Audiobook.findByIdAndUpdate(audiobookId, {
        rating: Math.round(avgRating * 10) / 10,
        totalReviews
      });
    }

    console.log(`✅ Bulk deleted ${result.deletedCount} reviews`);

    res.json({
      success: true,
      message: `Đã xóa ${result.deletedCount} reviews thành công`,
      deletedCount: result.deletedCount,
      updatedAudiobooks: audiobookIds.length
    });
  } catch (error: any) {
    console.error('❌ Error bulk deleting reviews:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi xóa hàng loạt reviews',
      error: error.message
    });
  }
});

// ==================== UPDATE REPORT STATUS ====================
// PUT /api/manager/reviews/reports/:reportId
// Cập nhật trạng thái một báo cáo
router.put('/reports/:reportId', async (req: AuthRequest, res: Response) => {
  try {
    const { reportId } = req.params;
    const { status, action } = req.body;

    // Validate reportId
    if (!reportId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Report ID không hợp lệ'
      });
    }

    // Validate status
    const validStatuses = ['pending', 'reviewed', 'resolved', 'rejected'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status không hợp lệ. Phải là: ${validStatuses.join(', ')}`
      });
    }

    // Find and update report
    const report = await ReviewReport.findById(reportId);
    
    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Báo cáo không tồn tại'
      });
    }

    const oldStatus = report.status;
    report.status = status;
    await report.save();

    // If resolved and action is delete, delete the review
    if (status === 'resolved' && action === 'delete_review') {
      const review = await Review.findById(report.reviewId);
      if (review) {
        const audiobookId = review.audiobookId;

        // Delete review and related data
        await Promise.all([
          ReviewLike.deleteMany({ reviewId: review._id }),
          ReviewReply.deleteMany({ reviewId: review._id }),
          Review.findByIdAndDelete(review._id)
        ]);

        // Update audiobook
        const remainingReviews = await Review.find({ audiobookId });
        const totalReviews = remainingReviews.length;
        const avgRating = totalReviews > 0
          ? remainingReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
          : 0;

        await Audiobook.findByIdAndUpdate(audiobookId, {
          rating: Math.round(avgRating * 10) / 10,
          totalReviews
        });

        console.log(`✅ Resolved report ${reportId} and deleted review ${review._id}`);
      }
    }

    res.json({
      success: true,
      message: 'Đã cập nhật trạng thái báo cáo',
      data: {
        reportId,
        oldStatus,
        newStatus: status,
        action: action || 'none'
      }
    });
  } catch (error: any) {
    console.error('❌ Error updating report status:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi cập nhật trạng thái báo cáo',
      error: error.message
    });
  }
});

// ==================== GET REVIEW DETAIL ====================
// GET /api/manager/reviews/:id
// Lấy chi tiết một review
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    // Validate ID
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Review ID không hợp lệ'
      });
    }

    // Get review with populated data
    const review = await Review.findById(id)
      .populate('userId', 'name email avatar')
      .populate('audiobookId', 'title coverImage author')
      .lean();

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review không tồn tại'
      });
    }

    // Get reports for this review
    const reports = await ReviewReport.find({ reviewId: id })
      .populate('userId', 'name email')
      .lean();

    // Get replies count
    const repliesCount = await ReviewReply.countDocuments({ reviewId: id });

    res.json({
      success: true,
      data: {
        review: {
          ...review,
          reportCount: reports.length,
          repliesCount
        },
        reports
      }
    });
  } catch (error: any) {
    console.error('❌ Error fetching review detail:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy chi tiết review',
      error: error.message
    });
  }
});

export default router;