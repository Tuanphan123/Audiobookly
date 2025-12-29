import User from '../../models/user/User';
import { hashPassword, comparePassword } from '../../utils/bcrypt';
import { isValidPassword } from '../../utils/validation';
import path from 'path';
import fs from 'fs';

/**
 * Get user profile by ID
 */
export const getProfile = async (userId: string) => {
    const user = await User.findById(userId).select('-password');
    if (!user) throw new Error('User not found');
    return user;
};

/**
 * Update user profile
 */
export const updateProfile = async (
    userId: string,
    data: { name?: string; phone?: string; address?: string; dateOfBirth?: string },
    avatarFile?: Express.Multer.File
) => {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    // ✅ Cập nhật thông tin cơ bản
    if (data.name) user.name = data.name;
    if (data.phone) user.phone = data.phone;
    if (data.address) user.address = data.address;
    if (data.dateOfBirth) user.dateOfBirth = new Date(data.dateOfBirth);

    // ✅ Xử lý avatar
    if (avatarFile) {
        // Xóa avatar cũ nếu có
        if (user.avatar && !user.avatar.startsWith('http')) {
            const oldPath = path.join(__dirname, '../../', user.avatar);
            if (fs.existsSync(oldPath)) {
                fs.unlinkSync(oldPath);
            }
        }

        // ✅ Lưu đường dẫn avatar mới
        user.avatar = `/uploads/images/${avatarFile.filename}`;
        console.log('New avatar path:', user.avatar); // Debug
    }

    await user.save();

    // ✅ Return user với avatar đầy đủ
    return {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        dateOfBirth: user.dateOfBirth,
        avatar: user.avatar, // ✅ Đảm bảo trả về avatar
        role: user.role,
        createdAt: user.createdAt
    };
};

/**
 * Change user password
 */
export const changePassword = async (
    userId: string,
    currentPassword: string,
    newPassword: string
) => {
    try {
        // Validate inputs
        if (!currentPassword || !newPassword) {
            throw new Error('Current password and new password are required');
        }

        if (!isValidPassword(newPassword)) {
            throw new Error('New password must be at least 8 characters long');
        }

        if (currentPassword === newPassword) {
            throw new Error('New password must be different from current password');
        }

        // Get user
        const user = await User.findById(userId);
        if (!user) {
            throw new Error('User not found');
        }

        // Verify current password
        const isMatch = await comparePassword(currentPassword, user.password);
        if (!isMatch) {
            throw new Error('Current password is incorrect');
        }

        // Hash and save new password
        user.password = await hashPassword(newPassword);
        await user.save();

        console.log('Password changed successfully for user:', userId);

        return { message: 'Password changed successfully' };

    } catch (error: any) {
        console.error('=== CHANGE PASSWORD ERROR ===');
        console.error('Error:', error.message);
        throw error;
    }
};