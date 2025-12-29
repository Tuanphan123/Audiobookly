export interface DashboardStatsProps {
    data: {
        pageViews: number;
        uniqueVisitors: number;
        orders: number;
        revenue: number;
        demoPlays: number;
        purchases: number;
        conversionRate: string;
    };
}

export interface FunnelStep {
    step: string;
    count: number;
    uniqueCount: number;
    conversionRate?: string;
    dropOffRate?: string;
}

export interface Audiobook {
    _id: string;
    title: string;
    author: string;
    coverImage: string;
    totalDemoPlays: number;
    totalPurchases: number;
    totalRevenue: number;
    conversionRate: number;
}