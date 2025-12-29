import { useState } from "react";
import { CustomersService } from '../../services/manager/CustomersService';

export const useCustomers = () => {
    const [customers, setCustomers] = useState<any[]>([]);
    const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, pages: 0 });
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchCustomers = async (filters: any) => {
        setLoading(true);
        setError(null);
        try {
            const response = await CustomersService.getAll(filters);
            setCustomers(response.customers);
            setPagination(response.pagination);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch customers');
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async () => {
        try {
            const data = await CustomersService.getStats();
            setStats(data);
        } catch (err: any) {
            console.error('Failed to fetch stats:', err);
        }
    };

    const getCustomerDetail = async (id: string) => {
        setLoading(true);
        setError(null);
        try {
            return await CustomersService.getById(id);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch customer details');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const getCustomerOrders = async (customerId: string) => {
        setError(null);
        try {
            return await CustomersService.getCustomerOrders(customerId);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch customer orders');
            throw err;
        }
    };

    const exportCustomers = async (filters: any) => {
        setError(null);
        try {
            await CustomersService.exportCSV(filters);
        } catch (err: any) {
            setError(err.message || 'Failed to export customers');
            throw err;
        }
    };

    const updateCustomerStatus = async (id: string, isActive: boolean) => {
        setLoading(true);
        setError(null);
        try {
            return await CustomersService.updateStatus(id, isActive);
        } catch (err: any) {
            setError(err.message || 'Failed to update customer status');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    return {
        customers,
        pagination,
        stats,
        loading,
        error,
        fetchCustomers,
        fetchStats,
        getCustomerDetail,
        getCustomerOrders,
        exportCustomers,
        updateCustomerStatus
    };
};