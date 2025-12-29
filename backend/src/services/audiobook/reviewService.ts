import Review from '../../models/social/Review';
import ReviewLike from '../../models/social/ReviewLike';
import ReviewReply from '../../models/social/ReviewReply';
import ReviewReport from '../../models/social/ReviewReport';
import Order from '../../models/commerce/Order';
import OrderDetail from '../../models/commerce/OrderDetail';
import Audiobook from '../../models/content/Audiobook';
import AccessRight from '../../models/content/AccessRight';
import { StorageFactory } from '../../storage/StorageFactory';
import * as notificationService from '../management/notificationService';
import User from '../../models/user/User';

const storage = StorageFactory.getAdapter();

// Cập nhật rating audiobook
const updateAudiobookRating = async (audiobookId: string) => {
  const audiobook = await Audiobook.findById(audiobookId);
  if (!audiobook) return;

  const allReviews = await Review.find({ audiobookId });
  const totalReviews = allReviews.length;

  if (totalReviews > 0) {
    const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews;
    audiobook.rating = Math.round(avgRating * 10) / 10;
    audiobook.totalReviews = totalReviews;
  } else {
    audiobook.rating = 0;
    audiobook.totalReviews = 0;
  }

  await audiobook.save();
};

// Kiểm tra quyền review
export const canUserReview = async (userId: string, audiobookId: string) => {
  // Kiểm tra audiobook có tồn tại không
  const audiobook = await Audiobook.findById(audiobookId);
  if (!audiobook) {
    console.log('❌ Audiobook not found');
    return false;
  }

  // GIẢI PHÁP 1: Nếu audiobook MIỄN PHÍ → Cho phép review luôn
  if (audiobook.isFree) {
    console.log('✅ Free audiobook - can review');
    return true;
  }

  // GIẢI PHÁP 2: Kiểm tra AccessRight (user đã có quyền truy cập chưa)
  const hasAccess = await AccessRight.findOne({ userId, audiobookId });
  if (hasAccess) {
    console.log('✅ User has access right - can review');
    return true;
  }

  // GIẢI PHÁP 3: Kiểm tra Order (user đã mua chưa)
  const userOrders = await Order.find({
    userId,
    $or: [
      // Order trả phí đã thanh toán
      {
        status: { $in: ['completed', 'processing'] },
        paymentStatus: { $in: ['paid', 'completed'] }
      },
      // Order miễn phí (total = 0)
      {
        total: 0,
        status: 'completed'
      }
    ]
  });

  if (userOrders.length === 0) {
    console.log('❌ No valid orders found');
    return false;
  }

  const orderIds = userOrders.map(o => o._id);

  // Kiểm tra OrderDetail
  const hasOrderedAudiobook = await OrderDetail.findOne({
    orderId: { $in: orderIds },
    audiobookId
  });

  if (hasOrderedAudiobook) {
    console.log('✅ Found in OrderDetail');
    return true;
  }

  // Kiểm tra order items (fallback)
  const orderWithAudiobook = await Order.findOne({
    _id: { $in: orderIds },
    'items.audiobookId': audiobookId
  });

  if (orderWithAudiobook) {
    console.log('✅ Found in Order items');
    return true;
  }

  console.log('❌ User has not purchased this audiobook');
  return false;
};

// Tạo review
export const createReview = async (
  userId: string,
  audiobookId: string,
  data: {
    rating: number;
    comment: string;
    orderId?: string;
  },
  files?: {
    images?: Express.Multer.File[];
    videos?: Express.Multer.File[];
  }
) => {
  // FIX: Không populate authorId nữa - chỉ lấy audiobook đơn giản
  const audiobook = await Audiobook.findById(audiobookId);

  if (!audiobook) {
    throw new Error('Audiobook not found');
  }

  // Kiểm tra quyền review
  const canReview = await canUserReview(userId, audiobookId);
  if (!canReview) {
    throw new Error('You must purchase or have access to this audiobook before reviewing');
  }

  // Kiểm tra đã review chưa
  const existingReview = await Review.findOne({ userId, audiobookId });
  if (existingReview) {
    throw new Error('You have already reviewed this audiobook');
  }

  // Validate rating
  if (data.rating < 1 || data.rating > 5) {
    throw new Error('Rating must be between 1 and 5');
  }

  // Validate comment
  if (!data.comment || data.comment.trim().length === 0) {
    throw new Error('Comment is required');
  }

  if (data.comment.length > 2000) {
    throw new Error('Comment must not exceed 2000 characters');
  }

  // Handle images
  const images: string[] = [];
  if (files?.images) {
    if (files.images.length > 5) {
      throw new Error('Maximum 5 images allowed');
    }

    for (const image of files.images) {
      const imagePath = await storage.upload(image, `reviews/${image.filename}`);
      images.push(imagePath);
    }
  }

  // Handle videos
  const videos: string[] = [];
  if (files?.videos) {
    if (files.videos.length > 2) {
      throw new Error('Maximum 2 videos allowed');
    }

    for (const video of files.videos) {
      if (video.size > 50 * 1024 * 1024) {
        throw new Error('Video size must not exceed 50MB');
      }
      const videoPath = await storage.upload(video, `reviews/${video.filename}`);
      videos.push(videoPath);
    }
  }

  // Tạo review
  const review = await Review.create({
    userId,
    audiobookId,
    orderId: data.orderId || null,
    rating: data.rating,
    comment: data.comment.trim(),
    images,
    videos
  });

  // Cập nhật rating audiobook
  await updateAudiobookRating(audiobookId);

  // TẠO NOTIFICATION CHO AUTHOR
  try {
    const user = await User.findById(userId).select('name');
    const userName = user?.name || 'Someone';

    // FIX: Dùng uploadedBy thay vì authorId
    if (audiobook.uploadedBy) {
      // Lấy thông tin author (người upload) riêng biệt
      const author = await User.findById(audiobook.uploadedBy).select('_id name email role');

      if (author) {
        // Xác định role để gửi notification đúng
        const authorRole = author.role === 'author' ? 'author' : 'customer';

        await notificationService.createNotification({
          recipientId: author._id.toString(),
          recipientRole: authorRole,
          type: 'review',
          title: '⭐ New Review',
          message: `${userName} rated "${audiobook.title}" ${data.rating} stars`,
          link: `/audiobooks/${audiobookId}`,
          relatedId: review._id.toString(),
          relatedModel: 'Review'
        });

        console.log(`✅ Notification sent to ${authorRole}: ${author._id}`);
      } else {
        console.log('⚠️ Author user not found');
      }
    } else {
      console.log('⚠️ Audiobook has no uploadedBy field');
    }

    // TẠO NOTIFICATION CHO MANAGER (nếu rating thấp)
    if (data.rating <= 2) {
      const managers = await User.find({ role: 'manager' });

      for (const manager of managers) {
        await notificationService.createNotification({
          recipientId: manager._id.toString(),
          recipientRole: 'manager',
          type: 'review',
          title: '⚠️ Low Rating Review',
          message: `"${audiobook.title}" received ${data.rating} stars from ${userName}`,
          link: `/audiobooks/${audiobookId}`,
          relatedId: review._id.toString(),
          relatedModel: 'Review'
        });
      }
    }
  } catch (notifError) {
    // Log lỗi nhưng không throw - notification không nên làm fail tạo review
    console.error('Failed to create notification:', notifError);
  }

  // Populate và return
  const populatedReview = await Review.findById(review._id)
    .populate('userId', 'name avatar')
    .populate('audiobookId', 'title');

  return populatedReview;
};

// Cập nhật review
export const updateReview = async (
  userId: string,
  reviewId: string,
  data: {
    rating?: number;
    comment?: string;
  },
  files?: {
    images?: Express.Multer.File[];
    videos?: Express.Multer.File[];
  }
) => {
  const review = await Review.findOne({ _id: reviewId, userId });

  if (!review) {
    throw new Error('Review not found or you do not have permission to update it');
  }

  if (data.rating !== undefined) {
    if (data.rating < 1 || data.rating > 5) {
      throw new Error('Rating must be between 1 and 5');
    }
    review.rating = data.rating;
  }

  if (data.comment !== undefined) {
    if (!data.comment || data.comment.trim().length === 0) {
      throw new Error('Comment is required');
    }
    if (data.comment.length > 2000) {
      throw new Error('Comment must not exceed 2000 characters');
    }
    review.comment = data.comment.trim();
  }

  // Handle images update
  if (files?.images) {
    if (files.images.length > 5) {
      throw new Error('Maximum 5 images allowed');
    }

    // Delete old images
    for (const oldImage of review.images) {
      await storage.delete(oldImage).catch(() => { });
    }

    const images: string[] = [];
    for (const image of files.images) {
      const imagePath = await storage.upload(image, `reviews/${image.filename}`);
      images.push(imagePath);
    }
    review.images = images;
  }

  // Handle videos update
  if (files?.videos) {
    if (files.videos.length > 2) {
      throw new Error('Maximum 2 videos allowed');
    }

    // Delete old videos
    for (const oldVideo of review.videos) {
      await storage.delete(oldVideo).catch(() => { });
    }

    const videos: string[] = [];
    for (const video of files.videos) {
      if (video.size > 50 * 1024 * 1024) {
        throw new Error('Video size must not exceed 50MB');
      }
      const videoPath = await storage.upload(video, `reviews/${video.filename}`);
      videos.push(videoPath);
    }
    review.videos = videos;
  }

  review.isEdited = true;
  await review.save();

  // Cập nhật rating audiobook
  await updateAudiobookRating(review.audiobookId.toString());

  const populatedReview = await Review.findById(review._id)
    .populate('userId', 'name avatar')
    .populate('audiobookId', 'title');

  return populatedReview;
};

// Xóa review
export const deleteReview = async (userId: string, reviewId: string) => {
  const review = await Review.findOne({ _id: reviewId, userId });

  if (!review) {
    throw new Error('Review not found or you do not have permission to delete it');
  }

  const audiobookId = review.audiobookId.toString();

  // Delete media files
  for (const image of review.images) {
    await storage.delete(image).catch(() => { });
  }

  for (const video of review.videos) {
    await storage.delete(video).catch(() => { });
  }

  // Delete related data
  await Promise.all([
    ReviewLike.deleteMany({ reviewId }),
    ReviewReply.deleteMany({ reviewId }),
    ReviewReport.deleteMany({ reviewId }),
    Review.findByIdAndDelete(reviewId)
  ]);

  // Cập nhật rating audiobook
  await updateAudiobookRating(audiobookId);

  return { message: 'Review deleted successfully' };
};

// Lấy reviews của audiobook
export const getAudiobookReviews = async (
  audiobookId: string,
  filters?: {
    rating?: number;
    sortBy?: 'recent' | 'helpful' | 'rating_high' | 'rating_low';
    page?: number;
    limit?: number;
  }
) => {
  const query: any = { audiobookId };

  if (filters?.rating) {
    query.rating = filters.rating;
  }

  const page = filters?.page || 1;
  const limit = filters?.limit || 20;
  const skip = (page - 1) * limit;

  let sort: any = { createdAt: -1 };
  if (filters?.sortBy === 'helpful') {
    sort = { likes: -1, createdAt: -1 };
  } else if (filters?.sortBy === 'rating_high') {
    sort = { rating: -1, createdAt: -1 };
  } else if (filters?.sortBy === 'rating_low') {
    sort = { rating: 1, createdAt: -1 };
  }

  const reviews = await Review.find(query)
    .populate('userId', 'name avatar')
    .sort(sort)
    .limit(limit)
    .skip(skip)
    .lean();

  const reviewsWithReplies = await Promise.all(
    reviews.map(async (review) => {
      const replies = await ReviewReply.find({ reviewId: review._id })
        .populate('userId', 'name avatar')
        .sort({ createdAt: 1 })
        .limit(3);

      const replyCount = await ReviewReply.countDocuments({ reviewId: review._id });

      return {
        ...review,
        replies,
        replyCount
      };
    })
  );

  const total = await Review.countDocuments(query);

  const ratingStats = await Review.aggregate([
    { $match: { audiobookId: query.audiobookId } },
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

  ratingStats.forEach(stat => {
    ratingDistribution[stat._id as keyof typeof ratingDistribution] = stat.count;
  });

  return {
    reviews: reviewsWithReplies,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    },
    ratingDistribution
  };
};

// Like review
export const likeReview = async (userId: string, reviewId: string) => {
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new Error('Review not found');
  }

  const existingLike = await ReviewLike.findOne({ userId, reviewId });
  if (existingLike) {
    throw new Error('You have already liked this review');
  }

  await ReviewLike.create({ userId, reviewId });

  review.likes += 1;
  await review.save();

  return { message: 'Review liked successfully' };
};

// Unlike review
export const unlikeReview = async (userId: string, reviewId: string) => {
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new Error('Review not found');
  }

  const like = await ReviewLike.findOneAndDelete({ userId, reviewId });
  if (!like) {
    throw new Error('You have not liked this review');
  }

  review.likes = Math.max(0, review.likes - 1);
  await review.save();

  return { message: 'Review unliked successfully' };
};

// Reply to review
export const replyToReview = async (
  userId: string,
  reviewId: string,
  comment: string
) => {
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new Error('Review not found');
  }

  if (!comment || comment.trim().length === 0) {
    throw new Error('Comment is required');
  }

  if (comment.length > 1000) {
    throw new Error('Comment must not exceed 1000 characters');
  }

  const reply = await ReviewReply.create({
    userId,
    reviewId,
    comment: comment.trim()
  });

  const populatedReply = await ReviewReply.findById(reply._id)
    .populate('userId', 'name avatar');

  return populatedReply;
};

// Update reply
export const updateReply = async (
  userId: string,
  replyId: string,
  comment: string
) => {
  const reply = await ReviewReply.findOne({ _id: replyId, userId });

  if (!reply) {
    throw new Error('Reply not found or you do not have permission to update it');
  }

  if (!comment || comment.trim().length === 0) {
    throw new Error('Comment is required');
  }

  if (comment.length > 1000) {
    throw new Error('Comment must not exceed 1000 characters');
  }

  reply.comment = comment.trim();
  reply.isEdited = true;
  await reply.save();

  const populatedReply = await ReviewReply.findById(reply._id)
    .populate('userId', 'name avatar');

  return populatedReply;
};

// Delete reply
export const deleteReply = async (userId: string, replyId: string) => {
  const reply = await ReviewReply.findOne({ _id: replyId, userId });

  if (!reply) {
    throw new Error('Reply not found or you do not have permission to delete it');
  }

  await ReviewReply.findByIdAndDelete(replyId);

  return { message: 'Reply deleted successfully' };
};

// Get review replies
export const getReviewReplies = async (
  reviewId: string,
  page: number = 1,
  limit: number = 10
) => {
  const skip = (page - 1) * limit;

  const replies = await ReviewReply.find({ reviewId })
    .populate('userId', 'name avatar')
    .sort({ createdAt: 1 })
    .limit(limit)
    .skip(skip);

  const total = await ReviewReply.countDocuments({ reviewId });

  return {
    replies,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    }
  };
};

// Report review
export const reportReview = async (
  userId: string,
  reviewId: string,
  data: {
    reason: string;
    description?: string;
  }
) => {
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new Error('Review not found');
  }

  if (review.userId.toString() === userId) {
    throw new Error('You cannot report your own review');
  }

  const existingReport = await ReviewReport.findOne({ userId, reviewId });
  if (existingReport) {
    throw new Error('You have already reported this review');
  }

  const validReasons = ['spam', 'inappropriate', 'offensive', 'fake', 'other'];
  if (!validReasons.includes(data.reason)) {
    throw new Error('Invalid report reason');
  }

  const report = await ReviewReport.create({
    userId,
    reviewId,
    reason: data.reason,
    description: data.description?.trim(),
    status: 'pending'
  });

  review.reportCount += 1;
  review.isReported = true;
  await review.save();

  return report;
};

// Get user reviews
export const getUserReviews = async (userId: string) => {
  const reviews = await Review.find({ userId })
    .populate('audiobookId', 'title coverImage')
    .sort({ createdAt: -1 });

  return reviews;
};