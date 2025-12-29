import { useState, useCallback } from "react";
import { CouponsService } from '../../services/manager/CouponsService';

export const useCoupons = () => {
    const [coupons, setCoupons] = useState<any[]>([]);
    const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, pages: 0 });
    const [stats, setStats] = useState<any>({
        totalCoupons: 0,
        activeCoupons: 0,
        inactiveCoupons: 0,
        totalDiscount: 0,
        totalOrders: 0
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchCoupons = useCallback(async (filters: any) => {
        setLoading(true);
        setError(null);
        try {
            const response = await CouponsService.getAll(filters);
            setCoupons(response.coupons || []);
            setPagination(response.pagination || { total: 0, page: 1, limit: 20, pages: 0 });
        } catch (err: any) {
            setError(err.message || 'Failed to fetch coupons');
            setCoupons([]);
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchStats = useCallback(async () => {
        try {
            const data = await CouponsService.getAllStats();
            // Map tên field từ backend sang frontend
            setStats({
                totalCoupons: data.summary?.totalCoupons ?? 0,
                activeCoupons: data.summary?.active ?? 0,  // ← active từ backend
                inactiveCoupons: data.summary?.inactive ?? 0,  // ← inactive từ backend
                totalDiscount: data.summary?.totalDiscount ?? 0,
                totalOrders: data.summary?.totalOrders ?? 0
            });
        } catch (err: any) {
            console.error('Failed to fetch stats:', err);
        }
    }, []);

    const getCoupon = useCallback(async (id: string) => {
        setLoading(true);
        setError(null);
        try {
            return await CouponsService.getById(id);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch coupon');
            throw err;
        } finally {
            setLoading(false);
        }
    }, []);

    const createCoupon = useCallback(async (data: any) => {
        setLoading(true);
        setError(null);
        try {
            return await CouponsService.create(data);
        } catch (err: any) {
            setError(err.message || 'Failed to create coupon');
            throw err;
        } finally {
            setLoading(false);
        }
    }, []);

    const updateCoupon = useCallback(async (id: string, data: any) => {
        setLoading(true);
        setError(null);
        try {
            return await CouponsService.update(id, data);
        } catch (err: any) {
            setError(err.message || 'Failed to update coupon');
            throw err;
        } finally {
            setLoading(false);
        }
    }, []);

    const deleteCoupon = useCallback(async (id: string) => {
        setLoading(true);
        setError(null);
        try {
            await CouponsService.delete(id);
            setCoupons(prev => prev.filter(c => c._id !== id));
        } catch (err: any) {
            setError(err.message || 'Failed to delete coupon');
            throw err;
        } finally {
            setLoading(false);
        }
    }, []);

    const toggleCouponStatus = useCallback(async (id: string) => {
        setError(null);
        try {
            await CouponsService.toggleStatus(id);
        } catch (err: any) {
            setError(err.message || 'Failed to toggle coupon status');
            throw err;
        }
    }, []);

    return {
        coupons,
        pagination,
        stats,
        loading,
        error,
        fetchCoupons,
        fetchStats,
        getCoupon,
        createCoupon,
        updateCoupon,
        deleteCoupon,
        toggleCouponStatus
    };
};