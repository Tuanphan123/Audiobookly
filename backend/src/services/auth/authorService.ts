import User from '../../models/user/User';
import Author from '../../models/user/Author';
import { StorageFactory } from '../../storage/StorageFactory';

const storage = StorageFactory.getAdapter();

export const registerAuthor = async (userId: string) => {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    const existingAuthor = await Author.findOne({ userId });
    if (existingAuthor) throw new Error('Already registered as author');

    user.role = 'author';
    await user.save();

    const author = await Author.create({ userId });
    return {
        author,
        user: {
            userId: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role
        }
    };
};

export const getAuthorProfile = async (userId: string) => {
    const author = await Author.findOne({ userId }).populate('userId', 'name email avatar');
    if (!author) throw new Error('Author profile not found');
    return author;
};

export const updateAuthorProfile = async (
    userId: string,
    data: {
        bio?: string;
        phone?: string;
        location?: string;
        specialization?: string;
        yearsOfExperience?: number;
        socialLinks?: {
            facebook?: string;
            twitter?: string;
            instagram?: string;
            website?: string;
        };
        bankAccount?: {
            bankName?: string;
            accountNumber?: string;
            accountHolder?: string;
        };
    },
    profileImageFile?: Express.Multer.File
) => {
    console.log('🔧 Update author profile - Input data:', {
        userId,
        bio: data.bio?.substring(0, 50) + '...',
        phone: data.phone,
        location: data.location,
        specialization: data.specialization,
        yearsOfExperience: data.yearsOfExperience,
        hasSocialLinks: !!data.socialLinks,
        hasBankAccount: !!data.bankAccount,
        hasFile: !!profileImageFile
    });

    const author = await Author.findOne({ userId });
    if (!author) throw new Error('Author profile not found');

    // ✅ Bio validation
    if (data.bio !== undefined) {
        if (data.bio.length > 2000) {
            throw new Error('Bio must not exceed 2000 characters');
        }
        author.bio = data.bio;
        console.log('✅ Bio updated:', data.bio.length, 'chars');
    }

    // ✅ Xử lý các field mới - LƯU CẢ CHUỖI RỖNG
    if (data.phone !== undefined) {
        author.phone = data.phone || '';
        console.log('✅ Phone updated:', author.phone);
    }
    
    if (data.location !== undefined) {
        author.location = data.location || '';
        console.log('✅ Location updated:', author.location);
    }
    
    if (data.specialization !== undefined) {
        author.specialization = data.specialization || '';
        console.log('✅ Specialization updated:', author.specialization);
    }
    
    if (data.yearsOfExperience !== undefined) {
        const years = Number(data.yearsOfExperience);
        if (isNaN(years) || years < 0 || years > 99) {
            throw new Error('Years of experience must be between 0 and 99');
        }
        author.yearsOfExperience = years;
        console.log('✅ Years of experience updated:', years);
    }

    // ✅ Social links - CẬP NHẬT TOÀN BỘ, KHÔNG MERGE
    if (data.socialLinks !== undefined) {
        author.socialLinks = {
            facebook: data.socialLinks.facebook || '',
            twitter: data.socialLinks.twitter || '',
            instagram: data.socialLinks.instagram || '',
            website: data.socialLinks.website || ''
        };
        console.log('✅ Social links updated:', author.socialLinks);
    }

    // ✅ Bank account - CẬP NHẬT TOÀN BỘ, KHÔNG MERGE
    if (data.bankAccount !== undefined) {
        author.bankAccount = {
            bankName: data.bankAccount.bankName || '',
            accountNumber: data.bankAccount.accountNumber || '',
            accountHolder: data.bankAccount.accountHolder || ''
        };
        console.log('✅ Bank account updated:', {
            hasBankName: !!author.bankAccount.bankName,
            hasAccountNumber: !!author.bankAccount.accountNumber,
            hasAccountHolder: !!author.bankAccount.accountHolder
        });
    }

    // ✅ Profile image upload
    if (profileImageFile) {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
        if (!allowedTypes.includes(profileImageFile.mimetype)) {
            throw new Error('Invalid image format. Only JPEG, PNG, JPG, WEBP allowed');
        }

        const maxSize = 5 * 1024 * 1024;
        if (profileImageFile.size > maxSize) {
            throw new Error('Image size must not exceed 5MB');
        }

        if (author.profileImage) {
            try {
                await storage.delete(author.profileImage);
                console.log('🗑️ Deleted old profile image');
            } catch (error) {
                console.error('Failed to delete old profile image:', error);
            }
        }

        const relativePath = `images/${profileImageFile.filename}`;
        author.profileImage = await storage.upload(profileImageFile, relativePath);
        console.log('✅ Profile image uploaded:', author.profileImage);
    }

    // ✅ LƯU VÀO DATABASE
    await author.save();
    
    console.log('💾 Author profile saved to DB:', {
        _id: author._id,
        userId: author.userId,
        hasBio: !!author.bio,
        hasPhone: !!author.phone,
        hasLocation: !!author.location,
        hasSpecialization: !!author.specialization,
        yearsOfExperience: author.yearsOfExperience,
        socialLinks: author.socialLinks,
        bankAccount: author.bankAccount
    });

    return author;
};

// ✅ Upload avatar function
export const uploadAvatar = async (
    userId: string,
    avatarFile: Express.Multer.File
) => {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    // Validate file
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
    if (!allowedTypes.includes(avatarFile.mimetype)) {
        throw new Error('Invalid image format. Only JPEG, PNG, JPG, WEBP allowed');
    }

    const maxSize = 5 * 1024 * 1024;
    if (avatarFile.size > maxSize) {
        throw new Error('Image size must not exceed 5MB');
    }

    // Delete old avatar if exists
    if (user.avatar) {
        try {
            await storage.delete(user.avatar);
        } catch (error) {
            console.error('Failed to delete old avatar:', error);
        }
    }

    // Upload new avatar
    const relativePath = `images/${avatarFile.filename}`;
    user.avatar = await storage.upload(avatarFile, relativePath);
    await user.save();

    return user;
};