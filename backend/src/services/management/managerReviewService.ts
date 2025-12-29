import ReviewReport from '../../models/social/ReviewReport';
import Review from '../../models/social/Review';
import ReviewLike from '../../models/social/ReviewLike';
import ReviewReply from '../../models/social/ReviewReply';
import Audiobook from '../../models/content/Audiobook';
import AdminActivityLog from '../../models/analytics/AdminActivityLog';
import { StorageFactory } from '../../storage/StorageFactory';

const storage = StorageFactory.getAdapter();

interface ReportFilters {
  status?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export const getAllReports = async (filters: ReportFilters) => {
  const query: any = {};

  if (filters.status) {
    query.status = filters.status;
  }

  const page = filters.page || 1;
  const limit = filters.limit || 20;
  const skip = (page - 1) * limit;

  const sortBy = filters.sortBy || 'createdAt';
  const sortOrder = filters.sortOrder === 'asc' ? 1 : -1;
  const sort: any = { [sortBy]: sortOrder };

  const reports = await ReviewReport.find(query)
    .populate('userId', 'name email')
    .populate({
      path: 'reviewId',
      populate: [
        { path: 'userId', select: 'name email' },
        { path: 'audiobookId', select: 'title' }
      ]
    })
    .sort(sort)
    .limit(limit)
    .skip(skip);

  const total = await ReviewReport.countDocuments(query);

  return {
    reports,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    }
  };
};

export const getReportDetail = async (reportId: string) => {
  const report = await ReviewReport.findById(reportId)
    .populate('userId', 'name email avatar')
    .populate({
      path: 'reviewId',
      populate: [
        { path: 'userId', select: 'name email avatar' },
        { path: 'audiobookId', select: 'title author coverImage' }
      ]
    });

  if (!report) {
    throw new Error('Report not found');
  }

  // Get other reports for the same review
  const relatedReports = await ReviewReport.find({
    reviewId: report.reviewId,
    _id: { $ne: reportId }
  })
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
    .limit(10);

  return {
    report,
    relatedReports,
    relatedReportsCount: await ReviewReport.countDocuments({
      reviewId: report.reviewId,
      _id: { $ne: reportId }
    })
  };
};

export const updateReportStatus = async (
  managerId: string,
  reportId: string,
  status: 'reviewed' | 'resolved' | 'rejected',
  action?: 'delete_review' | 'warn_user' | 'no_action'
) => {
  const report = await ReviewReport.findById(reportId);

  if (!report) {
    throw new Error('Report not found');
  }

  const originalStatus = report.status;
  report.status = status;
  await report.save();

  // If resolved and action is delete_review, delete the review
  if (status === 'resolved' && action === 'delete_review') {
    const review = await Review.findById(report.reviewId);
    if (review) {
      // Delete media files
      for (const image of review.images) {
        await storage.delete(image).catch(() => {});
      }
      for (const video of review.videos) {
        await storage.delete(video).catch(() => {});
      }

      // Delete related data
      await ReviewLike.deleteMany({ reviewId: review._id });
      await ReviewReply.deleteMany({ reviewId: review._id });
      await Review.findByIdAndDelete(review._id);

      // Update audiobook rating
      const audiobook = await Audiobook.findById(review.audiobookId);
      if (audiobook) {
        const totalReviews = await Review.countDocuments({ 
          audiobookId: review.audiobookId 
        });

        if (totalReviews > 0) {
          const allReviews = await Review.find({ 
            audiobookId: review.audiobookId 
          });
          const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews;
          audiobook.rating = Math.round(avgRating * 10) / 10;
          audiobook.totalReviews = totalReviews;
        } else {
          audiobook.rating = 0;
          audiobook.totalReviews = 0;
        }

        await audiobook.save();
      }
    }
  }

  // Log activity
  await AdminActivityLog.create({
    adminId: managerId,
    action: 'UPDATE',
    targetType: 'REVIEW',
    targetId: report.reviewId,
    details: {
      before: { status: originalStatus },
      after: { status },
      metadata: {
        reportId,
        action: action || 'no_action'
      }
    }
  });

  return report;
};

export const deleteReviewByManager = async (
  managerId: string,
  reviewId: string,
  reason: string
) => {
  const review = await Review.findById(reviewId);

  if (!review) {
    throw new Error('Review not found');
  }

  const reviewData = review.toObject();

  // Delete media files
  for (const image of review.images) {
    await storage.delete(image).catch(() => {});
  }
  for (const video of review.videos) {
    await storage.delete(video).catch(() => {});
  }

  // Delete related data
  await ReviewLike.deleteMany({ reviewId });
  await ReviewReply.deleteMany({ reviewId });
  await ReviewReport.deleteMany({ reviewId });
  await Review.findByIdAndDelete(reviewId);

  // Update audiobook rating
  const audiobook = await Audiobook.findById(review.audiobookId);
  if (audiobook) {
    const totalReviews = await Review.countDocuments({ 
      audiobookId: review.audiobookId 
    });

    if (totalReviews > 0) {
      const allReviews = await Review.find({ 
        audiobookId: review.audiobookId 
      });
      const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews;
      audiobook.rating = Math.round(avgRating * 10) / 10;
      audiobook.totalReviews = totalReviews;
    } else {
      audiobook.rating = 0;
      audiobook.totalReviews = 0;
    }

    await audiobook.save();
  }

  // Log activity
  await AdminActivityLog.create({
    adminId: managerId,
    action: 'DELETE',
    targetType: 'REVIEW',
    targetId: review._id,
    details: {
      before: reviewData,
      metadata: {
        reason,
        deletedAt: new Date()
      }
    }
  });
};

export const getReviewStats = async (filters?: {
  startDate?: Date;
  endDate?: Date;
}) => {
  const query: any = {};

  if (filters?.startDate || filters?.endDate) {
    query.createdAt = {};
    if (filters.startDate) query.createdAt.$gte = filters.startDate;
    if (filters.endDate) query.createdAt.$lte = filters.endDate;
  }

  const totalReviews = await Review.countDocuments(query);
  const totalReports = await ReviewReport.countDocuments(query);
  
  const reportsByStatus = await ReviewReport.aggregate([
    { $match: query },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  const reportsByReason = await ReviewReport.aggregate([
    { $match: query },
    {
      $group: {
        _id: '$reason',
        count: { $sum: 1 }
      }
    },
    { $sort: { count: -1 } }
  ]);

  const ratingDistribution = await Review.aggregate([
    { $match: query },
    {
      $group: {
        _id: '$rating',
        count: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  const reviewsWithMedia = await Review.countDocuments({
    ...query,
    $or: [
      { images: { $exists: true, $ne: [] } },
      { videos: { $exists: true, $ne: [] } }
    ]
  });

  const avgRating = await Review.aggregate([
    { $match: query },
    {
      $group: {
        _id: null,
        avgRating: { $avg: '$rating' }
      }
    }
  ]);

  const topReviewers = await Review.aggregate([
    { $match: query },
    {
      $group: {
        _id: '$userId',
        reviewCount: { $sum: 1 },
        avgRating: { $avg: '$rating' }
      }
    },
    { $sort: { reviewCount: -1 } },
    { $limit: 10 },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user'
      }
    },
    { $unwind: '$user' },
    {
      $project: {
        userId: '$_id',
        name: '$user.name',
        email: '$user.email',
        reviewCount: 1,
        avgRating: { $round: ['$avgRating', 1] }
      }
    }
  ]);

  const mostReportedReviews = await ReviewReport.aggregate([
    { $match: query },
    {
      $group: {
        _id: '$reviewId',
        reportCount: { $sum: 1 }
      }
    },
    { $sort: { reportCount: -1 } },
    { $limit: 10 },
    {
      $lookup: {
        from: 'reviews',
        localField: '_id',
        foreignField: '_id',
        as: 'review'
      }
    },
    { $unwind: '$review' },
    {
      $lookup: {
        from: 'audiobooks',
        localField: 'review.audiobookId',
        foreignField: '_id',
        as: 'audiobook'
      }
    },
    { $unwind: '$audiobook' },
    {
      $project: {
        reviewId: '$_id',
        reportCount: 1,
        rating: '$review.rating',
        comment: '$review.comment',
        audiobookTitle: '$audiobook.title',
        isReported: '$review.isReported'
      }
    }
  ]);

  return {
    total: {
      reviews: totalReviews,
      reports: totalReports,
      reviewsWithMedia,
      avgRating: avgRating[0]?.avgRating ? Math.round(avgRating[0].avgRating * 10) / 10 : 0
    },
    reportsByStatus: reportsByStatus.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {} as any),
    reportsByReason,
    ratingDistribution: ratingDistribution.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {} as any),
    topReviewers,
    mostReportedReviews
  };
};