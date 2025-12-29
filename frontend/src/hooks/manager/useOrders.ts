import { useState } from "react";
import { OrdersService } from '../../services/manager/OrdersService';

export const useOrders = () => {
    const [orders, setOrders] = useState<any[]>([]);
    const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, pages: 0 });
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchOrders = async (filters: any) => {
        setLoading(true);
        setError(null);
        try {
            const response = await OrdersService.getAll(filters);
            setOrders(response.orders);
            setPagination(response.pagination);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch orders');
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async () => {
        try {
            const data = await OrdersService.getStats();
            setStats(data);
        } catch (err: any) {
            console.error('Failed to fetch stats:', err);
        }
    };

    const getOrderDetail = async (id: string) => {
        setLoading(true);
        setError(null);
        try {
            const result = await OrdersService.getById(id);
            console.log('Order service response:', result);

            if (!result) {
                throw new Error('No data received from server');
            }

            return result;
        } catch (err: any) {
            console.error('getOrderDetail error:', err);
            setError(err.message || 'Failed to fetch order details');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const updateOrderStatus = async (id: string, status: string, reason?: string) => {
        setLoading(true);
        setError(null);
        try {
            return await OrdersService.updateStatus(id, status, reason);
        } catch (err: any) {
            setError(err.message || 'Failed to update order status');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const exportOrders = async (filters: any) => {
        setError(null);
        try {
            await OrdersService.exportCSV(filters);
        } catch (err: any) {
            setError(err.message || 'Failed to export orders');
            throw err;
        }
    };

    return {
        orders,
        pagination,
        stats,
        loading,
        error,
        fetchOrders,
        fetchStats,
        getOrderDetail,
        updateOrderStatus,
        exportOrders
    };
};