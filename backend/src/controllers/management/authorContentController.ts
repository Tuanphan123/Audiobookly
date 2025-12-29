import type { Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as audiobookService from '../../services/audiobook/audiobookService';
import Audiobook from '../../models/content/Audiobook';
import User from '../../models/user/User'; // ✅ IMPORT USER MODEL
import fs from 'fs';
import path from 'path';
import AccessRight from '../../models/content/AccessRight';

export const createAudiobookController = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.userId as string;
        const files = req.files as { [fieldname: string]: Express.Multer.File[] };

        console.log('🔍 CREATE AUDIOBOOK');
        console.log('📦 Received files:', Object.keys(files));
        console.log('📋 Body data:', Object.keys(req.body));

        // ✅ LẤY THÔNG TIN USER ĐỂ LẤY TÊN TÁC GIẢ
        const user = await User.findById(userId).select('fullName name');
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }

        const authorName = user.fullName || user.name || 'Unknown Author';
        console.log('👤 Author name from profile:', authorName);

        // ✅ XỬ LÝ CHAPTERS TỪ FILES
        let chaptersData: any[] = [];

        // Kiểm tra xem có chapter files không
        if (files?.chapterAudios && files.chapterAudios.length > 0) {
            console.log(`🎵 Processing ${files.chapterAudios.length} chapter audio files`);

            // Parse chapter metadata từ body
            const chapterTitles = req.body.chapterTitles ? 
                (Array.isArray(req.body.chapterTitles) ? req.body.chapterTitles : [req.body.chapterTitles]) : [];
            const chapterDurations = req.body.chapterDurations ? 
                (Array.isArray(req.body.chapterDurations) ? req.body.chapterDurations : [req.body.chapterDurations]) : [];
            const chapterOrders = req.body.chapterOrders ? 
                (Array.isArray(req.body.chapterOrders) ? req.body.chapterOrders : [req.body.chapterOrders]) : [];

            // Tạo chapters từ uploaded files
            chaptersData = files.chapterAudios.map((file, index) => {
                const audioUrl = `/uploads/audio/${file.filename}`;
                console.log(`  ✅ Chapter ${index + 1}: ${audioUrl}`);

                return {
                    title: chapterTitles[index] || `Chapter ${index + 1}`,
                    audioUrl: audioUrl,
                    duration: parseInt(chapterDurations[index]) || 0,
                    order: parseInt(chapterOrders[index]) || (index + 1)
                };
            });

            console.log(`✅ Created ${chaptersData.length} chapters from uploaded files`);
        } 
        // Fallback: Parse từ JSON string (nếu chapters đã có audioUrl sẵn)
        else if (req.body.chapters) {
            try {
                chaptersData = JSON.parse(req.body.chapters);
                console.log('📋 Parsed chapters from JSON:', chaptersData.length, 'chapters');
            } catch (e) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid chapters data format'
                });
            }
        }

        // Validate: Phải có ít nhất 1 chapter
        if (chaptersData.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'At least one chapter is required'
            });
        }

        // Validate: Tất cả chapters phải có audioUrl
        const invalidChapters = chaptersData.filter(ch => !ch.audioUrl);
        if (invalidChapters.length > 0) {
            console.error('❌ Chapters missing audioUrl:', invalidChapters);
            return res.status(400).json({
                success: false,
                message: 'All chapters must have audio files'
            });
        }

        // ✅ PREPARE AUDIOBOOK DATA (TỰ ĐỘNG LẤY AUTHOR)
        const audiobookData: any = {
            title: req.body.title,
            description: req.body.description,
            author: authorName, // ✅ TỰ ĐỘNG LẤY TỪ USER PROFILE
            genre: req.body.genre,
            language: req.body.language || 'Vietnamese',
            isFree: req.body.isFree === 'true',
            price: req.body.isFree === 'true' ? 0 : parseFloat(req.body.price || '0'),
            chapters: chaptersData,
            uploadedBy: userId,
            status: 'pending' 
        };

        // Optional fields
        if (req.body.narrator) audiobookData.narrator = req.body.narrator;
        if (req.body.publisher) audiobookData.publisher = req.body.publisher;
        if (req.body.isbn) audiobookData.isbn = req.body.isbn;
        if (req.body.publishedDate) audiobookData.publishedDate = new Date(req.body.publishedDate);
        if (req.body.duration) audiobookData.duration = parseInt(req.body.duration);

        // Cover image
        if (files?.coverImage?.[0]) {
            audiobookData.coverImage = `/uploads/images/${files.coverImage[0].filename}`;
            console.log('🖼️ Cover image:', audiobookData.coverImage);
        }

        // Demo audio (optional)
        if (files?.demoAudio?.[0]) {
            audiobookData.demoAudioUrl = `/uploads/audio/${files.demoAudio[0].filename}`;
            console.log('🎵 Demo audio:', audiobookData.demoAudioUrl);
        }

        console.log('💾 Creating audiobook with', chaptersData.length, 'chapters');
        console.log('👤 Author:', authorName);
        
        const audiobook = await audiobookService.createAudiobook(audiobookData);

        console.log('✅ Audiobook created:', audiobook._id);

        res.status(201).json({
            success: true,
            message: 'Audiobook created successfully',
            data: audiobook
        });
    } catch (error: any) {
        console.error('❌ Create audiobook error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// ✅ FIX: Update cũng tự động lấy author name
export const updateAudiobookController = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: 'Audiobook ID is required'
            });
        }

        const userId = req.userId as string;
        const files = req.files as { [fieldname: string]: Express.Multer.File[] };

        console.log('🔄 Update Audiobook Request:', {
            id,
            body: Object.keys(req.body),
            hasFiles: !!files
        });

        // Verify ownership
        const existingAudiobook = await Audiobook.findById(id);
        if (!existingAudiobook) {
            return res.status(404).json({
                success: false,
                message: 'Audiobook not found'
            });
        }

        if (existingAudiobook.uploadedBy?.toString() !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this audiobook'
            });
        }

        // ✅ LẤY THÔNG TIN USER ĐỂ CÓ TÊN TÁC GIẢ MỚI NHẤT
        const user = await User.findById(userId).select('fullName name');
        const authorName = user?.fullName || user?.name || existingAudiobook.author;
        console.log('👤 Updated author name:', authorName);

        // ✅ Build update data (TỰ ĐỘNG CẬP NHẬT AUTHOR)
        const updateData: any = {
            title: req.body.title,
            description: req.body.description,
            author: authorName, // ✅ TỰ ĐỘNG LẤY TỪ USER PROFILE
            genre: req.body.genre,
            language: req.body.language,
            isFree: req.body.isFree === 'true',
            price: req.body.isFree === 'true' ? 0 : parseFloat(req.body.price || '0')
        };

        // Optional fields
        if (req.body.narrator) updateData.narrator = req.body.narrator;
        if (req.body.publisher) updateData.publisher = req.body.publisher;
        if (req.body.isbn) updateData.isbn = req.body.isbn;
        if (req.body.publishedDate) updateData.publishedDate = new Date(req.body.publishedDate);

        // ✅ Update cover image if provided
        if (files?.coverImage?.[0]) {
            updateData.coverImage = `/uploads/images/${files.coverImage[0].filename}`;
            console.log('🖼️ New cover image:', updateData.coverImage);
        }

        // ✅ KHÔNG CẬP NHẬT CHAPTERS - Giữ nguyên chapters hiện có
        console.log('📚 Keeping existing chapters unchanged');

        // ✅ UPDATE AUDIOBOOK
        const updatedAudiobook = await Audiobook.findByIdAndUpdate(
            id,
            updateData,
            {
                new: true,
                runValidators: true
            }
        ).populate('uploadedBy', 'fullName email');

        if (!updatedAudiobook) {
            return res.status(500).json({
                success: false,
                message: 'Failed to update audiobook'
            });
        }

        console.log('✅ Audiobook updated successfully');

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

export const getMyAudiobooksController = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.userId as string;

        const filters = {
            uploadedBy: userId,
            page: parseInt(req.query.page as string) || 1,
            limit: parseInt(req.query.limit as string) || 20
        };

        const result = await audiobookService.getAllAudiobooks(filters);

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

export const deleteAudiobookController = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: 'Audiobook ID is required'
            });
        }

        const userId = req.userId as string;

        const audiobook = await audiobookService.getAudiobookById(id);

        if (audiobook.uploadedBy?.toString() !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this audiobook'
            });
        }

        await Audiobook.findByIdAndDelete(id);

        res.status(200).json({
            success: true,
            message: 'Audiobook deleted successfully'
        });
    } catch (error: any) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

export const uploadChunkController = async (req: AuthRequest, res: Response) => {
    try {
        console.log('📦 Upload Chunk Request:', {
            body: req.body,
            file: req.file ? {
                fieldname: req.file.fieldname,
                originalname: req.file.originalname,
                size: req.file.size,
                mimetype: req.file.mimetype,
                path: req.file.path
            } : 'NO FILE',
            headers: {
                'content-type': req.headers['content-type'],
                'content-length': req.headers['content-length']
            }
        });

        // ✅ Check file first
        if (!req.file) {
            console.error('❌ No file uploaded');
            return res.status(400).json({
                success: false,
                message: 'No file uploaded',
                details: 'Request must include a file with field name "chunk"',
                received: {
                    body: req.body,
                    hasFile: false
                }
            });
        }

        const { uploadId, chunkIndex, totalChunks, fileName } = req.body;

        // ✅ Detailed validation
        const missing: string[] = [];
        if (!uploadId) missing.push('uploadId');
        if (chunkIndex === undefined || chunkIndex === null) missing.push('chunkIndex');
        if (!totalChunks) missing.push('totalChunks');
        if (!fileName) missing.push('fileName');

        if (missing.length > 0) {
            console.error('❌ Missing required fields:', missing);
            return res.status(400).json({
                success: false,
                message: 'Missing required fields',
                missing,
                received: req.body
            });
        }

        // ✅ Validate file exists on disk
        if (!fs.existsSync(req.file.path)) {
            console.error('❌ File not found on disk:', req.file.path);
            return res.status(500).json({
                success: false,
                message: 'File upload failed',
                details: 'File was not saved to server'
            });
        }

        // ✅ Process chunk
        const result = await audiobookService.uploadChunkService(
            fileName,
            parseInt(chunkIndex, 10),
            parseInt(totalChunks, 10),
            req.file.path,
            uploadId
        );

        console.log('✅ Chunk uploaded:', result);

        res.status(200).json({
            success: true,
            data: result
        });

    } catch (error: any) {
        console.error('❌ Upload chunk error:', {
            message: error.message,
            stack: error.stack
        });

        res.status(500).json({
            success: false,
            message: error.message || 'Failed to upload chunk',
            error: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
};

export const mergeChunksController = async (req: AuthRequest, res: Response) => {
    try {
        const { uploadId, fileName, totalChunks } = req.body;

        if (!uploadId || !fileName || !totalChunks) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields'
            });
        }

        const chunksDir = path.join(process.cwd(), 'uploads', 'chunks', uploadId);
        const audioDir = path.join(process.cwd(), 'uploads', 'audio');

        // Tạo unique filename
        const timestamp = Date.now();
        const ext = path.extname(fileName);
        const uniqueFileName = `${timestamp}-${Math.random().toString(36).substr(2, 9)}${ext}`;
        const outputPath = path.join(audioDir, uniqueFileName);

        console.log('🔗 Merging chunks:', {
            uploadId,
            totalChunks,
            outputPath
        });

        // Ensure output directory exists
        if (!fs.existsSync(audioDir)) {
            fs.mkdirSync(audioDir, { recursive: true });
        }

        const writeStream = fs.createWriteStream(outputPath);

        for (let i = 0; i < totalChunks; i++) {
            const chunkPath = path.join(chunksDir, `chunk-${i}`);

            if (!fs.existsSync(chunkPath)) {
                throw new Error(`Chunk ${i} not found`);
            }

            const chunkBuffer = fs.readFileSync(chunkPath);
            writeStream.write(chunkBuffer);
            fs.unlinkSync(chunkPath); // Delete chunk after merging

            console.log(`✅ Merged chunk ${i + 1}/${totalChunks}`);
        }

        writeStream.end();

        // Wait for write to finish
        await new Promise((resolve, reject) => {
            writeStream.once('finish', () => resolve(undefined));
            writeStream.once('error', reject);
        });

        // Delete chunks directory
        try {
            fs.rmdirSync(chunksDir);
        } catch (e) {
            console.warn('Could not delete chunks directory:', e);
        }

        const audioUrl = `/uploads/audio/${uniqueFileName}`;

        console.log('✅ File merged successfully:', audioUrl);

        res.status(200).json({
            success: true,
            data: { url: audioUrl }
        });
    } catch (error: any) {
        console.error('❌ Merge chunks error:', error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const uploadSingleChapterController = async (req: AuthRequest, res: Response) => {
    try {
        const files = req.files as { [fieldname: string]: Express.Multer.File[] };
        const chapterFile = files?.chapterAudio?.[0];

        if (!chapterFile) {
            return res.status(400).json({
                success: false,
                message: 'Chapter audio file is required'
            });
        }

        const audioUrl = `/uploads/audio/${chapterFile.filename}`;

        res.status(200).json({
            success: true,
            data: { url: audioUrl }
        });
    } catch (error: any) {
        console.error('Upload chapter error:', error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};