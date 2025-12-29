import { useState } from "react";
import { ReviewsService } from '../../services/manager/ReviewsService';

export const useReviews = () => {
    const [reports, setReports] = useState<any[]>([]);
    const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, pages: 0 });
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchReports = async (filters: any) => {
        setLoading(true);
        setError(null);
        try {
            const response = await ReviewsService.getAllReports(filters);
            setReports(response.reports);
            setPagination(response.pagination);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch reports');
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async (filters?: any) => {
        try {
            const data = await ReviewsService.getStats(filters);
            setStats(data);
        } catch (err: any) {
            console.error('Failed to fetch stats:', err);
        }
    };

    const getReportDetail = async (id: string) => {
        setLoading(true);
        setError(null);
        try {
            return await ReviewsService.getReportDetail(id);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch report details');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const updateReportStatus = async (id: string, status: string, action?: string) => {
        setLoading(true);
        setError(null);
        try {
            return await ReviewsService.updateReportStatus(id, status, action);
        } catch (err: any) {
            setError(err.message || 'Failed to update report status');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const deleteReview = async (id: string, reason: string) => {
        setLoading(true);
        setError(null);
        try {
            await ReviewsService.deleteReview(id, reason);
            await fetchReports({ page: pagination.page, limit: pagination.limit });
        } catch (err: any) {
            setError(err.message || 'Failed to delete review');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    return {
        reports,
        pagination,
        stats,
        loading,
        error,
        fetchReports,
        fetchStats,
        getReportDetail,
        updateReportStatus,
        deleteReview
    };
};