import { api } from '../api/client';

export const ActivityService = {
    getAll: async (filters?: any) => {
        const response = await api.get('/manager/logs', { params: filters });
        return response.data.data;
    },

    getMyLogs: async (filters?: any) => {
        const response = await api.get('/manager/logs/me', { params: filters });
        return response.data.data;
    }
};