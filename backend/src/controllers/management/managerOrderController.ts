import type { Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as managerOrderService from '../../services/management/managerOrderService';

export const getAllOrdersController = async (req: AuthRequest, res: Response) => {
    try {
        const {
            page = 1,
            limit = 20,
            status,
            startDate,
            endDate,
            userId,
            sortBy = 'orderDate',
            sortOrder = 'desc'
        } = req.query;

        const filters: any = {};

        if (status && typeof status === 'string') {
            filters.status = status;
        }

        if (startDate && typeof startDate === 'string') {
            filters.startDate = new Date(startDate);
        }

        if (endDate && typeof endDate === 'string') {
            filters.endDate = new Date(endDate);
        }

        if (userId && typeof userId === 'string') {
            filters.userId = userId;
        }

        const pageNum = typeof page === 'string' ? parseInt(page) : Number(page);
        const limitNum = typeof limit === 'string' ? parseInt(limit) : Number(limit);

        const result = await managerOrderService.getAllOrders({
            ...filters,
            page: pageNum,
            limit: limitNum,
            sortBy: sortBy as string,
            sortOrder: sortOrder as 'asc' | 'desc'
        });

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

export const getOrderDetailController = async (req: AuthRequest, res: Response) => {
    try {
        const orderId = req.params.id as string;

        const orderDetail = await managerOrderService.getOrderDetail(orderId);

        res.status(200).json({
            success: true,
            data: orderDetail
        });
    } catch (error: any) {
        res.status(404).json({
            success: false,
            message: error.message
        });
    }
};

export const exportOrdersController = async (req: AuthRequest, res: Response) => {
    try {
        const {
            status,
            startDate,
            endDate,
            userId
        } = req.query;

        const filters: any = {};

        if (status && typeof status === 'string') {
            filters.status = status;
        }

        if (startDate && typeof startDate === 'string') {
            filters.startDate = new Date(startDate);
        }

        if (endDate && typeof endDate === 'string') {
            filters.endDate = new Date(endDate);
        }

        if (userId && typeof userId === 'string') {
            filters.userId = userId;
        }

        const csv = await managerOrderService.exportOrdersToCSV(filters);

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename=orders-${Date.now()}.csv`);
        res.status(200).send(csv);
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getOrderStatsController = async (req: AuthRequest, res: Response) => {
    try {
        const {
            startDate,
            endDate,
            timeRange  // ← Thêm timeRange
        } = req.query;

        const filters: any = {};

        // ✅ Xử lý timeRange trước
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

        // ✅ startDate và endDate từ query sẽ override timeRange nếu có
        if (startDate && typeof startDate === 'string') {
            filters.startDate = new Date(startDate);
        }

        if (endDate && typeof endDate === 'string') {
            filters.endDate = new Date(endDate);
        }

        const stats = await managerOrderService.getOrderStats(filters);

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

export const updateOrderStatusController = async (req: AuthRequest, res: Response) => {
    try {
        const managerId = req.userId as string;
        const orderId = req.params.id as string;
        const { status } = req.body;
        const ipAddress = req.ip;
        const userAgent = req.get('user-agent');

        if (!['pending', 'completed', 'cancelled'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status'
            });
        }

        const order = await managerOrderService.updateOrderStatus(
            managerId,
            orderId,
            status,
            ipAddress,
            userAgent
        );

        res.status(200).json({
            success: true,
            message: 'Order status updated',
            data: order
        });
    } catch (error: any) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};
