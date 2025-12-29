import { api } from '../api/client';

export const OrdersService = {
    exportCSV: async (filters?: any) => {
        const response = await api.get('/manager/orders/export', {
            params: filters,
            responseType: 'blob'
        });
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `orders-${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        link.remove();
    },

    getStats: async (filters?: any) => {
        const response = await api.get('/manager/orders/stats', { params: filters });
        return response.data.data;
    },

    getAll: async (filters?: any) => {
        const response = await api.get('/manager/orders', { params: filters });
        return response.data.data;
    },

    getById: async (id: string) => {
        const response = await api.get(`/manager/orders/${id}`);
        return response.data.data;
    },

    updateStatus: async (id: string, status: string, reason?: string) => {
        const payload: any = { status };
        if (reason) {
            payload.reason = reason;
            payload.cancelReason = reason;
        }
        const response = await api.put(`/manager/orders/${id}/status`, payload);
        return response.data.data;
    }
};