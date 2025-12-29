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

router.use(authMiddleware);
router.use(isManager);

router.get('/all', async (req: AuthRequest, res: Response) => {
  try {
    const { filter = 'all', search = '', page = 1, limit = 20 } = req.query;
    let query: any = {};

    if (filter === 'reported') {
      const reportedReviewIds = await ReviewReport.distinct('reviewId');
      query._id = { $in: reportedReviewIds };
    }

    if (search && typeof search === 'string') {
      query.comment = { $regex: search, $options: 'i' };
    }

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;
    const total = await Review.countDocuments(query);

    const reviews = await Review.find(query)
      .populate('userId', 'name email avatar')
      .populate('audiobookId', 'title coverImage')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean();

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
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy danh sách reviews',
      error: error.message
    });
  }
});

router.get('/stats', async (req: AuthRequest, res: Response) => {
  try {
    const total = await Review.countDocuments();
    const reportedReviewIds = await ReviewReport.distinct('reviewId');
    const reported = reportedReviewIds.length;

    const ratingDist = await Review.aggregate([
      { $group: { _id: '$rating', count: { $sum: 1 } } }
    ]);

    const ratingDistribution: any = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    ratingDist.forEach(item => { ratingDistribution[item._id] = item.count; });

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
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy thống kê',
      error: error.message
    });
  }
});

router.get('/:reviewId/reports', async (req: AuthRequest, res: Response) => {
  try {
    const { reviewId } = req.params;
    const reports = await ReviewReport.find({ reviewId })
      .populate('userId', 'name email avatar')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      data: { reviewId, reportCount: reports.length, reports }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy chi tiết báo cáo',
      error: error.message
    });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const reviewId = req.params.id;
    const review = await Review.findById(reviewId);
    
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    const audiobookId = review.audiobookId;

    await ReviewLike.deleteMany({ reviewId });
    await ReviewReply.deleteMany({ reviewId });
    await ReviewReport.deleteMany({ reviewId });
    await Review.findByIdAndDelete(reviewId);

    const remainingReviews = await Review.find({ audiobookId });
    const totalReviews = remainingReviews.length;
    const avgRating = totalReviews > 0
      ? remainingReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
      : 0;

    await Audiobook.findByIdAndUpdate(audiobookId, {
      rating: Math.round(avgRating * 10) / 10,
      totalReviews
    });

    res.json({ success: true, message: 'Review deleted successfully' });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Lỗi khi xóa review',
      error: error.message
    });
  }
});

router.delete('/cleanup/invalid', async (req: AuthRequest, res: Response) => {
  try {
    const invalidReviews = await Review.find({
      $or: [
        { userId: null },
        { audiobookId: null },
        { userId: { $exists: false } },
        { audiobookId: { $exists: false } }
      ]
    });

    const invalidIds = invalidReviews.map(r => r._id);

    await ReviewLike.deleteMany({ reviewId: { $in: invalidIds } });
    await ReviewReply.deleteMany({ reviewId: { $in: invalidIds } });
    await ReviewReport.deleteMany({ reviewId: { $in: invalidIds } });

    const result = await Review.deleteMany({ _id: { $in: invalidIds } });

    res.json({
      success: true,
      message: `Đã xóa ${result.deletedCount} reviews không hợp lệ`,
      deletedCount: result.deletedCount
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Lỗi khi cleanup',
      error: error.message
    });
  }
});

export default router;