import PageView from '../../models/analytics/PageView';
import ConversionFunnel from '../../models/analytics/ConversionFunnel';
import ChatbotMessage from '../../models/social/ChatbotMessage';
import Order from '../../models/commerce/Order';
import AudiobookStats from '../../models/analytics/AudiobookStats';
import UserActivity from '../../models/analytics/UserActivity';
import { cacheGet, cacheSet } from '../../config/redis';

export const trackPageView = async (data: {
    userId?: string;
    sessionId: string;
    page: string;
    referrer?: string;
    userAgent?: string;
    ipAddress?: string;
}) => {
    await PageView.create(data);
};

export const trackConversionStep = async (data: {
    userId?: string;
    sessionId: string;
    audiobookId: string;
    step: 'view' | 'add_to_cart' | 'checkout' | 'purchase';
    metadata?: any;
}) => {
    await ConversionFunnel.create(data);
};

export const getDashboardAnalytics = async (filters?: {
    startDate?: Date;
    endDate?: Date;
}) => {
    const cacheKey = `dashboard:${filters?.startDate?.toISOString() || 'all'}:${filters?.endDate?.toISOString() || 'all'}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return cached;

    const query: any = {};
    if (filters?.startDate || filters?.endDate) {
        query.createdAt = {};
        if (filters.startDate) query.createdAt.$gte = filters.startDate;
        if (filters.endDate) query.createdAt.$lte = filters.endDate;
    }

    const [pageViews, uniqueVisitors, orders, revenue, audiobookStats] = await Promise.all([
        PageView.countDocuments(query),
        PageView.distinct('sessionId', query).then(sessions => sessions.length),
        Order.countDocuments({ ...query, orderDate: query.createdAt }),
        Order.aggregate([
            { $match: { status: 'completed', orderDate: query.createdAt || { $exists: true } } },
            {
                $lookup: {
                    from: 'orderdetails',
                    localField: '_id',
                    foreignField: 'orderId',
                    as: 'details'
                }
            },
            { $unwind: '$details' },
            {
                $group: {
                    _id: null,
                    total: { $sum: { $multiply: ['$details.price', '$details.quantity'] } }
                }
            }
        ]).then(r => r[0]?.total || 0),
        AudiobookStats.aggregate([
            { $match: query },
            {
                $group: {
                    _id: null,
                    totalDemoPlays: { $sum: '$demoPlays' },
                    totalPurchases: { $sum: '$purchases' },
                    totalRevenue: { $sum: '$revenue' }
                }
            }
        ]).then(r => r[0] || { totalDemoPlays: 0, totalPurchases: 0, totalRevenue: 0 })
    ]);

    const result = {
        pageViews,
        uniqueVisitors,
        orders,
        revenue,
        demoPlays: audiobookStats.totalDemoPlays,
        purchases: audiobookStats.totalPurchases,
        conversionRate: uniqueVisitors > 0 ? (orders / uniqueVisitors * 100).toFixed(2) : 0
    };

    await cacheSet(cacheKey, result, 300);
    return result;
};

export const getConversionFunnel = async (filters?: {
    startDate?: Date;
    endDate?: Date;
    audiobookId?: string;
}) => {
    const cacheKey = `funnel:${filters?.audiobookId || 'all'}:${filters?.startDate?.toISOString() || 'all'}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return cached;

    const query: any = {};
    if (filters?.startDate || filters?.endDate) {
        query.createdAt = {};
        if (filters.startDate) query.createdAt.$gte = filters.startDate;
        if (filters.endDate) query.createdAt.$lte = filters.endDate;
    }
    if (filters?.audiobookId) {
        query.audiobookId = filters.audiobookId;
    }

    const funnel = await ConversionFunnel.aggregate([
        { $match: query },
        {
            $group: {
                _id: '$step',
                count: { $sum: 1 },
                uniqueSessions: { $addToSet: '$sessionId' }
            }
        },
        {
            $project: {
                step: '$_id',
                count: 1,
                uniqueCount: { $size: '$uniqueSessions' }
            }
        }
    ]);

    const steps = ['view', 'add_to_cart', 'checkout', 'purchase'];
    const result = steps.map(step => {
        const data = funnel.find(f => f.step === step);
        return {
            step,
            count: data?.count || 0,
            uniqueCount: data?.uniqueCount || 0
        };
    });

    for (let i = 1; i < result.length; i++) {
        const prev = result[i - 1].uniqueCount;
        const curr = result[i].uniqueCount;
        result[i] = {
            ...result[i],
            conversionRate: prev > 0 ? ((curr / prev) * 100).toFixed(2) : '0',
            dropOffRate: prev > 0 ? (((prev - curr) / prev) * 100).toFixed(2) : '0'
        };
    }

    await cacheSet(cacheKey, result, 300);
    return result;
};

export const getRetentionReport = async (filters?: {
    startDate?: Date;
    cohortDate?: Date;
}) => {
    const cacheKey = `retention:${filters?.cohortDate?.toISOString() || 'all'}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return cached;

    const cohortStart = filters?.cohortDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const cohortEnd = new Date(cohortStart);
    cohortEnd.setDate(cohortEnd.getDate() + 1);

    const cohortUsers = await UserActivity.distinct('userId', {
        createdAt: { $gte: cohortStart, $lt: cohortEnd }
    });

    const day7Start = new Date(cohortStart);
    day7Start.setDate(day7Start.getDate() + 7);
    const day7End = new Date(day7Start);
    day7End.setDate(day7End.getDate() + 1);

    const day30Start = new Date(cohortStart);
    day30Start.setDate(day30Start.getDate() + 30);
    const day30End = new Date(day30Start);
    day30End.setDate(day30End.getDate() + 1);

    const [day7Users, day30Users] = await Promise.all([
        UserActivity.distinct('userId', {
            userId: { $in: cohortUsers },
            createdAt: { $gte: day7Start, $lt: day7End }
        }),
        UserActivity.distinct('userId', {
            userId: { $in: cohortUsers },
            createdAt: { $gte: day30Start, $lt: day30End }
        })
    ]);

    const result = {
        cohortDate: cohortStart,
        totalUsers: cohortUsers.length,
        day7Retention: {
            users: day7Users.length,
            rate: cohortUsers.length > 0 ? ((day7Users.length / cohortUsers.length) * 100).toFixed(2) : '0'
        },
        day30Retention: {
            users: day30Users.length,
            rate: cohortUsers.length > 0 ? ((day30Users.length / cohortUsers.length) * 100).toFixed(2) : '0'
        }
    };

    await cacheSet(cacheKey, result, 600);
    return result;
};

export const getChatbotAnalytics = async (filters?: {
    startDate?: Date;
    endDate?: Date;
}) => {
    const cacheKey = `chatbot:${filters?.startDate?.toISOString() || 'all'}:${filters?.endDate?.toISOString() || 'all'}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return cached;

    const query: any = {};
    if (filters?.startDate || filters?.endDate) {
        query.createdAt = {};
        if (filters.startDate) query.createdAt.$gte = filters.startDate;
        if (filters.endDate) query.createdAt.$lte = filters.endDate;
    }

    const [totalMessages, messageBreakdown, uniqueUsers, dailyStats] = await Promise.all([
        ChatbotMessage.countDocuments(query),
        ChatbotMessage.aggregate([
            { $match: query },
            {
                $group: {
                    _id: '$sender',
                    count: { $sum: 1 }
                }
            }
        ]),
        ChatbotMessage.distinct('userId', query).then(users => users.length),
        ChatbotMessage.aggregate([
            { $match: query },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                    count: { $sum: 1 },
                    uniqueUsers: { $addToSet: '$userId' }
                }
            },
            {
                $project: {
                    date: '$_id',
                    count: 1,
                    uniqueUsers: { $size: '$uniqueUsers' }
                }
            },
            { $sort: { date: 1 } }
        ])
    ]);

    const userMessages = messageBreakdown.find(m => m._id === 'user')?.count || 0;
    const botMessages = messageBreakdown.find(m => m._id === 'bot')?.count || 0;

    const result = {
        totalMessages,
        userMessages,
        botMessages,
        uniqueUsers,
        averageMessagesPerUser: uniqueUsers > 0 ? (totalMessages / uniqueUsers).toFixed(2) : '0',
        interactionRate: totalMessages > 0 ? ((botMessages / totalMessages) * 100).toFixed(2) : '0',
        dailyStats
    };

    await cacheSet(cacheKey, result, 300);
    return result;
};

export const getTopPerformingAudiobooks = async (filters?: {
    startDate?: Date;
    endDate?: Date;
    limit?: number;
}) => {
    const cacheKey = `top-audiobooks:${filters?.startDate?.toISOString() || 'all'}:${filters?.limit || 10}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return cached;

    const query: any = {};
    if (filters?.startDate || filters?.endDate) {
        query.date = {};
        if (filters.startDate) query.date.$gte = filters.startDate;
        if (filters.endDate) query.date.$lte = filters.endDate;
    }

    const result = await AudiobookStats.aggregate([
        { $match: query },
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
        { $unwind: '$audiobook' },
        {
            $project: {
                audiobookId: '$_id',
                title: '$audiobook.title',
                author: '$audiobook.author',
                coverImage: '$audiobook.coverImage',
                totalDemoPlays: 1,
                totalPurchases: 1,
                totalRevenue: 1,
                conversionRate: {
                    $cond: [
                        { $gt: ['$totalDemoPlays', 0] },
                        { $multiply: [{ $divide: ['$totalPurchases', '$totalDemoPlays'] }, 100] },
                        0
                    ]
                }
            }
        },
        { $sort: { totalRevenue: -1 } },
        { $limit: filters?.limit || 10 }
    ]);

    await cacheSet(cacheKey, result, 300);
    return result;
};