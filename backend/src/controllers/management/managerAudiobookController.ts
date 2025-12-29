// src/controllers/management/managerAudiobookController.ts
import { Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import Audiobook from '../../models/content/Audiobook';
import AdminActivityLog from '../../models/analytics/AdminActivityLog';

/**
 * Duyệt audiobook
 * PATCH /api/manager/audiobooks/:id/approve
 */
export const approveAudiobookController = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const managerId = req.userId as string;
    const { note } = req.body;

    console.log('✅ Duyệt audiobook:', { id, managerId, note });

    const audiobook = await Audiobook.findById(id);
    if (!audiobook) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy audiobook'
      });
    }

    if (audiobook.status === 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Audiobook đã được duyệt rồi'
      });
    }

    const originalStatus = audiobook.status;

    audiobook.status = 'approved';
    audiobook.approvedAt = new Date();
    audiobook.approvedBy = managerId as any;
    if (note) audiobook.reviewNote = note;

    await audiobook.save();

    // ✅ Log activity - SỬA LẠI ACTION
    try {
      await AdminActivityLog.create({
        adminId: managerId,
        action: 'approve_audiobook', // ✅ ĐỔI THÀNH lowercase hoặc theo enum của bạn
        targetType: 'audiobook',     // ✅ ĐỔI THÀNH lowercase
        targetId: audiobook._id,
        details: {
          before: { status: originalStatus },
          after: { status: 'approved' },
          metadata: { note: note || null, approvedAt: new Date() }
        },
        ipAddress: req.ip,
        userAgent: req.get('user-agent')
      });
    } catch (logError) {
      // Không throw error nếu log fail - chỉ console warn
      console.warn('⚠️ Failed to create activity log:', logError);
    }

    console.log('✅ Duyệt thành công:', id);

    res.status(200).json({
      success: true,
      message: 'Audiobook đã được duyệt',
      data: { audiobook }
    });

  } catch (error: any) {
    console.error('❌ Lỗi duyệt audiobook:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Không thể duyệt audiobook'
    });
  }
};


export const rejectAudiobookController = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const managerId = req.userId as string;
    const { reason } = req.body;

    console.log('❌ Từ chối audiobook:', { id, managerId, reason });

    if (!reason || typeof reason !== 'string' || reason.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập lý do từ chối'
      });
    }

    const audiobook = await Audiobook.findById(id);
    if (!audiobook) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy audiobook'
      });
    }

    if (audiobook.status === 'rejected') {
      return res.status(400).json({
        success: false,
        message: 'Audiobook đã bị từ chối rồi'
      });
    }

    const originalStatus = audiobook.status;

    audiobook.status = 'rejected';
    audiobook.rejectedAt = new Date();
    audiobook.rejectedBy = managerId as any;
    audiobook.rejectionReason = reason;

    await audiobook.save();

    // ✅ Log activity - SỬA LẠI ACTION
    try {
      await AdminActivityLog.create({
        adminId: managerId,
        action: 'reject_audiobook', // ✅ ĐỔI THÀNH lowercase hoặc theo enum của bạn
        targetType: 'audiobook',    // ✅ ĐỔI THÀNH lowercase
        targetId: audiobook._id,
        details: {
          before: { status: originalStatus },
          after: { status: 'rejected' },
          metadata: { reason, rejectedAt: new Date() }
        },
        ipAddress: req.ip,
        userAgent: req.get('user-agent')
      });
    } catch (logError) {
      console.warn('⚠️ Failed to create activity log:', logError);
    }

    console.log('❌ Từ chối thành công:', id);

    res.status(200).json({
      success: true,
      message: 'Audiobook đã bị từ chối',
      data: { audiobook }
    });

  } catch (error: any) {
    console.error('❌ Lỗi từ chối audiobook:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Không thể từ chối audiobook'
    });
  }
};



export const getPendingAudiobooksController = async (req: AuthRequest, res: Response) => {
  try {
    const { page = 1, limit = 20, search } = req.query;

    const query: any = { status: 'pending' };

    if (search && typeof search === 'string') {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { author: { $regex: search, $options: 'i' } }
      ];
    }

    const pageNum = typeof page === 'string' ? parseInt(page) : Number(page);
    const limitNum = typeof limit === 'string' ? parseInt(limit) : Number(limit);

    const audiobooks = await Audiobook.find(query)
      .populate('uploadedBy', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(limitNum)
      .skip((pageNum - 1) * limitNum);

    const total = await Audiobook.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        audiobooks,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum)
        }
      }
    });

  } catch (error: any) {
    console.error('❌ Lỗi lấy danh sách pending:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Không thể lấy danh sách'
    });
  }
};

export const getAllAudiobooksForManagerController = async (req: AuthRequest, res: Response) => {
  try {
    const {
      status,
      genre,
      isFree,
      sortBy = 'createdAt',
      search,
      page = 1,
      limit = 20
    } = req.query;

    const query: any = {};

    // Filter by status
    if (status && ['pending', 'approved', 'rejected'].includes(status as string)) {
      query.status = status;
    }

    // Filter by genre
    if (genre) query.genre = genre;

    // Filter by isFree
    if (isFree === 'true') query.isFree = true;
    if (isFree === 'false') query.isFree = false;

    // Search
    if (search && typeof search === 'string') {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { author: { $regex: search, $options: 'i' } }
      ];
    }

    const pageNum = typeof page === 'string' ? parseInt(page) : Number(page);
    const limitNum = typeof limit === 'string' ? parseInt(limit) : Number(limit);

    // Sorting
    let sort: any = { createdAt: -1 };
    if (sortBy === 'title') sort = { title: 1 };
    if (sortBy === 'price_asc') sort = { price: 1 };
    if (sortBy === 'price_desc') sort = { price: -1 };
    if (sortBy === 'rating') sort = { rating: -1 };

    const audiobooks = await Audiobook.find(query)
      .populate('uploadedBy', 'fullName email')
      .sort(sort)
      .limit(limitNum)
      .skip((pageNum - 1) * limitNum);

    const total = await Audiobook.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        audiobooks,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum)
        }
      }
    });

  } catch (error: any) {
    console.error('❌ Lỗi lấy danh sách audiobooks:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Không thể lấy danh sách'
    });
  }
};


export const getAudiobookStatsController = async (req: AuthRequest, res: Response) => {
  try {
    const total = await Audiobook.countDocuments();
    const pending = await Audiobook.countDocuments({ status: 'pending' });
    const approved = await Audiobook.countDocuments({ status: 'approved' });
    const rejected = await Audiobook.countDocuments({ status: 'rejected' });
    const free = await Audiobook.countDocuments({ isFree: true });
    const paid = await Audiobook.countDocuments({ isFree: false });

    const avgPriceResult = await Audiobook.aggregate([
      { $match: { isFree: false } },
      { $group: { _id: null, avgPrice: { $avg: '$price' } } }
    ]);

    const avgPrice = avgPriceResult[0]?.avgPrice || 0;

    res.status(200).json({
      success: true,
      data: {
        total,
        pending,
        approved,
        rejected,
        free,
        paid,
        avgPrice
      }
    });

  } catch (error: any) {
    console.error('❌ Lỗi lấy thống kê:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Không thể lấy thống kê'
    });
  }
};