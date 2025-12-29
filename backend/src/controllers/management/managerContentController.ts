import type { Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as managerService from '../../services/management/managerService';

/**
 * Manager: Lấy activity logs
 */
export const getActivityLogsController = async (req: AuthRequest, res: Response) => {
    try {
        const {
            action,
            targetType,
            targetId,
            startDate,
            endDate,
            limit = 50,
            skip = 0
        } = req.query;

        const filters: {
            action?: string;
            targetType?: string;
            targetId?: string;
            startDate?: Date;
            endDate?: Date;
            limit: number;
            skip: number;
        } = {
            limit: typeof limit === 'string' ? parseInt(limit) : Number(limit),
            skip: typeof skip === 'string' ? parseInt(skip) : Number(skip)
        };

        if (action && typeof action === 'string') {
            filters.action = action;
        }
        if (targetType && typeof targetType === 'string') {
            filters.targetType = targetType;
        }
        if (targetId && typeof targetId === 'string') {
            filters.targetId = targetId;
        }
        if (startDate && typeof startDate === 'string') {
            filters.startDate = new Date(startDate);
        }
        if (endDate && typeof endDate === 'string') {
            filters.endDate = new Date(endDate);
        }

        const result = await managerService.getActivityLogs(filters);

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

/**
 * Manager: Lấy activity logs của tôi
 */
export const getMyActivityLogsController = async (req: AuthRequest, res: Response) => {
    try {
        const managerId = req.userId as string;
        const {
            action,
            targetType,
            startDate,
            endDate,
            limit = 50,
            skip = 0
        } = req.query;

        const filters: {
            adminId: string;
            action?: string;
            targetType?: string;
            startDate?: Date;
            endDate?: Date;
            limit: number;
            skip: number;
        } = {
            adminId: managerId,
            limit: typeof limit === 'string' ? parseInt(limit) : Number(limit),
            skip: typeof skip === 'string' ? parseInt(skip) : Number(skip)
        };

        if (action && typeof action === 'string') {
            filters.action = action;
        }
        if (targetType && typeof targetType === 'string') {
            filters.targetType = targetType;
        }
        if (startDate && typeof startDate === 'string') {
            filters.startDate = new Date(startDate);
        }
        if (endDate && typeof endDate === 'string') {
            filters.endDate = new Date(endDate);
        }

        const result = await managerService.getActivityLogs(filters);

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

/**
 * Manager: Lấy thống kê audiobook
 */
export const getStatsController = async (req: AuthRequest, res: Response) => {
    try {
        const { timeRange, startDate, endDate } = req.query;

        const filters: any = {};

        // Xử lý timeRange
        if (timeRange && typeof timeRange === 'string') {
            const now = new Date();
            let calculatedStartDate = new Date();

            switch (timeRange) {
                case 'today':
                    calculatedStartDate.setHours(0, 0, 0, 0);
                    break;
                case '7days':
                    calculatedStartDate.setDate(now.getDate() - 7);
                    break;
                case '30days':
                    calculatedStartDate.setDate(now.getDate() - 30);
                    break;
                case '90days':
                    calculatedStartDate.setDate(now.getDate() - 90);
                    break;
                default:
                    calculatedStartDate.setDate(now.getDate() - 7);
            }

            filters.startDate = calculatedStartDate;
            filters.endDate = now;
        }

        // startDate và endDate từ query sẽ override timeRange nếu có
        if (startDate && typeof startDate === 'string') {
            filters.startDate = new Date(startDate);
        }

        if (endDate && typeof endDate === 'string') {
            filters.endDate = new Date(endDate);
        }

        const stats = await managerService.getAudiobookStats();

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