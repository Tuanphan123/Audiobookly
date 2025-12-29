import { api } from '../api/client';

export const CustomersService = {
    getAll: async (filters?: any) => {
        const response = await api.get('/manager/customers', { params: filters });
        return response.data.data;
    },

    getById: async (id: string) => {
        const response = await api.get(`/manager/customers/${id}`);
        return response.data.data;
    },

    getStats: async () => {
        const response = await api.get('/manager/customers/stats');
        return response.data.data;
    },

    updateStatus: async (id: string, isActive: boolean) => {
        const response = await api.put(`/manager/customers/${id}/status`, { isActive });
        return response.data.data;
    },

    exportCSV: async (filters?: any) => {
        const response = await api.get('/manager/customers/export', {
            params: filters,
            responseType: 'blob'
        });
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `customers-${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        link.remove();
    },

    getCustomerOrders: async (customerId: string) => {
        const response = await api.get('/manager/orders', {
            params: { 
                userId: customerId,
                limit: 100,
                sortBy: 'orderDate',
                sortOrder: 'desc'
            }
        });
        return response.data.data;
    }
};