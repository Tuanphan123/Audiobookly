import type { Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as userService from '../../services/auth/userService';

export const getProfileController = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.userId as string;
        const user = await userService.getProfile(userId);
        res.status(200).json({ success: true, data: user });
    } catch (error: any) {
        res.status(404).json({ success: false, message: error.message });
    }
};

export const updateProfileController = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.userId as string;
        const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
        const file = req.file;

        const { name, phone, address, dateOfBirth } = req.body;

        let avatarFile: Express.Multer.File | undefined;

        if (file) {
            avatarFile = file;
        } else if (files && files.avatar && files.avatar[0]) {
            avatarFile = files.avatar[0];
        }

        const user = await userService.updateProfile(
            userId,
            { name, phone, address, dateOfBirth },
            avatarFile
        );

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: user
        });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const changePasswordController = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.userId as string;
        const { currentPassword, newPassword } = req.body;

        await userService.changePassword(userId, currentPassword, newPassword);

        res.status(200).json({
            success: true,
            message: 'Password changed successfully'
        });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};