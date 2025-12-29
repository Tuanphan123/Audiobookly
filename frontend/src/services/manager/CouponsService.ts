import { api } from '../api/client';

export const CouponsService = {
    getAll: async (filters?: any) => {
        const params: any = {};
        if (filters?.page) params.page = filters.page;
        if (filters?.limit) params.limit = filters.limit;
        if (filters?.sortBy) params.sortBy = filters.sortBy;
        if (filters?.sortOrder) params.sortOrder = filters.sortOrder;
        if (filters?.isActive !== undefined && filters.isActive !== '') {
            params.isActive = filters.isActive;
        }
        if (filters?.search) params.search = filters.search;
        const response = await api.get('/manager/coupons', { params });
        return response.data.data;
    },

    getById: async (id: string) => {
        const response = await api.get(`/manager/coupons/${id}`);
        return response.data.data;
    },

    create: async (data: any) => {
        const response = await api.post('/manager/coupons', data);
        return response.data.data;
    },

    update: async (id: string, data: any) => {
        const response = await api.put(`/manager/coupons/${id}`, data);
        return response.data.data;
    },

    delete: async (id: string) => {
        const response = await api.delete(`/manager/coupons/${id}`);
        return response.data;
    },

    toggleStatus: async (id: string) => {
        const response = await api.put(`/manager/coupons/${id}/toggle`);
        return response.data.data;
    },

    getStats: async (id: string) => {
        const response = await api.get(`/manager/coupons/${id}/stats`);
        return response.data.data;
    },

    getAllStats: async (filters?: any) => {
        const response = await api.get('/manager/coupons-stats', { params: filters });
        return response.data.data;
    }
};
