import Audiobook from '../../models/content/Audiobook';
import AccessRight from '../../models/content/AccessRight';
import fs from 'fs';
import path from 'path';
import { StorageFactory } from '../../storage/StorageFactory';
import { normalizeImageUrl, getImagePath } from '../../utils/imageUrl';

const storage = StorageFactory.getAdapter();

export interface AudiobookFilters {
  genre?: string;
  isFree?: boolean;
  sortBy?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  language?: string;
  page?: number;
  limit?: number;
  uploadedBy?: string;
}

export const getAllAudiobooks = async (filters?: AudiobookFilters) => {
  const query: any = {};

  // ✅ QUAN TRỌNG: Nếu có uploadedBy (author xem sách của mình) -> Không filter status
  // Nếu KHÔNG có uploadedBy (customer/public) -> CHỈ hiện sách đã approved
  if (filters?.uploadedBy) {
    query.uploadedBy = filters.uploadedBy;
    // Author thấy tất cả sách của mình (pending, approved, rejected)
  } else {
    // ✅ Customer CHỈ thấy sách đã approved
    query.status = 'approved';
  }

  if (filters?.genre) {
    query.genre = filters.genre;
  }

  if (filters?.isFree !== undefined) {
    query.isFree = filters.isFree;
  }

  if (filters?.minPrice !== undefined || filters?.maxPrice !== undefined) {
    query.price = {};
    if (filters.minPrice !== undefined) query.price.$gte = filters.minPrice;
    if (filters.maxPrice !== undefined) query.price.$lte = filters.maxPrice;
  }

  // Language filter
  if (filters?.language) {
    query.language = filters.language;
  }

  // Search filter
  if (filters?.search) {
    query.$or = [
      { title: { $regex: filters.search, $options: 'i' } },
      { author: { $regex: filters.search, $options: 'i' } },
      { description: { $regex: filters.search, $options: 'i' } }
    ];
  }

  console.log('🔍 Audiobook query:', JSON.stringify(query, null, 2));

  // Pagination
  const page = filters?.page || 1;
  const limit = filters?.limit || 20;
  const skip = (page - 1) * limit;

  // Sort
  let sort: any = { createdAt: -1 };
  if (filters?.sortBy === 'price_asc') sort = { price: 1 };
  if (filters?.sortBy === 'price_desc') sort = { price: -1 };
  if (filters?.sortBy === 'title') sort = { title: 1 };
  if (filters?.sortBy === 'newest') sort = { createdAt: -1 };
  if (filters?.sortBy === 'popular') sort = { totalListens: -1 };
  if (filters?.sortBy === 'rating') sort = { rating: -1 };

  // Execute query
  const audiobooks = await Audiobook.find(query)
    .select('title author price genre coverImage isFree rating totalReviews totalListens duration language createdAt status')
    .sort(sort)
    .limit(limit)
    .skip(skip)
    .lean();

  const total = await Audiobook.countDocuments(query);

  console.log(`✅ Found ${audiobooks.length} audiobooks (total: ${total})`);

  return {
    audiobooks,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    }
  };
};

export const getAudiobookById = async (id: string) => {
  const audiobook = await Audiobook.findById(id);
  if (!audiobook) throw new Error('Audiobook not found');
  return audiobook;
};

export const createAudiobook = async (data: any, files?: any) => {
  if (files?.coverImage?.[0]) {
    data.coverImage = `/uploads/images/${files.coverImage[0].filename}`;
  }

  if (files?.demoAudio?.[0]) {
    data.demoAudioUrl = `/uploads/audio/${files.demoAudio[0].filename}`;
  }

  if (files?.fullAudio?.[0]) {
    data.fullAudioUrl = `/uploads/audio/${files.fullAudio[0].filename}`;
  }

  if (data.chapters && Array.isArray(data.chapters)) {
    data.chapters = data.chapters.map((ch: any) => ({
      ...ch,
      audioUrl: ch.audioUrl.startsWith('/uploads/')
        ? ch.audioUrl
        : `/uploads/audio/${ch.audioUrl}`
    }));
  }

  return await Audiobook.create(data);
};

export const updateAudiobook = async (id: string, data: any) => {
  // Normalize URLs nếu cần
  if (data.coverImage) {
    data.coverImage = normalizeImageUrl(data.coverImage);
  }
  if (data.demoAudioUrl) {
    data.demoAudioUrl = normalizeImageUrl(data.demoAudioUrl);
  }
  if (data.fullAudioUrl) {
    data.fullAudioUrl = normalizeImageUrl(data.fullAudioUrl);
  }

  const audiobook = await Audiobook.findByIdAndUpdate(id, data, { new: true });
  if (!audiobook) throw new Error('Audiobook not found');
  return audiobook;
};
export const uploadChunkService = async (
  fileName: string,
  chunkIndex: number,
  totalChunks: number,
  chunkPath: string,
  uploadId: string
) => {
  try {
    console.log('💾 Saving chunk:', {
      fileName,
      chunkIndex,
      totalChunks,
      uploadId,
      chunkPath
    });

    // Create chunks directory for this upload session
    const chunksDir = path.join(process.cwd(), 'uploads', 'chunks', uploadId);

    if (!fs.existsSync(chunksDir)) {
      fs.mkdirSync(chunksDir, { recursive: true });
      console.log('📁 Created chunks directory:', chunksDir);
    }

    const chunkFilePath = path.join(chunksDir, `chunk-${chunkIndex}`);

    // Verify source file exists
    if (!fs.existsSync(chunkPath)) {
      throw new Error(`Source chunk file not found: ${chunkPath}`);
    }

    // Move chunk to destination
    fs.renameSync(chunkPath, chunkFilePath);

    // Verify chunk was saved
    if (!fs.existsSync(chunkFilePath)) {
      throw new Error(`Failed to save chunk to: ${chunkFilePath}`);
    }

    const stats = fs.statSync(chunkFilePath);
    console.log(`✅ Chunk ${chunkIndex + 1}/${totalChunks} saved:`, {
      path: chunkFilePath,
      size: stats.size
    });

    return {
      success: true,
      chunkIndex,
      totalChunks,
      uploadId,
      fileName,
      chunkSize: stats.size
    };
  } catch (error: any) {
    console.error('❌ Upload chunk service error:', error);
    throw new Error(`Failed to save chunk ${chunkIndex}: ${error.message}`);
  }
};

export const mergeChunksService = async (
  fileName: string,
  totalChunks: number,
  fileType: 'demo' | 'full',
  uploadId: string
) => {
  try {
    console.log('🔄 Starting merge:', {
      fileName,
      totalChunks,
      fileType,
      uploadId
    });

    const chunksDir = path.join(process.cwd(), 'uploads', 'chunks', uploadId);
    const audioDir = path.join(process.cwd(), 'uploads', 'audio');

    // Ensure audio directory exists
    if (!fs.existsSync(audioDir)) {
      fs.mkdirSync(audioDir, { recursive: true });
      console.log('📁 Created audio directory:', audioDir);
    }

    // Check chunks directory exists
    if (!fs.existsSync(chunksDir)) {
      throw new Error(`Chunks directory not found: ${chunksDir}`);
    }

    // Verify all chunks exist
    for (let i = 0; i < totalChunks; i++) {
      const chunkPath = path.join(chunksDir, `chunk-${i}`);
      if (!fs.existsSync(chunkPath)) {
        throw new Error(`Chunk ${i} not found at: ${chunkPath}`);
      }
    }

    const outputPath = path.join(audioDir, fileName);
    const writeStream = fs.createWriteStream(outputPath);

    // Merge all chunks
    for (let i = 0; i < totalChunks; i++) {
      const chunkPath = path.join(chunksDir, `chunk-${i}`);

      console.log(`📝 Merging chunk ${i + 1}/${totalChunks}...`);

      const chunkBuffer = fs.readFileSync(chunkPath);
      writeStream.write(chunkBuffer);

      // Delete chunk after merging
      fs.unlinkSync(chunkPath);
    }

    writeStream.end();

    // Wait for write to complete
    await new Promise<void>((resolve, reject) => {
      writeStream.on('finish', () => {
        console.log('✅ Write stream finished');
        resolve();
      });
      writeStream.on('error', (err) => {
        console.error('❌ Write stream error:', err);
        reject(err);
      });
    });

    // Verify output file exists
    if (!fs.existsSync(outputPath)) {
      throw new Error(`Output file not created: ${outputPath}`);
    }

    const stats = fs.statSync(outputPath);
    console.log('✅ File merged successfully:', {
      path: outputPath,
      size: stats.size
    });

    // Clean up chunks directory
    try {
      fs.rmdirSync(chunksDir);
      console.log('🗑️ Deleted chunks directory');
    } catch (err) {
      console.warn('⚠️ Could not delete chunks directory:', err);
    }

    const audioUrl = `/uploads/audio/${fileName}`;
    console.log('✅ Audio URL:', audioUrl);

    return audioUrl;
  } catch (error: any) {
    console.error('❌ Merge chunks service error:', error);
    throw new Error(`Failed to merge chunks: ${error.message}`);
  }
};

export const getAudiobookStreamUrl = async (id: string, userId: string) => {
  const audiobook = await Audiobook.findById(id);
  if (!audiobook) throw new Error('Audiobook not found');

  const hasAccess = await AccessRight.findOne({ userId, audiobookId: id });
  const audioUrl = audiobook.isFree || hasAccess ? audiobook.fullAudioUrl : audiobook.demoAudioUrl;

  if (!audioUrl) throw new Error('Audio not available');

  return await storage.getSignedUrl(audioUrl);
};

// Thêm functions mới
export const incrementListen = async (id: string) => {
  const audiobook = await Audiobook.findByIdAndUpdate(
    id,
    { $inc: { totalListens: 1 } },
    { new: true }
  );
  if (!audiobook) throw new Error('Audiobook not found');
  return audiobook;
};

export const getGenres = async () => {
  const genres = await Audiobook.distinct('genre');
  return genres.sort();
};

export const getSimilarAudiobooks = async (audiobookId: string, limit: number = 6) => {
  try {
    const audiobook = await Audiobook.findById(audiobookId);
    if (!audiobook) {
      return [];
    }

    // Tìm theo cùng thể loại trước
    const similarByGenre = await Audiobook.find({
      _id: { $ne: audiobookId },
      genre: audiobook.genre
    })
      .select('title author price genre coverImage isFree rating totalReviews totalListens duration language')
      .sort({ totalListens: -1, rating: -1 })
      .limit(limit)
      .lean();

    // Nếu đủ số lượng thì return
    if (similarByGenre.length >= limit) {
      return similarByGenre;
    }

    // Nếu chưa đủ, lấy thêm audiobooks khác
    const remaining = limit - similarByGenre.length;
    const excludeIds = [audiobookId, ...similarByGenre.map(ab => ab._id)];

    const additionalAudiobooks = await Audiobook.find({
      _id: { $nin: excludeIds }
    })
      .select('title author price genre coverImage isFree rating totalReviews totalListens duration language')
      .sort({ totalListens: -1, rating: -1 })
      .limit(remaining)
      .lean();

    return [...similarByGenre, ...additionalAudiobooks];
  } catch (error) {
    console.error('Error getting similar audiobooks:', error);
    return [];
  }
};