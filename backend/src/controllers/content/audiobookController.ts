import type { Request, Response } from 'express';
import * as audiobookService from '../../services/audiobook/audiobookService';
import { AuthRequest } from '../../middlewares/authMiddleware';
import Audiobook from '../../models/content/Audiobook';
import AccessRight from '../../models/content/AccessRight';
import { StorageFactory } from '../../storage/StorageFactory';
import { AudiobookFilters } from '../../services/audiobook/audiobookService';
import UserActivity from '../../models/analytics/UserActivity';
import * as statsService from '../../services/management/statsService';
import ConversionFunnel from '../../models/analytics/ConversionFunnel';
import User from '../../models/user/User';

export const getAllAudiobooksController = async (req: Request, res: Response) => {
  try {
    const {
      genre,
      isFree,
      sortBy,
      search,
      minPrice,
      maxPrice,
      language,
      page = 1,
      limit = 20
    } = req.query;

    const filters: AudiobookFilters = {
      page: Number(page),
      limit: Number(limit)
    };

    // ✅ Kiểm tra userId và role
    const authReq = req as AuthRequest;
    if (authReq.userId) {
      const user = await User.findById(authReq.userId);
      
      // ✅ Nếu là AUTHOR -> Filter theo uploadedBy (xem sách của mình)
      if (user?.role === 'author') {
        filters.uploadedBy = authReq.userId;
        console.log('👤 Author viewing their own books:', authReq.userId);
      }
      // ✅ Nếu là USER/CUSTOMER -> Không set uploadedBy, chỉ thấy sách approved
      else {
        console.log('👥 Customer viewing approved books only');
      }
    } else {
      // ✅ Guest user (không login) -> Chỉ thấy sách approved
      console.log('🌐 Guest viewing approved books only');
    }

    if (genre) filters.genre = genre as string;
    if (isFree === 'true') filters.isFree = true;
    if (isFree === 'false') filters.isFree = false;
    if (sortBy) filters.sortBy = sortBy as string;
    if (search) filters.search = search as string;
    if (minPrice) filters.minPrice = Number(minPrice);
    if (maxPrice) filters.maxPrice = Number(maxPrice);
    if (language) filters.language = language as string;

    const result = await audiobookService.getAllAudiobooks(filters);

    res.status(200).json({ success: true, data: result });
  } catch (error: any) {
    console.error('❌ Get audiobooks error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
// Xem chi tiết audiobook
export const getAudiobookByIdController = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const audiobook = await audiobookService.getAudiobookById(id);

    // Lấy đề xuất audiobooks tương tự
    const similarAudiobooks = await audiobookService.getSimilarAudiobooks(id, 6);

    const sessionId = req.cookies?.sessionId;
    if (sessionId) {
      await ConversionFunnel.create({
        sessionId,
        audiobookId: id,
        step: 'view'
      }).catch(err => console.error('Conversion tracking error:', err));
    }

    res.status(200).json({
      success: true,
      data: {
        audiobook,
        similar: similarAudiobooks
      }
    });
  } catch (error: any) {
    res.status(404).json({ success: false, message: error.message });
  }
};

export const streamAudioController = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.userId as string;
    const range = req.headers.range;

    const audiobook = await Audiobook.findById(id);
    if (!audiobook) return res.status(404).json({ success: false, message: 'Not found' });

    const isAuthor = audiobook.uploadedBy?.toString() === userId;

    const hasAccess = await AccessRight.findOne({ userId, audiobookId: id });

 
    const canAccessFullAudio = isAuthor || !!hasAccess || audiobook.isFree;

    const audioPath = canAccessFullAudio ? audiobook.fullAudioUrl : audiobook.demoAudioUrl;

    if (!audioPath) return res.status(403).json({ success: false, message: 'No access' });

    // Track demo play nếu không có full access
    if (!canAccessFullAudio) {
      await statsService.trackDemoPlay(userId, id);
    }

    const storage = StorageFactory.getAdapter();

    let rangeOptions: { start: number; end?: number } | undefined;
    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0] || '0', 10);
      const end = parts[1] ? parseInt(parts[1], 10) : undefined;
      rangeOptions = end !== undefined ? { start, end } : { start };
    }

    const { stream, contentLength, contentRange, etag } = await storage.getStream(audioPath, rangeOptions);

    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('ETag', etag);

    if (contentRange) {
      res.status(206);
      res.setHeader('Content-Range', contentRange);
      res.setHeader('Content-Length', contentLength);
    } else {
      res.setHeader('Content-Length', contentLength);
    }

    stream.pipe(res);
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getStreamUrlController = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.userId as string;

    const url = await audiobookService.getAudiobookStreamUrl(id, userId);
    res.json({ success: true, data: { url } });
  } catch (error: any) {
    res.status(403).json({ success: false, message: error.message });
  }
};

// Tăng lượt nghe
export const incrementListenController = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    await audiobookService.incrementListen(id);
    res.status(200).json({ success: true, message: 'Listen count incremented' });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Lấy danh sách thể loại
export const getGenresController = async (req: Request, res: Response) => {
  try {
    const genres = await audiobookService.getGenres();
    res.status(200).json({ success: true, data: genres });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Log demo play
export const logPlayDemoController = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.userId as string;
    const { currentTime, duration } = req.body;

    await UserActivity.create({
      userId,
      activityType: 'play_demo',
      audiobookId: id,
      metadata: {
        currentTime: currentTime || 0,
        duration: duration || 0,
        timestamp: new Date()
      }
    });

    res.status(200).json({ success: true, message: 'Demo play logged' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Stream demo audio
export const streamDemoAudioController = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const range = req.headers.range;

    const audiobook = await Audiobook.findById(id);
    if (!audiobook) {
      return res.status(404).json({ success: false, message: 'Audiobook not found' });
    }

    let audioPath = audiobook.demoAudioUrl;

    if (!audioPath && audiobook.chapters && audiobook.chapters.length > 0) {
      audioPath = audiobook.chapters[0].audioUrl;
    }

    if (!audioPath) {
      return res.status(404).json({ success: false, message: 'Audio not available' });
    }

    const storage = StorageFactory.getAdapter();

    // FIX: Normalize path - xóa cả /uploads/ prefix
    const cleanPath = audioPath.replace(/^\/+/, '').replace(/^uploads\//, '');

    console.log('🎵 Streaming demo audio:', {
      originalPath: audioPath,
      cleanPath: cleanPath
    });

    const fileExists = await storage.exists(cleanPath);
    if (!fileExists) {
      // Thử với path gốc nếu clean path không tồn tại
      const altPath = audioPath.replace(/^\/+/, '');
      const altExists = await storage.exists(altPath);

      if (!altExists) {
        return res.status(404).json({
          success: false,
          message: 'Audio file not found',
          debug: { tried: [cleanPath, altPath] }
        });
      }

      // Dùng alternative path
      const result = await getStreamWithRange(storage, altPath, range);
      return sendStreamResponse(res, result);
    }

    const result = await getStreamWithRange(storage, cleanPath, range);
    sendStreamResponse(res, result);

  } catch (error: any) {
    console.error('❌ Stream demo error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Helper function for range requests
async function getStreamWithRange(storage: any, path: string, range?: string) {
  let rangeOptions: { start: number; end?: number } | undefined;

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0] || '0', 10);
    const end = parts[1] ? parseInt(parts[1], 10) : undefined;
    rangeOptions = end !== undefined ? { start, end } : { start };
  }

  return await storage.getStream(path, rangeOptions);
}

// Helper function to send stream response
function sendStreamResponse(res: Response, streamData: any) {
  const { stream, contentLength, contentRange, etag } = streamData;

  // CRITICAL: Set CORS headers cho audio streaming
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Range');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges');

  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('ETag', etag);
  res.setHeader('Cache-Control', 'public, max-age=3600');

  if (contentRange) {
    res.status(206);
    res.setHeader('Content-Range', contentRange);
    res.setHeader('Content-Length', contentLength);
  } else {
    res.setHeader('Content-Length', contentLength);
  }

  stream.pipe(res);
}

// ✅ SỬA: Kiểm tra quyền truy cập audiobook (QUAN TRỌNG NHẤT)
export const getAudiobookAccessController = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.userId as string;

    console.log('🔍 Check audiobook access:', { audiobookId: id, userId });

    const audiobook = await Audiobook.findById(id);
    if (!audiobook) {
      return res.status(404).json({ success: false, message: 'Audiobook not found' });
    }

    // ✅ KIỂM TRA 1: User có phải là author (người tạo) không?
    const isAuthor = audiobook.uploadedBy?.toString() === userId;

    // ✅ KIỂM TRA 2: User đã mua audiobook chưa?
    const hasAccess = await AccessRight.findOne({ userId, audiobookId: id });

    // ✅ LOGIC QUYỀN TRUY CẬP:
    // - Nếu là author (người tạo) => CÓ quyền nghe, KHÔNG cần mua
    // - Nếu đã mua (AccessRight exists) => CÓ quyền nghe
    // - Nếu audiobook miễn phí => CÓ quyền nghe
    // - Còn lại => KHÔNG có quyền (hiển thị nút "Thêm vào giỏ hàng")
    const hasFullAccess = isAuthor || !!hasAccess || audiobook.isFree;

    console.log('✅ Access check result:', {
      isAuthor,
      hasPurchased: !!hasAccess,
      isFree: audiobook.isFree,
      hasFullAccess
    });

    res.status(200).json({
      success: true,
      data: {
        hasAccess: hasFullAccess,      // Tổng hợp: có quyền nghe full hay không
        isAuthor: isAuthor,             // User là tác giả tạo audiobook
        isFree: audiobook.isFree,       // Audiobook miễn phí
        hasPurchased: !!hasAccess       // User đã mua audiobook
      }
    });
  } catch (error: any) {
    console.error('❌ Check access error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ✅ SỬA: Stream chapter audio (thêm kiểm tra author)
export const streamChapterAudioController = async (req: AuthRequest, res: Response) => {
  try {
    const { id, chapterId } = req.params;

    if (!id || !chapterId) {
      return res.status(400).json({
        success: false,
        message: 'Missing required parameters'
      });
    }

    const userId = req.userId as string;
    const range = req.headers.range;

    console.log('🎵 Stream chapter request:', {
      audiobookId: id,
      chapterId,
      userId,
      hasRange: !!range
    });

    const audiobook = await Audiobook.findById(id);
    if (!audiobook) {
      return res.status(404).json({
        success: false,
        message: 'Audiobook not found'
      });
    }

    if (!audiobook.chapters || audiobook.chapters.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No chapters available for this audiobook'
      });
    }

    // Find chapter
    let chapter;
    if (chapterId.match(/^[0-9a-fA-F]{24}$/)) {
      chapter = audiobook.chapters.find(ch => {
        const chId = (ch as any)._id;
        return chId && chId.toString() === chapterId;
      });

      if (chapter) {
        console.log('📖 Found chapter by _id:', chapterId);
      }
    }

    if (!chapter) {
      const chapterIndex = parseInt(chapterId, 10);
      if (!isNaN(chapterIndex) && chapterIndex >= 0 && chapterIndex < audiobook.chapters.length) {
        chapter = audiobook.chapters[chapterIndex];
        console.log('📖 Found chapter by index:', chapterIndex);
      }
    }

    if (!chapter) {
      console.error('❌ Chapter not found:', {
        chapterId,
        availableChapters: audiobook.chapters.map((ch: any, idx) => ({
          index: idx,
          _id: ch._id?.toString(),
          title: ch.title
        }))
      });

      return res.status(404).json({
        success: false,
        message: 'Chapter not found',
        debug: {
          chapterId,
          totalChapters: audiobook.chapters.length
        }
      });
    }

    if (!chapter.audioUrl) {
      return res.status(404).json({
        success: false,
        message: 'Audio file not available for this chapter'
      });
    }

    // ✅ KIỂM TRA QUYỀN: Author hoặc đã mua hoặc miễn phí
    const isAuthor = audiobook.uploadedBy?.toString() === userId;
    const hasAccess = await AccessRight.findOne({ userId, audiobookId: id });
    
    if (!isAuthor && !hasAccess && !audiobook.isFree) {
      console.log('⛔ Access denied:', { userId, audiobookId: id, isAuthor, hasAccess: !!hasAccess });
      return res.status(403).json({
        success: false,
        message: 'No access to this audiobook'
      });
    }

    const storage = StorageFactory.getAdapter();
    const cleanPath = chapter.audioUrl.replace(/^\/+/, '').replace(/^uploads\//, '');

    console.log('🎵 Streaming chapter:', {
      chapterTitle: chapter.title,
      originalPath: chapter.audioUrl,
      cleanPath,
      hasAccess: isAuthor || !!hasAccess || audiobook.isFree
    });

    const fileExists = await storage.exists(cleanPath);
    if (!fileExists) {
      console.error('❌ Audio file not found:', cleanPath);

      const altPath = chapter.audioUrl.replace(/^\/+/, '');
      const altExists = await storage.exists(altPath);

      if (!altExists) {
        return res.status(404).json({
          success: false,
          message: 'Audio file not found on server',
          debug: { tried: [cleanPath, altPath] }
        });
      }

      const result = await getStreamWithRange(storage, altPath, range);
      return sendStreamResponse(res, result);
    }

    const result = await getStreamWithRange(storage, cleanPath, range);
    sendStreamResponse(res, result);

  } catch (error: any) {
    console.error('❌ Stream chapter error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to stream chapter'
    });
  }
};

export const updateAudiobookController = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.userId as string;

    console.log('📝 Update audiobook request:', id);

    // Verify ownership
    const audiobook = await Audiobook.findById(id);
    if (!audiobook) {
      return res.status(404).json({ success: false, message: 'Audiobook not found' });
    }

    if (!audiobook.uploadedBy) {
      return res.status(500).json({ success: false, message: 'Invalid audiobook data' });
    }

    if (audiobook.uploadedBy.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    let existingChapters: any[] = [];
    let newChapters: any[] = [];
    let deletedChapterIds: string[] = [];

    try {
      existingChapters = req.body.existingChapters ? JSON.parse(req.body.existingChapters) : [];
      newChapters = req.body.newChapters ? JSON.parse(req.body.newChapters) : [];
      deletedChapterIds = req.body.deletedChapterIds ? JSON.parse(req.body.deletedChapterIds) : [];
    } catch (parseError) {
      console.error('JSON parse error:', parseError);
      return res.status(400).json({ success: false, message: 'Invalid JSON data' });
    }

    console.log('📊 Update data:', {
      existingChapters: existingChapters.length,
      newChapters: newChapters.length,
      deletedChapterIds: deletedChapterIds.length,
      hasCoverImage: !!files?.coverImage
    });

    const updateData: any = {
      title: req.body.title,
      description: req.body.description,
      genre: req.body.genre,
      language: req.body.language,
      author: req.body.author,
      isFree: req.body.isFree === 'true',
      price: req.body.isFree === 'true' ? 0 : parseFloat(req.body.price || '0'),
      duration: parseInt(req.body.duration || '0', 10)
    };

    if (files?.coverImage?.[0]) {
      const oldCoverImage = audiobook.coverImage;
      const newCoverImage = `/uploads/images/${files.coverImage[0].filename}`;
      
      updateData.coverImage = newCoverImage;
      
      console.log('🖼️ Cover image update:', {
        old: oldCoverImage,
        new: newCoverImage,
        filename: files.coverImage[0].filename
      });

      if (oldCoverImage && oldCoverImage !== newCoverImage) {
        try {
          const storage = StorageFactory.getAdapter();
          const oldPath = oldCoverImage.replace(/^\/+/, '').replace(/^uploads\//, '');
          const exists = await storage.exists(oldPath);
          
          if (exists) {
            await storage.delete(oldPath);
            console.log('🗑️ Deleted old cover image:', oldPath);
          }
        } catch (deleteError) {
          console.warn('⚠️ Could not delete old cover image:', deleteError);
        }
      }
    }
    
    if (req.body.narrator) updateData.narrator = req.body.narrator;
    if (req.body.publisher) updateData.publisher = req.body.publisher;
    if (req.body.isbn) updateData.isbn = req.body.isbn;
    if (req.body.publishedDate) updateData.publishedDate = new Date(req.body.publishedDate);

    const allChapters = [
      ...existingChapters.map((ch: any) => ({
        _id: ch._id,
        title: ch.title,
        audioUrl: ch.audioUrl,
        duration: ch.duration,
        order: ch.order
      })),
      ...newChapters.map((ch: any) => ({
        title: ch.title,
        audioUrl: ch.audioUrl,
        duration: ch.duration,
        order: ch.order
      }))
    ];

    const finalChapters = allChapters.filter((ch: any) => {
      if (!ch._id) return true;
      return !deletedChapterIds.includes(ch._id.toString());
    });

    finalChapters.sort((a: any, b: any) => a.order - b.order);

    updateData.chapters = finalChapters;

    console.log('📦 Final chapters:', {
      total: finalChapters.length,
      chapters: finalChapters.map((ch: any) => ({
        title: ch.title,
        hasId: !!ch._id,
        order: ch.order
      }))
    });

    const updatedAudiobook = await Audiobook.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('uploadedBy', 'fullName email');

    if (!updatedAudiobook) {
      return res.status(500).json({ success: false, message: 'Failed to update audiobook' });
    }

    console.log('✅ Audiobook updated successfully');
    console.log('📚 Updated chapters:', updatedAudiobook.chapters?.length || 0);

    res.status(200).json({
      success: true,
      message: 'Audiobook updated successfully',
      data: { audiobook: updatedAudiobook }
    });

  } catch (error: any) {
    console.error('❌ Update audiobook error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update audiobook'
    });
  }
};

export const getAudiobooksByAuthorController = async (req: Request, res: Response) => {
  try {
    const { authorName } = req.params;
    const { sortBy = 'recent' } = req.query;
    
    console.log('🔍 === START FETCHING AUTHOR PROFILE ===');
    console.log('Author name:', authorName);
    console.log('Sort by:', sortBy);
    
    // ✅ BƯỚC 1: TÌM USER THEO TÊN
    const authorUser = await User.findOne({
      $or: [
        { name: authorName },
        { fullName: authorName }
      ]
    }).select('_id name fullName email avatar');
    
    if (!authorUser) {
      console.log('❌ Author user not found:', authorName);
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tác giả này'
      });
    }
    
    console.log('✅ Found author user:', {
      _id: authorUser._id,
      name: authorUser.name || authorUser.fullName,
      email: authorUser.email
    });
    
    // ✅ BƯỚC 2: TÌM AUDIOBOOKS
    let query = Audiobook.find({ 
      uploadedBy: authorUser._id,
      status: 'published'
    });
    
    if (sortBy === 'popular') {
      query = query.sort({ totalListens: -1 });
    } else if (sortBy === 'rating') {
      query = query.sort({ rating: -1, totalReviews: -1 });
    } else {
      query = query.sort({ createdAt: -1 });
    }
    
    const audiobooks = await query
      .populate({
        path: 'uploadedBy',
        select: 'name fullName email avatar'
      })
      .select('title author coverImage rating totalReviews totalListens duration price isFree genre createdAt');
    
    console.log(`✅ Found ${audiobooks.length} audiobook(s)`);
    
    // ✅ BƯỚC 3: TÌM AUTHOR PROFILE - DÙNG .lean() ĐỂ LẤY PLAIN OBJECT
    const Author = require('../../models/user/Author').default;
    
    const authorProfile = await Author.findOne({ userId: authorUser._id })
      .select('bio phone location specialization yearsOfExperience socialLinks bankAccount')
      .lean()
      .exec();
    
    console.log('📋 === AUTHOR PROFILE DEBUG ===');
    console.log('Profile exists:', !!authorProfile);
    
    if (authorProfile) {
      console.log('Raw profile data from DB:', {
        bio: authorProfile.bio,
        phone: authorProfile.phone,
        location: authorProfile.location,
        specialization: authorProfile.specialization,
        yearsOfExperience: authorProfile.yearsOfExperience,
        socialLinks: authorProfile.socialLinks,
        bankAccount: authorProfile.bankAccount
      });
    } else {
      console.log('⚠️ No profile found for userId:', authorUser._id);
    }
    
    console.log('================================');
    
    // ✅ Tính stats
    const stats = {
      totalBooks: audiobooks.length,
      totalListens: audiobooks.reduce((sum: number, book: any) => sum + (book.totalListens || 0), 0),
      averageRating: audiobooks.length > 0 
        ? audiobooks.reduce((sum: number, book: any) => sum + (book.rating || 0), 0) / audiobooks.length 
        : 0,
      totalReviews: audiobooks.reduce((sum: number, book: any) => sum + (book.totalReviews || 0), 0)
    };
    
    // ✅ RESPONSE - ĐẢM BẢO KHÔNG CÓ FIELD UNDEFINED
    const responseData = {
      _id: authorUser._id,
      name: authorUser.fullName || authorUser.name || '',
      email: authorUser.email || '',
      avatar: authorUser.avatar || '',
      
      // ✅ Author Profile Fields - LUÔN TRẢ VỀ STRING, KHÔNG BAO GIỜ UNDEFINED
      bio: (authorProfile?.bio || '').toString(),
      phone: (authorProfile?.phone || '').toString(),
      location: (authorProfile?.location || '').toString(),
      specialization: (authorProfile?.specialization || '').toString(),
      yearsOfExperience: Number(authorProfile?.yearsOfExperience) || 0,
      
      // ✅ Social Links - LUÔN TRẢ VỀ OBJECT
      socialLinks: {
        facebook: (authorProfile?.socialLinks?.facebook || '').toString(),
        twitter: (authorProfile?.socialLinks?.twitter || '').toString(),
        instagram: (authorProfile?.socialLinks?.instagram || '').toString(),
        website: (authorProfile?.socialLinks?.website || '').toString()
      },
      
      // ✅ Bank Account - LUÔN TRẢ VỀ OBJECT
      bankAccount: {
        bankName: (authorProfile?.bankAccount?.bankName || '').toString(),
        accountNumber: (authorProfile?.bankAccount?.accountNumber || '').toString(),
        accountHolder: (authorProfile?.bankAccount?.accountHolder || '').toString()
      },
      
      stats,
      audiobooks: audiobooks.map((book: any) => ({
        _id: book._id,
        title: book.title,
        coverImage: book.coverImage,
        rating: book.rating || 0,
        totalReviews: book.totalReviews || 0,
        totalListens: book.totalListens || 0,
        duration: book.duration || 0,
        price: book.price || 0,
        isFree: book.isFree || false,
        genre: book.genre || 'Unknown'
      }))
    };
    
    // ✅ LOG RESPONSE TRƯỚC KHI GỬI
    console.log('📤 === RESPONSE DATA ===');
    console.log('Name:', responseData.name);
    console.log('Email:', responseData.email);
    console.log('Bio length:', responseData.bio.length);
    console.log('Phone:', responseData.phone);
    console.log('Location:', responseData.location);
    console.log('Specialization:', responseData.specialization);
    console.log('Years:', responseData.yearsOfExperience);
    console.log('Social Links:', responseData.socialLinks);
    console.log('Bank Account:', responseData.bankAccount);
    console.log('Total audiobooks:', responseData.audiobooks.length);
    console.log('========================');
    
    res.json({
      success: true,
      data: responseData
    });
    
  } catch (error: any) {
    console.error('❌ Error in getAudiobooksByAuthorController:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Lỗi server: ' + error.message 
    });
  }
};