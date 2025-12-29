import { Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import AccessRight from '../../models/content/AccessRight';

interface PopulatedAccessRight {
  _id: any;
  userId: any;
  audiobookId: {
    _id: any;
    title: string;
    author: string;
    narrator: string;
    coverImage: string;
    price: number;
    isFree: boolean;
    rating: number;
    totalReviews: number;
    duration: number;
    genre: string;
    language: string;
  };
  progress?: number;
  lastPlayed?: Date | null;
  grantedAt?: Date;
  createdAt?: Date;
}

export const getLibraryController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;

    // Lấy tất cả audiobook mà user có quyền truy cập
    const accessRights = await AccessRight.find({ userId })
      .populate({
        path: 'audiobookId',
        select: 'title author narrator coverImage price isFree rating totalReviews duration genre language'
      })
      .sort({ grantedAt: -1 })
      .lean() as unknown as PopulatedAccessRight[];

    const library = accessRights
      .filter(ar => ar.audiobookId)
      .map(ar => ({
        _id: ar._id,
        audiobookId: ar.audiobookId,
        progress: ar.progress || 0,
        lastPlayed: ar.lastPlayed || null,
        addedAt: ar.grantedAt || ar.createdAt || new Date()
      }));

    res.status(200).json({
      success: true,
      data: {
        library,
        total: library.length
      }
    });

  } catch (error: any) {
    console.error('Get library error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to load library'
    });
  }
};