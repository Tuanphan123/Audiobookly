import AudiobookStats from '../../models/analytics/AudiobookStats';
import UserActivity from '../../models/analytics/UserActivity';

export const trackDemoPlay = async (userId: string, audiobookId: string) => {
    await UserActivity.create({
        userId,
        audiobookId,
        activityType: 'demo_play'
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await AudiobookStats.findOneAndUpdate(
        { audiobookId, date: today },
        { $inc: { demoPlays: 1 } },
        { upsert: true }
    );
};

export const getAudiobookStats = async (filters?: {
    audiobookId?: string;
    startDate?: Date;
    endDate?: Date;
    genre?: string;
    limit?: number;
    skip?: number;
}) => {
    const query: any = {};

    if (filters?.audiobookId) {
        query.audiobookId = filters.audiobookId;
    }

    if (filters?.startDate || filters?.endDate) {
        query.date = {};
        if (filters.startDate) query.date.$gte = filters.startDate;
        if (filters.endDate) query.date.$lte = filters.endDate;
    }

    let statsQuery = AudiobookStats.find(query)
        .populate('audiobookId', 'title author genre coverImage price');

    if (filters?.limit) {
        statsQuery = statsQuery.limit(filters.limit);
    }

    if (filters?.skip) {
        statsQuery = statsQuery.skip(filters.skip);
    }

    let stats = await statsQuery.sort({ date: -1 });

    if (filters?.genre) {
        stats = stats.filter((s: any) => s.audiobookId?.genre === filters.genre);
    }

    return stats;
};

export const getAggregatedStats = async (filters?: {
    startDate?: Date;
    endDate?: Date;
    genre?: string;
    groupBy?: 'day' | 'week' | 'month';
}) => {
    const matchStage: any = {};

    if (filters?.startDate || filters?.endDate) {
        matchStage.date = {};
        if (filters.startDate) matchStage.date.$gte = filters.startDate;
        if (filters.endDate) matchStage.date.$lte = filters.endDate;
    }

    const pipeline: any[] = [
        { $match: matchStage },
        {
            $lookup: {
                from: 'audiobooks',
                localField: 'audiobookId',
                foreignField: '_id',
                as: 'audiobook'
            }
        },
        { $unwind: '$audiobook' }
    ];

    if (filters?.genre) {
        pipeline.push({
            $match: { 'audiobook.genre': filters.genre }
        });
    }

    let groupId: any = '$audiobookId';
    if (filters?.groupBy === 'day') {
        groupId = { $dateToString: { format: '%Y-%m-%d', date: '$date' } };
    } else if (filters?.groupBy === 'week') {
        groupId = { $week: '$date' };
    } else if (filters?.groupBy === 'month') {
        groupId = { $dateToString: { format: '%Y-%m', date: '$date' } };
    }

    pipeline.push({
        $group: {
            _id: groupId,
            totalDemoPlays: { $sum: '$demoPlays' },
            totalPurchases: { $sum: '$purchases' },
            totalRevenue: { $sum: '$revenue' },
            audiobooks: { $addToSet: '$audiobook' }
        }
    });

    pipeline.push({ $sort: { _id: -1 } });

    return await AudiobookStats.aggregate(pipeline);
};

export const getTopAudiobooks = async (filters?: {
    startDate?: Date;
    endDate?: Date;
    genre?: string;
    sortBy?: 'demoPlays' | 'purchases' | 'revenue';
    limit?: number;
}) => {
    const matchStage: any = {};

    if (filters?.startDate || filters?.endDate) {
        matchStage.date = {};
        if (filters.startDate) matchStage.date.$gte = filters.startDate;
        if (filters.endDate) matchStage.date.$lte = filters.endDate;
    }

    const pipeline: any[] = [
        { $match: matchStage },
        {
            $group: {
                _id: '$audiobookId',
                totalDemoPlays: { $sum: '$demoPlays' },
                totalPurchases: { $sum: '$purchases' },
                totalRevenue: { $sum: '$revenue' }
            }
        },
        {
            $lookup: {
                from: 'audiobooks',
                localField: '_id',
                foreignField: '_id',
                as: 'audiobook'
            }
        },
        { $unwind: '$audiobook' }
    ];

    if (filters?.genre) {
        pipeline.push({
            $match: { 'audiobook.genre': filters.genre }
        });
    }

    const sortField = filters?.sortBy || 'purchases';
    const sortStage: any = {};
    sortStage[`total${sortField.charAt(0).toUpperCase() + sortField.slice(1)}`] = -1;
    pipeline.push({ $sort: sortStage });

    if (filters?.limit) {
        pipeline.push({ $limit: filters.limit });
    }

    return await AudiobookStats.aggregate(pipeline);
};