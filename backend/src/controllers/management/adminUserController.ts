import type { Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as adminService from '../../services/management/adminService';

export const getUsersController = async (req: AuthRequest, res: Response) => {
    try {
        const { search, role, isActive, sortBy, sortOrder, page, limit } = req.query;

        const params: any = {
            page: parseInt(page as string) || 1,
            limit: parseInt(limit as string) || 10
        };

        if (search) params.search = search as string;
        if (role) params.role = role as string;
        if (isActive !== undefined && isActive !== '') {
            params.isActive = isActive === 'true';
        }
        if (sortBy) params.sortBy = sortBy as string;
        if (sortOrder) params.sortOrder = sortOrder as string;

        const result = await adminService.getUsers(params);

        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const exportUsersController = async (req: AuthRequest, res: Response) => {
    try {
        const { search, role, isActive } = req.query;

        const params: any = {};

        if (search) params.search = search as string;
        if (role) params.role = role as string;
        if (isActive !== undefined && isActive !== '') {
            params.isActive = isActive === 'true';
        }

        const csvData = await adminService.exportUsers(params);

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=users.csv');
        res.status(200).send(csvData);
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};
export const getUserDetailController = async (req: AuthRequest, res: Response) => {
    try {
        const { userId } = req.params;

        if (!userId) {
            return res.status(400).json({ success: false, message: 'User ID is required' });
        }

        const result = await adminService.getUserDetail(userId);
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const impersonateUserController = async (req: AuthRequest, res: Response) => {
    try {
        const adminId = req.userId as string;
        const { userId } = req.params;

        if (!userId) {
            return res.status(400).json({ success: false, message: 'User ID is required' });
        }

        const result = await adminService.generateImpersonationToken(adminId, userId);

        res.status(200).json({
            success: true,
            message: 'Impersonation token generated',
            data: result
        });
    } catch (error: any) {
        res.status(403).json({ success: false, message: error.message });
    }
};

export const updateUserStatusController = async (req: AuthRequest, res: Response) => {
    try {
        const { userId } = req.params;
        const { isActive, reason } = req.body;

        if (!userId) {
            return res.status(400).json({ success: false, message: 'User ID is required' });
        }

        if (isActive === undefined) {
            return res.status(400).json({ success: false, message: 'isActive field is required' });
        }

        const result = await adminService.updateUserStatus(userId, isActive, reason);
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const updateUserRoleController = async (req: AuthRequest, res: Response) => {
    try {
        const adminId = req.userId as string;
        const { userId } = req.params;
        const { role } = req.body;

        if (!userId) {
            return res.status(400).json({ success: false, message: 'User ID is required' });
        }

        if (!role || !['user', 'manager', 'admin'].includes(role)) {
            return res.status(400).json({ success: false, message: 'Invalid role' });
        }

        const result = await adminService.updateUserRole(adminId, userId, role);
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(403).json({ success: false, message: error.message });
    }
};