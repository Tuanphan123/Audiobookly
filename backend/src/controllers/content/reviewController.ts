import type { Response, Request } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as reviewService from '../../services/audiobook/reviewService'; // ✅ THÊM DÒNG NÀY
import mongoose from 'mongoose';
import Review from '../../models/social/Review';
import ReviewReport from '../../models/social/ReviewReport';
import ReviewLike from '../../models/social/ReviewLike';
import ReviewReply from '../../models/social/ReviewReply';
import Audiobook from '../../models/content/Audiobook';

export const createReviewController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const { audiobookId, rating, comment, orderId } = req.body;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    const audiobook = await Audiobook.findById(audiobookId);
    if (!audiobook) {
      return res.status(404).json({
        success: false,
        message: 'Audiobook not found'
      });
    }

    // Validate rating
    const ratingNum = Number(rating);
    if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    // ✅ orderId là OPTIONAL
    const review = await reviewService.createReview(
      userId,
      audiobookId,
      {
        rating: ratingNum,
        comment,
        orderId: orderId || undefined // ✅ Optional
      },
      files?.images || files?.videos
        ? {
          ...(files.images && { images: files.images }),
          ...(files.videos && { videos: files.videos })
        }
        : undefined
    );

    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: review
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const updateReviewController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const reviewId = req.params.id as string;
    const { rating, comment } = req.body;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    // Validate rating if provided
    let ratingNum = undefined;
    if (rating !== undefined) {
      ratingNum = Number(rating);
      if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
        return res.status(400).json({
          success: false,
          message: 'Rating must be between 1 and 5'
        });
      }
    }

    const review = await reviewService.updateReview(
      userId,
      reviewId,
      {
        ...(ratingNum !== undefined && { rating: ratingNum }),
        ...(comment !== undefined && { comment })
      },
      files?.images || files?.videos
        ? {
          ...(files.images && { images: files.images }),
          ...(files.videos && { videos: files.videos })
        }
        : undefined
    );

    res.status(200).json({
      success: true,
      message: 'Review updated successfully',
      data: review
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const deleteReviewController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const reviewId = req.params.id as string;

    // Find review
    const review = await Review.findById(reviewId);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Check ownership
    if (review.userId.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own reviews'
      });
    }

    const audiobookId = review.audiobookId;

    // Delete review
    await Review.findByIdAndDelete(reviewId);

    // Update rating and totalReviews
    try {
      const remainingReviews = await Review.find({ audiobookId });

      const totalReviews = remainingReviews.length;
      const avgRating = totalReviews > 0
        ? remainingReviews.reduce((sum: number, r: any) => sum + r.rating, 0) / totalReviews
        : 0;

      await Audiobook.findByIdAndUpdate(audiobookId, {
        rating: Math.round(avgRating * 10) / 10,
        totalReviews: totalReviews
      });
    } catch (updateError) {
      console.error('Error updating audiobook stats:', updateError);
    }

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error: any) {
    res.status(404).json({
      success: false,
      message: error.message
    });
  }
};

export const getAudiobookReviewsController = async (req: Request, res: Response) => {
  try {
    const audiobookId = req.params.audiobookId as string;
    const { rating, sortBy, page, limit } = req.query;

    const filters: any = {};
    if (rating) {
      const ratingNum = Number(rating);
      if (!isNaN(ratingNum) && ratingNum >= 1 && ratingNum <= 5) {
        filters.rating = ratingNum;
      }
    }

    if (sortBy && ['recent', 'helpful', 'rating_high', 'rating_low'].includes(sortBy as string)) {
      filters.sortBy = sortBy as string;
    }

    if (page) {
      const pageNum = Number(page);
      if (!isNaN(pageNum) && pageNum > 0) {
        filters.page = pageNum;
      }
    }

    if (limit) {
      const limitNum = Number(limit);
      if (!isNaN(limitNum) && limitNum > 0 && limitNum <= 100) {
        filters.limit = limitNum;
      }
    }

    const result = await reviewService.getAudiobookReviews(audiobookId, filters);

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

export const likeReviewController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const reviewId = req.params.id as string;

    const result = await reviewService.likeReview(userId, reviewId);

    res.status(200).json({
      success: true,
      message: result.message
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const unlikeReviewController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const reviewId = req.params.id as string;

    const result = await reviewService.unlikeReview(userId, reviewId);

    res.status(200).json({
      success: true,
      message: result.message
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const replyToReviewController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const reviewId = req.params.id as string;
    const { comment } = req.body;

    if (!comment) {
      return res.status(400).json({
        success: false,
        message: 'Comment is required'
      });
    }

    const reply = await reviewService.replyToReview(userId, reviewId, comment);

    res.status(201).json({
      success: true,
      message: 'Reply created successfully',
      data: reply
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const updateReplyController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const replyId = req.params.id as string;
    const { comment } = req.body;

    if (!comment) {
      return res.status(400).json({
        success: false,
        message: 'Comment is required'
      });
    }

    const reply = await reviewService.updateReply(userId, replyId, comment);

    res.status(200).json({
      success: true,
      message: 'Reply updated successfully',
      data: reply
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const deleteReplyController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const replyId = req.params.id as string;

    const result = await reviewService.deleteReply(userId, replyId);

    res.status(200).json({
      success: true,
      message: result.message
    });
  } catch (error: any) {
    res.status(404).json({
      success: false,
      message: error.message
    });
  }
};

export const getReviewRepliesController = async (req: Request, res: Response) => {
  try {
    const reviewId = req.params.id as string;
    const { page = 1, limit = 10 } = req.query;

    const pageNum = Number(page);
    const limitNum = Number(limit);

    if (isNaN(pageNum) || pageNum < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid page number'
      });
    }

    if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
      return res.status(400).json({
        success: false,
        message: 'Invalid limit (must be between 1 and 100)'
      });
    }

    const result = await reviewService.getReviewReplies(
      reviewId,
      pageNum,
      limitNum
    );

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

export const reportReviewController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const reviewId = req.params.id as string;
    const { reason, description } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'Reason is required'
      });
    }

    const validReasons = ['spam', 'inappropriate', 'offensive', 'fake', 'other'];
    if (!validReasons.includes(reason)) {
      return res.status(400).json({
        success: false,
        message: `Invalid reason. Must be one of: ${validReasons.join(', ')}`
      });
    }

    const report = await reviewService.reportReview(userId, reviewId, {
      reason,
      description
    });

    res.status(201).json({
      success: true,
      message: 'Review reported successfully',
      data: report
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const getUserReviewsController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const reviews = await reviewService.getUserReviews(userId);

    res.status(200).json({
      success: true,
      data: reviews
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
