import { Response, NextFunction } from 'express';
import { AuthRequest } from './authMiddleware';
import User from '../models/user/User';

export const adminMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const userId = req.userId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized'
            });
        }

        const user = await User.findById(userId);

        if (!user || user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Admin only.'
            });
        }

        next();
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};