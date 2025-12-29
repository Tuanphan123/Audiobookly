import type { Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as statsService from '../../services/management/statsService';

export const getAudiobookStatsController = async (req: AuthRequest, res: Response) => {
    try {
        const { audiobookId, startDate, endDate, genre, limit, skip } = req.query;

        const filters: any = {};

        if (audiobookId && typeof audiobookId === 'string') {
            filters.audiobookId = audiobookId;
        }

        if (startDate && typeof startDate === 'string') {
            filters.startDate = new Date(startDate);
        }

        if (endDate && typeof endDate === 'string') {
            filters.endDate = new Date(endDate);
        }

        if (genre && typeof genre === 'string') {
            filters.genre = genre;
        }

        if (limit) {
            filters.limit = typeof limit === 'string' ? parseInt(limit) : Number(limit);
        }

        if (skip) {
            filters.skip = typeof skip === 'string' ? parseInt(skip) : Number(skip);
        }

        const stats = await statsService.getAudiobookStats(filters);

        res.status(200).json({
            success: true,
            data: stats
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getAggregatedStatsController = async (req: AuthRequest, res: Response) => {
    try {
        const { startDate, endDate, genre, groupBy } = req.query;

        const filters: any = {};

        if (startDate && typeof startDate === 'string') {
            filters.startDate = new Date(startDate);
        }

        if (endDate && typeof endDate === 'string') {
            filters.endDate = new Date(endDate);
        }

        if (genre && typeof genre === 'string') {
            filters.genre = genre;
        }

        if (groupBy && typeof groupBy === 'string') {
            filters.groupBy = groupBy as 'day' | 'week' | 'month';
        }

        const stats = await statsService.getAggregatedStats(filters);

        res.status(200).json({
            success: true,
            data: stats
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getTopAudiobooksController = async (req: AuthRequest, res: Response) => {
    try {
        const { startDate, endDate, genre, sortBy, limit } = req.query;

        const filters: any = {};

        if (startDate && typeof startDate === 'string') {
            filters.startDate = new Date(startDate);
        }

        if (endDate && typeof endDate === 'string') {
            filters.endDate = new Date(endDate);
        }

        if (genre && typeof genre === 'string') {
            filters.genre = genre;
        }

        if (sortBy && typeof sortBy === 'string') {
            filters.sortBy = sortBy as 'demoPlays' | 'purchases' | 'revenue';
        }

        if (limit) {
            filters.limit = typeof limit === 'string' ? parseInt(limit) : Number(limit);
        }

        const stats = await statsService.getTopAudiobooks(filters);

        res.status(200).json({
            success: true,
            data: stats
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const trackDemoPlayController = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.userId as string;
        const { audiobookId } = req.body;

        await statsService.trackDemoPlay(userId, audiobookId);

        res.status(200).json({
            success: true,
            message: 'Demo play tracked'
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};