import Audiobook from '../../models/content/Audiobook';
import AudiobookSubmission from '../../models/content/AudiobookSubmission';
import Genre from '../../models/content/Genre';
import AdminActivityLog from '../../models/analytics/AdminActivityLog';

export const getPendingSubmissions = async (page: number = 1, limit: number = 20) => {
    const skip = (page - 1) * limit;

    const submissions = await AudiobookSubmission.find({ status: 'pending' })
        .populate('audiobookId')
        .populate('authorId', 'name email')
        .sort({ submittedAt: -1 })
        .skip(skip)
        .limit(limit);

    const total = await AudiobookSubmission.countDocuments({ status: 'pending' });

    return {
        submissions,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        }
    };
};

export const reviewSubmission = async (
    submissionId: string,
    adminId: string,
    status: 'approved' | 'rejected',
    rejectionReason?: string
) => {
    const submission = await AudiobookSubmission.findById(submissionId);

    if (!submission) {
        throw new Error('Submission not found');
    }

    if (submission.status !== 'pending') {
        throw new Error('Submission already reviewed');
    }

    submission.status = status;
    submission.reviewedAt = new Date();
    submission.reviewedBy = adminId as any;
    if (rejectionReason) {
        submission.rejectionReason = rejectionReason;
    }

    await submission.save();

    await AdminActivityLog.create({
        adminId,
        action: 'UPDATE',
        targetType: 'AUDIOBOOK',
        targetId: submission.audiobookId,
        details: {
            metadata: {
                submissionId,
                status,
                rejectionReason
            }
        }
    });

    return submission;
};

export const updateAudiobookContent = async (
    audiobookId: string,
    adminId: string,
    updateData: {
        title?: string;
        description?: string;
        price?: number;
        genre?: string;
        author?: string;
        narrator?: string;
        language?: string;
        publishedDate?: Date;
        publisher?: string;
    }
) => {
    const audiobook = await Audiobook.findById(audiobookId);

    if (!audiobook) {
        throw new Error('Audiobook not found');
    }

    const before = audiobook.toObject();

    Object.assign(audiobook, updateData);
    await audiobook.save();

    await AdminActivityLog.create({
        adminId,
        action: 'UPDATE',
        targetType: 'AUDIOBOOK',
        targetId: audiobookId as any,
        details: {
            before,
            after: audiobook.toObject()
        }
    });

    return audiobook;
};

export const deleteAudiobook = async (
    audiobookId: string,
    adminId: string,
    reason: string
) => {
    const audiobook = await Audiobook.findById(audiobookId);

    if (!audiobook) {
        throw new Error('Audiobook not found');
    }

    await AdminActivityLog.create({
        adminId,
        action: 'DELETE',
        targetType: 'AUDIOBOOK',
        targetId: audiobookId as any,
        details: {
            before: audiobook.toObject(),
            metadata: { reason }
        }
    });

    await Audiobook.findByIdAndDelete(audiobookId);

    return { message: 'Audiobook deleted successfully' };
};

export const getAllGenres = async () => {
    const genres = await Genre.find().sort({ name: 1 });
    return genres;
};

export const createGenre = async (
    adminId: string,
    data: { name: string; description?: string }
) => {
    const slug = data.name.toLowerCase().replace(/\s+/g, '-');

    const existing = await Genre.findOne({ slug });
    if (existing) {
        throw new Error('Genre already exists');
    }

    const genre = await Genre.create({
        name: data.name,
        slug,
        description: data.description
    });

    await AdminActivityLog.create({
        adminId,
        action: 'CREATE',
        targetType: 'AUDIOBOOK',
        details: {
            metadata: { genreId: genre._id, genreName: genre.name }
        }
    });

    return genre;
};

export const updateGenre = async (
    genreId: string,
    adminId: string,
    data: { name?: string; description?: string; isActive?: boolean }
) => {
    const genre = await Genre.findById(genreId);

    if (!genre) {
        throw new Error('Genre not found');
    }

    const before = genre.toObject();

    if (data.name) {
        genre.name = data.name;
        genre.slug = data.name.toLowerCase().replace(/\s+/g, '-');
    }
    if (data.description !== undefined) {
        genre.description = data.description;
    }
    if (data.isActive !== undefined) {
        genre.isActive = data.isActive;
    }

    await genre.save();

    await AdminActivityLog.create({
        adminId,
        action: 'UPDATE',
        targetType: 'AUDIOBOOK',
        details: {
            before,
            after: genre.toObject(),
            metadata: { genreId }
        }
    });

    return genre;
};

export const deleteGenre = async (genreId: string, adminId: string) => {
    const genre = await Genre.findById(genreId);

    if (!genre) {
        throw new Error('Genre not found');
    }

    const audiobookCount = await Audiobook.countDocuments({ genre: genre.name });

    if (audiobookCount > 0) {
        throw new Error(`Cannot delete genre with ${audiobookCount} audiobooks`);
    }

    await AdminActivityLog.create({
        adminId,
        action: 'DELETE',
        targetType: 'AUDIOBOOK',
        details: {
            before: genre.toObject(),
            metadata: { genreId }
        }
    });

    await Genre.findByIdAndDelete(genreId);

    return { message: 'Genre deleted successfully' };
};

export const getAudiobooksForManagement = async (filters: {
    search?: string;
    genre?: string;
    status?: string;
    page?: number;
    limit?: number;
}) => {
    const { search, genre, status, page = 1, limit = 20 } = filters;
    const query: any = {};

    if (search) {
        query.$or = [
            { title: { $regex: search, $options: 'i' } },
            { author: { $regex: search, $options: 'i' } }
        ];
    }

    if (genre) {
        query.genre = genre;
    }

    const skip = (page - 1) * limit;

    const audiobooks = await Audiobook.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

    const total = await Audiobook.countDocuments(query);

    return {
        audiobooks,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        }
    };
};