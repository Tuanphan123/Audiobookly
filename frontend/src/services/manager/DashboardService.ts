import { api } from '../api/client';

export const DashboardService = {
    getOverview: async (timeRange?: string) => {
        const response = await api.get('/manager/dashboard/overview', {
            params: { timeRange }
        });
        return response.data.data;
    },

    getRevenueData: async (timeRange?: string) => {
        const response = await api.get('/manager/dashboard/revenue', {
            params: { timeRange }
        });
        return response.data.data;
    },

    getGenreDistribution: async (timeRange?: string) => {
        const response = await api.get('/manager/dashboard/genres', {
            params: { timeRange }
        });
        return response.data.data;
    },

    getTopAudiobooks: async (timeRange?: string, limit: number = 5) => {
        const response = await api.get('/manager/dashboard/top-audiobooks', {
            params: { timeRange, limit }
        });
        return response.data.data;
    },

    getOrderStatusDistribution: async (timeRange?: string) => {
        const response = await api.get('/manager/dashboard/order-status', {
            params: { timeRange }
        });
        return response.data.data;
    },

    getRecentActivities: async (limit: number = 10) => {
        const response = await api.get('/manager/dashboard/activities', {
            params: { limit }
        });
        return response.data.data;
    }
};