import type { Request, Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as adminContentService from '../../services/management/adminContentService';
import * as embeddingService from '../../services/audiobook/embeddingService';

/**
 * Admin: Lấy danh sách submission đang chờ duyệt
 */
export const getPendingSubmissionsController = async (req: AuthRequest, res: Response) => {
    try {
        const { page, limit } = req.query;
        const result = await adminContentService.getPendingSubmissions(
            parseInt(page as string) || 1,
            parseInt(limit as string) || 20
        );
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * Admin: Duyệt/từ chối submission
 */
export const reviewSubmissionController = async (req: AuthRequest, res: Response) => {
    try {
        const adminId = req.userId as string;
        const submissionId = req.params.submissionId;
        const { status, rejectionReason } = req.body;

        if (!submissionId) {
            return res.status(400).json({ success: false, message: 'Submission ID is required' });
        }

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid status' });
        }

        const result = await adminContentService.reviewSubmission(
            submissionId,
            adminId,
            status,
            rejectionReason
        );

        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * Admin: Xóa audiobook (có ghi lý do khi vi phạm chính sách)
 */
export const adminDeleteAudiobookController = async (req: AuthRequest, res: Response) => {
    try {
        const adminId = req.userId as string;
        const audiobookId = req.params.audiobookId;
        const { reason } = req.body;

        if (!audiobookId) {
            return res.status(400).json({ success: false, message: 'Audiobook ID is required' });
        }

        if (!reason) {
            return res.status(400).json({ success: false, message: 'Deletion reason is required' });
        }

        const result = await adminContentService.deleteAudiobook(audiobookId, adminId, reason);

        // Xóa khỏi Pinecone
        embeddingService.deleteAudiobookIndex(audiobookId).catch(err => {
            console.error('Failed to delete audiobook index:', err);
        });

        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// ✅ THÊM EXPORT ALIAS để route có thể dùng tên ngắn hơn
export const deleteAudiobookController = adminDeleteAudiobookController;

/**
 * Admin: Lấy tất cả thể loại
 */
export const getAllGenresController = async (req: AuthRequest, res: Response) => {
    try {
        const genres = await adminContentService.getAllGenres();
        res.status(200).json({ success: true, data: genres });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * Admin: Tạo thể loại mới
 */
export const createGenreController = async (req: AuthRequest, res: Response) => {
    try {
        const adminId = req.userId as string;
        const { name, description } = req.body;

        if (!name) {
            return res.status(400).json({ success: false, message: 'Genre name is required' });
        }

        const genre = await adminContentService.createGenre(adminId, { name, description });
        res.status(201).json({ success: true, data: genre });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * Admin: Cập nhật thể loại
 */
export const updateGenreController = async (req: AuthRequest, res: Response) => {
    try {
        const adminId = req.userId as string;
        const genreId = req.params.genreId;
        const updateData = req.body;

        if (!genreId) {
            return res.status(400).json({ success: false, message: 'Genre ID is required' });
        }

        const genre = await adminContentService.updateGenre(genreId, adminId, updateData);
        res.status(200).json({ success: true, data: genre });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * Admin: Xóa thể loại
 */
export const deleteGenreController = async (req: AuthRequest, res: Response) => {
    try {
        const adminId = req.userId as string;
        const genreId = req.params.genreId;

        if (!genreId) {
            return res.status(400).json({ success: false, message: 'Genre ID is required' });
        }

        const result = await adminContentService.deleteGenre(genreId, adminId);
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * Admin: Lấy danh sách audiobook để quản lý
 */
export const getAudiobooksForManagementController = async (req: AuthRequest, res: Response) => {
    try {
        const { search, genre, status, page, limit } = req.query;

        const result = await adminContentService.getAudiobooksForManagement({
            search: search as string,
            genre: genre as string,
            status: status as string,
            page: parseInt(page as string) || 1,
            limit: parseInt(limit as string) || 20
        });

        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};