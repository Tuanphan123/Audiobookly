import { useState } from "react";
import { AnalyticsService } from "../../services/manager/AnalyticsService";

export const useAnalytics = () => {
    const [dashboardData, setDashboardData] = useState<any>(null);
    const [topAudiobooks, setTopAudiobooks] = useState<any[]>([]);
    const [conversionFunnel, setConversionFunnel] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchDashboard = async (startDate?: Date, endDate?: Date) => {
        setLoading(true);
        setError(null);
        try {
            const data = await AnalyticsService.getDashboard(startDate, endDate);
            setDashboardData(data);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch dashboard data');
        } finally {
            setLoading(false);
        }
    };

    const fetchTopAudiobooks = async (startDate?: Date, endDate?: Date, limit?: number) => {
        try {
            const data = await AnalyticsService.getTopAudiobooks(startDate, endDate, limit);
            setTopAudiobooks(data);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch top audiobooks');
        }
    };

    const fetchConversionFunnel = async (startDate?: Date, endDate?: Date, audiobookId?: string) => {
        try {
            const data = await AnalyticsService.getConversionFunnel(startDate, endDate, audiobookId);
            setConversionFunnel(data);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch conversion funnel');
        }
    };

    return {
        dashboardData,
        topAudiobooks,
        conversionFunnel,
        loading,
        error,
        fetchDashboard,
        fetchTopAudiobooks,
        fetchConversionFunnel
    };
};