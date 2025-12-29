import { api } from '../api/client';

export const AuthorsService = {
    getAll: async (filters?: any) => {
        const response = await api.get('/manager/authors', { params: filters });
        return response.data;
    },

    getPending: async () => {
        const response = await api.get('/manager/authors/pending');
        return response.data;
    },

    getById: async (authorId: string) => {
        const response = await api.get(`/manager/authors/${authorId}`);
        return response.data;
    },

    updateStatus: async (authorId: string, approvalData: any) => {
        const response = await api.put(`/manager/authors/${authorId}/status`, approvalData);
        return response.data;
    },

    getPerformance: async (authorId: string, period?: string) => {
        const response = await api.get(`/manager/authors/${authorId}/performance`, {
            params: { period }
        });
        return response.data;
    },

    sendEmail: async (emailData: any) => {
        const response = await api.post('/manager/authors/send-email', emailData);
        return response.data;
    },

    getStats: async () => {
        const response = await api.get('/manager/authors/stats');
        return response.data;
    },

    toggleSuspension: async (authorId: string) => {
        const response = await api.put(`/manager/authors/${authorId}/toggle-suspension`, {});
        return response.data;
    }
};