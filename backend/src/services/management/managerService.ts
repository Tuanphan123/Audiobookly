import Audiobook from '../../models/content/Audiobook';
import AdminActivityLog from '../../models/analytics/AdminActivityLog';
import { StorageFactory } from '../../storage/StorageFactory';

const storage = StorageFactory.getAdapter();

// Constants
const ALLOWED_AUDIO_FORMATS = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/m4a'];
const ALLOWED_IMAGE_FORMATS = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
const MAX_AUDIO_SIZE = 500 * 1024 * 1024; // 500MB
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_CHUNK_SIZE = 10 * 1024 * 1024; // 10MB

interface ValidationResult {
    valid: boolean;
    errors: string[];
}

// Validation Functions
export const validateAudiobookData = (data: any, isUpdate: boolean = false): ValidationResult => {
    const errors: string[] = [];

    // Title validation
    if (!isUpdate || data.title !== undefined) {
        if (!data.title || typeof data.title !== 'string' || data.title.trim().length === 0) {
            errors.push('Title is required');
        } else if (data.title.length > 255) {
            errors.push('Title must not exceed 255 characters');
        }
    }

    // Description validation
    if (!isUpdate || data.description !== undefined) {
        if (!data.description || typeof data.description !== 'string' || data.description.trim().length === 0) {
            errors.push('Description is required');
        } else if (data.description.length > 5000) {
            errors.push('Description must not exceed 5000 characters');
        }
    }

    // Author validation
    if (!isUpdate || data.author !== undefined) {
        if (!data.author || typeof data.author !== 'string' || data.author.trim().length === 0) {
            errors.push('Author is required');
        } else if (data.author.length > 255) {
            errors.push('Author must not exceed 255 characters');
        }
    }

    // Price validation
    if (!isUpdate || data.price !== undefined) {
        if (data.price === undefined || data.price === null) {
            errors.push('Price is required');
        } else {
            const price = Number(data.price);
            if (isNaN(price) || price < 0) {
                errors.push('Price must be a non-negative number');
            } else if (price > 10000000) {
                errors.push('Price is too high');
            }
        }
    }

    // Genre validation
    if (!isUpdate || data.genre !== undefined) {
        if (!data.genre || typeof data.genre !== 'string' || data.genre.trim().length === 0) {
            errors.push('Genre is required');
        } else if (data.genre.length > 50) {
            errors.push('Genre must not exceed 50 characters');
        }
    }

    // Language validation
    if (!isUpdate || data.language !== undefined) {
        if (!data.language || typeof data.language !== 'string' || data.language.trim().length === 0) {
            errors.push('Language is required');
        } else if (data.language.length > 50) {
            errors.push('Language must not exceed 50 characters');
        }
    }

    // Optional fields validation
    if (data.narrator && data.narrator.length > 255) {
        errors.push('Narrator must not exceed 255 characters');
    }

    if (data.publisher && data.publisher.length > 255) {
        errors.push('Publisher must not exceed 255 characters');
    }

    if (data.duration !== undefined && data.duration !== null) {
        const duration = Number(data.duration);
        if (isNaN(duration) || duration < 0) {
            errors.push('Duration must be a non-negative number');
        }
    }

    if (data.rating !== undefined && data.rating !== null) {
        const rating = Number(data.rating);
        if (isNaN(rating) || rating < 0 || rating > 5) {
            errors.push('Rating must be between 0 and 5');
        }
    }

    if (data.publishedDate) {
        const date = new Date(data.publishedDate);
        if (isNaN(date.getTime())) {
            errors.push('Invalid published date format');
        }
    }

    return {
        valid: errors.length === 0,
        errors
    };
};

export const validateAudioFile = (file: Express.Multer.File): ValidationResult => {
    const errors: string[] = [];

    if (!file) {
        errors.push('Audio file is required');
        return { valid: false, errors };
    }

    // Check mimetype
    if (!ALLOWED_AUDIO_FORMATS.includes(file.mimetype) &&
        file.mimetype !== 'application/octet-stream') {
        errors.push(`Invalid audio format. Allowed: MP3, WAV, OGG, M4A`);
    }

    // Check file size
    if (file.size > MAX_AUDIO_SIZE) {
        errors.push(`Audio file too large. Max size: ${MAX_AUDIO_SIZE / 1024 / 1024}MB`);
    }

    // Check file extension
    const allowedExtensions = ['.mp3', '.wav', '.ogg', '.m4a'];
    const fileExt = file.originalname.toLowerCase().match(/\.[^.]+$/)?.[0];
    if (fileExt && !allowedExtensions.includes(fileExt)) {
        errors.push('Invalid audio file extension');
    }

    return {
        valid: errors.length === 0,
        errors
    };
};

export const validateImageFile = (file: Express.Multer.File): ValidationResult => {
    const errors: string[] = [];

    if (!file) {
        errors.push('Cover image is required');
        return { valid: false, errors };
    }

    // Check mimetype
    if (!ALLOWED_IMAGE_FORMATS.includes(file.mimetype)) {
        errors.push(`Invalid image format. Allowed: JPEG, PNG, JPG, WEBP`);
    }

    // Check file size
    if (file.size > MAX_IMAGE_SIZE) {
        errors.push(`Image too large. Max size: ${MAX_IMAGE_SIZE / 1024 / 1024}MB`);
    }

    // Check file extension
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
    const fileExt = file.originalname.toLowerCase().match(/\.[^.]+$/)?.[0];
    if (fileExt && !allowedExtensions.includes(fileExt)) {
        errors.push('Invalid image file extension');
    }

    return {
        valid: errors.length === 0,
        errors
    };
};

export const validateChunk = (file: Express.Multer.File): ValidationResult => {
    const errors: string[] = [];

    if (!file) {
        errors.push('Chunk file is required');
        return { valid: false, errors };
    }

    if (file.size > MAX_CHUNK_SIZE) {
        errors.push(`Chunk too large. Max size: ${MAX_CHUNK_SIZE / 1024 / 1024}MB`);
    }

    return {
        valid: errors.length === 0,
        errors
    };
};

// CRUD Operations with Logging
export const createAudiobookWithValidation = async (
    managerId: string,
    data: any,
    files?: any,
    ipAddress?: string,
    userAgent?: string
) => {
    // Validate metadata
    const dataValidation = validateAudiobookData(data);
    if (!dataValidation.valid) {
        throw new Error(`Validation failed: ${dataValidation.errors.join(', ')}`);
    }

    // Handle cover image
    if (files?.coverImage?.[0]) {
        const imageValidation = validateImageFile(files.coverImage[0]);
        if (!imageValidation.valid) {
            throw new Error(`Image validation failed: ${imageValidation.errors.join(', ')}`);
        }
        data.coverImage = await storage.upload(
            files.coverImage[0],
            `images/${files.coverImage[0].filename}`
        );
    } else {
        throw new Error('Cover image is required');
    }

    // Handle demo audio (optional)
    if (files?.demoAudio?.[0]) {
        const audioValidation = validateAudioFile(files.demoAudio[0]);
        if (!audioValidation.valid) {
            throw new Error(`Demo audio validation failed: ${audioValidation.errors.join(', ')}`);
        }
        data.demoAudioUrl = await storage.upload(
            files.demoAudio[0],
            `audio/${files.demoAudio[0].filename}`
        );
    }

    // Handle full audio
    if (files?.fullAudio?.[0]) {
        const audioValidation = validateAudioFile(files.fullAudio[0]);
        if (!audioValidation.valid) {
            throw new Error(`Full audio validation failed: ${audioValidation.errors.join(', ')}`);
        }
        data.fullAudioUrl = await storage.upload(
            files.fullAudio[0],
            `audio/${files.fullAudio[0].filename}`
        );
    } else {
        throw new Error('Full audio is required');
    }

    // Create audiobook
    const audiobook = await Audiobook.create(data);

    // Log activity
    await AdminActivityLog.create({
        adminId: managerId,
        action: 'CREATE',
        targetType: 'AUDIOBOOK',
        targetId: audiobook._id,
        details: {
            after: audiobook.toObject(),
            metadata: {
                hasDemo: !!data.demoAudioUrl,
                isFree: data.isFree || false,
                filesUploaded: {
                    coverImage: !!files?.coverImage?.[0],
                    demoAudio: !!files?.demoAudio?.[0],
                    fullAudio: !!files?.fullAudio?.[0]
                }
            }
        },
        ipAddress,
        userAgent
    });

    return audiobook;
};

export const updateAudiobookWithValidation = async (
    managerId: string,
    id: string,
    data: any,
    files?: any,
    ipAddress?: string,
    userAgent?: string
) => {
    const existingAudiobook = await Audiobook.findById(id);
    if (!existingAudiobook) {
        throw new Error('Audiobook not found');
    }

    const originalData = existingAudiobook.toObject();

    // Validate updated data
    const dataValidation = validateAudiobookData(data, true);
    if (!dataValidation.valid) {
        throw new Error(`Validation failed: ${dataValidation.errors.join(', ')}`);
    }

    const filesChanged: string[] = [];

    // Handle cover image update
    if (files?.coverImage?.[0]) {
        const imageValidation = validateImageFile(files.coverImage[0]);
        if (!imageValidation.valid) {
            throw new Error(`Image validation failed: ${imageValidation.errors.join(', ')}`);
        }

        if (existingAudiobook.coverImage) {
            await storage.delete(existingAudiobook.coverImage).catch(() => { });
        }

        data.coverImage = await storage.upload(
            files.coverImage[0],
            `images/${files.coverImage[0].filename}`
        );
        filesChanged.push('coverImage');
    }

    // Handle demo audio update
    if (files?.demoAudio?.[0]) {
        const audioValidation = validateAudioFile(files.demoAudio[0]);
        if (!audioValidation.valid) {
            throw new Error(`Demo audio validation failed: ${audioValidation.errors.join(', ')}`);
        }

        if (existingAudiobook.demoAudioUrl) {
            await storage.delete(existingAudiobook.demoAudioUrl).catch(() => { });
        }

        data.demoAudioUrl = await storage.upload(
            files.demoAudio[0],
            `audio/${files.demoAudio[0].filename}`
        );
        filesChanged.push('demoAudio');
    }

    // Handle full audio update
    if (files?.fullAudio?.[0]) {
        const audioValidation = validateAudioFile(files.fullAudio[0]);
        if (!audioValidation.valid) {
            throw new Error(`Full audio validation failed: ${audioValidation.errors.join(', ')}`);
        }

        if (existingAudiobook.fullAudioUrl) {
            await storage.delete(existingAudiobook.fullAudioUrl).catch(() => { });
        }

        data.fullAudioUrl = await storage.upload(
            files.fullAudio[0],
            `audio/${files.fullAudio[0].filename}`
        );
        filesChanged.push('fullAudio');
    }

    const updatedAudiobook = await Audiobook.findByIdAndUpdate(id, data, { new: true });

    // Log activity
    await AdminActivityLog.create({
        adminId: managerId,
        action: 'UPDATE',
        targetType: 'AUDIOBOOK',
        targetId: updatedAudiobook!._id,
        details: {
            before: originalData,
            after: updatedAudiobook!.toObject(),
            metadata: {
                fieldsChanged: Object.keys(data),
                filesChanged
            }
        },
        ipAddress,
        userAgent
    });

    return updatedAudiobook;
};

export const deleteAudiobookWithValidation = async (
    managerId: string,
    id: string,
    ipAddress?: string,
    userAgent?: string
) => {
    const audiobook = await Audiobook.findById(id);
    if (!audiobook) {
        throw new Error('Audiobook not found');
    }

    const audiobookData = audiobook.toObject();

    // Delete files
    const deletionResults = {
        coverImage: false,
        demoAudio: false,
        fullAudio: false
    };

    if (audiobook.coverImage) {
        try {
            await storage.delete(audiobook.coverImage);
            deletionResults.coverImage = true;
        } catch (error) {
            console.error('Failed to delete cover image:', error);
        }
    }

    if (audiobook.demoAudioUrl) {
        try {
            await storage.delete(audiobook.demoAudioUrl);
            deletionResults.demoAudio = true;
        } catch (error) {
            console.error('Failed to delete demo audio:', error);
        }
    }

    if (audiobook.fullAudioUrl) {
        try {
            await storage.delete(audiobook.fullAudioUrl);
            deletionResults.fullAudio = true;
        } catch (error) {
            console.error('Failed to delete full audio:', error);
        }
    }

    await Audiobook.findByIdAndDelete(id);

    // Log activity
    await AdminActivityLog.create({
        adminId: managerId,
        action: 'DELETE',
        targetType: 'AUDIOBOOK',
        targetId: audiobook._id,
        details: {
            before: audiobookData,
            metadata: {
                deletedAt: new Date(),
                filesDeleted: deletionResults
            }
        },
        ipAddress,
        userAgent
    });
};

export const getActivityLogs = async (filters?: {
    adminId?: string;
    action?: string;
    targetType?: string;
    targetId?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    skip?: number;
}) => {
    const query: any = {};

    if (filters?.adminId) query.adminId = filters.adminId;
    if (filters?.action) query.action = filters.action;
    if (filters?.targetType) query.targetType = filters.targetType;
    if (filters?.targetId) query.targetId = filters.targetId;

    if (filters?.startDate || filters?.endDate) {
        query.createdAt = {};
        if (filters.startDate) query.createdAt.$gte = filters.startDate;
        if (filters.endDate) query.createdAt.$lte = filters.endDate;
    }

    const logs = await AdminActivityLog.find(query)
        .populate('adminId', 'name email role')
        .sort({ createdAt: -1 })
        .limit(filters?.limit || 50)
        .skip(filters?.skip || 0);

    const total = await AdminActivityLog.countDocuments(query);

    return {
        logs,
        pagination: {
            total,
            limit: filters?.limit || 50,
            skip: filters?.skip || 0
        }
    };
};

export const getAudiobookStats = async () => {
    const total = await Audiobook.countDocuments();
    const free = await Audiobook.countDocuments({ isFree: true });
    const paid = await Audiobook.countDocuments({ isFree: false });

    const genreStats = await Audiobook.aggregate([
        { $group: { _id: '$genre', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
    ]);

    const avgPrice = await Audiobook.aggregate([
        { $match: { isFree: false } },
        { $group: { _id: null, avgPrice: { $avg: '$price' } } }
    ]);

    return {
        total,
        free,
        paid,
        genreStats,
        avgPrice: avgPrice[0]?.avgPrice || 0
    };
};