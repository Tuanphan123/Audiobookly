import { Request, Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as authorService from '../../services/auth/authorService';

// Register as author
export const registerAuthorController = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.userId as string;
        const result = await authorService.registerAuthor(userId);
        
        res.status(201).json({
            success: true,
            message: 'Successfully registered as author',
            data: result
        });
    } catch (error: any) {
        console.error('Register author error:', error);
        res.status(400).json({
            success: false,
            message: error.message || 'Failed to register as author'
        });
    }
};

// Get author profile
export const getAuthorProfileController = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.userId as string;
        const author = await authorService.getAuthorProfile(userId);
        
        res.json({
            success: true,
            data: author
        });
    } catch (error: any) {
        console.error('Get author profile error:', error);
        res.status(400).json({
            success: false,
            message: error.message || 'Failed to get author profile'
        });
    }
};

// Update author profile
export const updateAuthorProfileController = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.userId as string;
        
        // Parse data từ FormData
        const data = {
            bio: req.body.bio,
            phone: req.body.phone,
            location: req.body.location,
            specialization: req.body.specialization,
            yearsOfExperience: req.body.yearsOfExperience ? Number(req.body.yearsOfExperience) : undefined,
            socialLinks: {
                facebook: req.body.facebook,
                twitter: req.body.twitter,
                instagram: req.body.instagram,
                website: req.body.website
            },
            bankAccount: {
                bankName: req.body.bankName,
                accountNumber: req.body.accountNumber,
                accountHolder: req.body.accountHolder
            }
        };

        const author = await authorService.updateAuthorProfile(
            userId,
            data,
            req.file
        );

        // Populate để trả về đầy đủ thông tin
        await author.populate('userId', 'name email avatar');

        res.json({
            success: true,
            message: 'Profile updated successfully',
            data: author
        });
    } catch (error: any) {
        console.error('Update author profile error:', error);
        res.status(400).json({
            success: false,
            message: error.message || 'Failed to update profile'
        });
    }
};

// ✅ THÊM: Upload avatar controller
export const uploadAvatarController = async (req: AuthRequest, res: Response) => {
    try {
        console.log('📤 Upload avatar request:', {
            userId: req.userId,
            hasFile: !!req.file,
            file: req.file ? {
                fieldname: req.file.fieldname,
                originalname: req.file.originalname,
                mimetype: req.file.mimetype,
                size: req.file.size
            } : null
        });

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No file uploaded'
            });
        }

        const userId = req.userId as string;
        const user = await authorService.uploadAvatar(userId, req.file);

        console.log('✅ Avatar uploaded successfully:', user.avatar);

        res.json({
            success: true,
            message: 'Avatar uploaded successfully',
            data: {
                avatar: user.avatar
            }
        });
    } catch (error: any) {
        console.error('❌ Upload avatar error:', error);
        res.status(400).json({
            success: false,
            message: error.message || 'Failed to upload avatar'
        });
    }
};