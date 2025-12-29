import type { Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as analyticsService from '../../services/management/analyticsService';

export const getDashboardController = async (req: AuthRequest, res: Response) => {
    try {
        const { startDate, endDate } = req.query;

        const filters: any = {};
        if (startDate && typeof startDate === 'string') {
            filters.startDate = new Date(startDate);
        }
        if (endDate && typeof endDate === 'string') {
            filters.endDate = new Date(endDate);
        }

        const data = await analyticsService.getDashboardAnalytics(filters);

        res.status(200).json({
            success: true,
            data
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getConversionFunnelController = async (req: AuthRequest, res: Response) => {
    try {
        const { startDate, endDate, audiobookId } = req.query;

        const filters: any = {};
        if (startDate && typeof startDate === 'string') {
            filters.startDate = new Date(startDate);
        }
        if (endDate && typeof endDate === 'string') {
            filters.endDate = new Date(endDate);
        }
        if (audiobookId && typeof audiobookId === 'string') {
            filters.audiobookId = audiobookId;
        }

        const data = await analyticsService.getConversionFunnel(filters);

        res.status(200).json({
            success: true,
            data
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getRetentionReportController = async (req: AuthRequest, res: Response) => {
    try {
        const { startDate, cohortDate } = req.query;

        const filters: any = {};
        if (startDate && typeof startDate === 'string') {
            filters.startDate = new Date(startDate);
        }
        if (cohortDate && typeof cohortDate === 'string') {
            filters.cohortDate = new Date(cohortDate);
        }

        const data = await analyticsService.getRetentionReport(filters);

        res.status(200).json({
            success: true,
            data
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getChatbotAnalyticsController = async (req: AuthRequest, res: Response) => {
    try {
        const { startDate, endDate } = req.query;

        const filters: any = {};
        if (startDate && typeof startDate === 'string') {
            filters.startDate = new Date(startDate);
        }
        if (endDate && typeof endDate === 'string') {
            filters.endDate = new Date(endDate);
        }

        const data = await analyticsService.getChatbotAnalytics(filters);

        res.status(200).json({
            success: true,
            data
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getTopPerformingAudiobooksController = async (req: AuthRequest, res: Response) => {
    try {
        const { startDate, endDate, limit } = req.query;

        const filters: any = {};
        if (startDate && typeof startDate === 'string') {
            filters.startDate = new Date(startDate);
        }
        if (endDate && typeof endDate === 'string') {
            filters.endDate = new Date(endDate);
        }
        if (limit) {
            filters.limit = typeof limit === 'string' ? parseInt(limit) : Number(limit);
        }

        const data = await analyticsService.getTopPerformingAudiobooks(filters);

        res.status(200).json({
            success: true,
            data
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const trackPageViewController = async (req: AuthRequest, res: Response) => {
    try {
        const { sessionId, page, referrer } = req.body;

        if (!sessionId || !page) {
            return res.status(400).json({
                success: false,
                message: 'sessionId and page are required'
            });
        }

        const trackingData: {
            userId?: string;
            sessionId: string;
            page: string;
            referrer?: string;
            userAgent?: string;
            ipAddress?: string;
        } = {
            sessionId,
            page
        };

        if (req.userId) {
            trackingData.userId = req.userId;
        }
        if (referrer) {
            trackingData.referrer = referrer;
        }
        const userAgent = req.get('user-agent');
        if (userAgent) {
            trackingData.userAgent = userAgent;
        }
        if (req.ip) {
            trackingData.ipAddress = req.ip;
        }

        await analyticsService.trackPageView(trackingData);

        res.status(200).json({
            success: true,
            message: 'Page view tracked'
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const trackConversionController = async (req: AuthRequest, res: Response) => {
    try {
        const { sessionId, audiobookId, step, metadata } = req.body;

        if (!sessionId || !audiobookId || !step) {
            return res.status(400).json({
                success: false,
                message: 'sessionId, audiobookId and step are required'
            });
        }

        const conversionData: {
            userId?: string;
            sessionId: string;
            audiobookId: string;
            step: 'view' | 'add_to_cart' | 'checkout' | 'purchase';
            metadata?: any;
        } = {
            sessionId,
            audiobookId,
            step
        };

        if (req.userId) {
            conversionData.userId = req.userId;
        }
        if (metadata) {
            conversionData.metadata = metadata;
        }

        await analyticsService.trackConversionStep(conversionData);

        res.status(200).json({
            success: true,
            message: 'Conversion step tracked'
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};