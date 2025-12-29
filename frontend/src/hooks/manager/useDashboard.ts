import { useState, useCallback } from 'react';
import { DashboardService } from '../../services/manager/DashboardService';
import { DashboardData } from '../../types/manager/Dashboard';

export const useDashboard = () => {
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchDashboardData = useCallback(async (timeRange?: string) => {
        setLoading(true);
        setError(null);
        try {
            const [overview, revenueData, genreData, topAudiobooks, orderStatusData, recentActivities] = await Promise.all([
                DashboardService.getOverview(timeRange),
                DashboardService.getRevenueData(timeRange),
                DashboardService.getGenreDistribution(timeRange),
                DashboardService.getTopAudiobooks(timeRange, 5),
                DashboardService.getOrderStatusDistribution(timeRange),
                DashboardService.getRecentActivities(10)
            ]);

            setData({
                stats: overview,
                revenueData,
                genreData,
                topAudiobooks,
                orderStatusData,
                recentActivities
            });
        } catch (err: any) {
            setError(err.message || 'Failed to fetch dashboard data');
        } finally {
            setLoading(false);
        }
    }, []);

    return {
        data,
        loading,
        error,
        fetchDashboardData
    };
};