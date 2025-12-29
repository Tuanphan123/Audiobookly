import type { Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as managerCouponService from '../../services/management/managerCouponService';

export const createCouponController = async (req: AuthRequest, res: Response) => {
    try {
        const managerId = req.userId as string;
        const data = req.body;
        const ipAddress = req.ip;
        const userAgent = req.get('user-agent');

        const coupon = await managerCouponService.createCoupon(
            managerId,
            data,
            ipAddress,
            userAgent
        );

        res.status(201).json({
            success: true,
            message: 'Coupon created successfully',
            data: coupon
        });
    } catch (error: any) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

export const getAllCouponsController = async (req: AuthRequest, res: Response) => {
    try {
        const { page = 1, limit = 20, isActive, search, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

        const filters: any = {
            page: typeof page === 'string' ? parseInt(page) : Number(page),
            limit: typeof limit === 'string' ? parseInt(limit) : Number(limit),
            sortBy: sortBy as string,
            sortOrder: sortOrder as 'asc' | 'desc'
        };

        if (isActive !== undefined) {
            filters.isActive = isActive === 'true';
        }

        if (search && typeof search === 'string') {
            filters.search = search;
        }

        const result = await managerCouponService.getAllCoupons(filters);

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

export const getCouponByIdController = async (req: AuthRequest, res: Response) => {
    try {
        const couponId = req.params.id as string;
        const coupon = await managerCouponService.getCouponById(couponId);

        res.status(200).json({
            success: true,
            data: coupon
        });
    } catch (error: any) {
        res.status(404).json({
            success: false,
            message: error.message
        });
    }
};

export const updateCouponController = async (req: AuthRequest, res: Response) => {
    try {
        const managerId = req.userId as string;
        const couponId = req.params.id as string;
        const data = req.body;
        const ipAddress = req.ip;
        const userAgent = req.get('user-agent');

        const coupon = await managerCouponService.updateCoupon(
            managerId,
            couponId,
            data,
            ipAddress,
            userAgent
        );

        res.status(200).json({
            success: true,
            message: 'Coupon updated successfully',
            data: coupon
        });
    } catch (error: any) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

export const deleteCouponController = async (req: AuthRequest, res: Response) => {
    try {
        const managerId = req.userId as string;
        const couponId = req.params.id as string;
        const ipAddress = req.ip;
        const userAgent = req.get('user-agent');

        await managerCouponService.deleteCoupon(
            managerId,
            couponId,
            ipAddress,
            userAgent
        );

        res.status(200).json({
            success: true,
            message: 'Coupon deleted successfully'
        });
    } catch (error: any) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

export const toggleCouponStatusController = async (req: AuthRequest, res: Response) => {
    try {
        const managerId = req.userId as string;
        const couponId = req.params.id as string;
        const ipAddress = req.ip;
        const userAgent = req.get('user-agent');

        const coupon = await managerCouponService.toggleCouponStatus(
            managerId,
            couponId,
            ipAddress,
            userAgent
        );

        res.status(200).json({
            success: true,
            message: 'Coupon status updated',
            data: coupon
        });
    } catch (error: any) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

export const getCouponStatsController = async (req: AuthRequest, res: Response) => {
    try {
        const couponId = req.params.id as string;
        const stats = await managerCouponService.getCouponStats(couponId);

        res.status(200).json({
            success: true,
            data: stats
        });
    } catch (error: any) {
        res.status(404).json({
            success: false,
            message: error.message
        });
    }
};

export const getAllCouponsStatsController = async (req: AuthRequest, res: Response) => {
    try {
        const { startDate, endDate, timeRange } = req.query;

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

        const stats = await managerCouponService.getAllCouponsStats(filters);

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