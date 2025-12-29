import type { Response, NextFunction } from 'express';
import { AuthRequest } from './authMiddleware';
import User from '../models/user/User';

export const isAuthor = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized'
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Account is deactivated'
            });
        }

        if (user.role !== 'author') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Author role required.'
            });
        }

        next();
    } catch (error) {
        console.error('Error in isAuthor middleware:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

export const isManager = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized'
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Account is deactivated'
            });
        }

        if (user.role !== 'manager' && user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Manager role required.'
            });
        }

        next();
    } catch (error) {
        console.error('Error in isManager middleware:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

export const isAdmin = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const userId = req.user?.userId;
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
                message: 'Access denied. Admin role required.'
            });
        }

        next();
    } catch (error) {
        console.error('Error in isAdmin middleware:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error' 
        });
    }
};