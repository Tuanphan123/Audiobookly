import { useState } from "react";
import { AudiobooksService } from "../../services/manager/AudiobooksService";

export const useAudiobooks = () => {
    const [audiobooks, setAudiobooks] = useState<any[]>([]);
    const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, pages: 0 });
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchAudiobooks = async (filters: any) => {
        setLoading(true);
        setError(null);
        try {
            const response = await AudiobooksService.getAll(filters);
            setAudiobooks(response.audiobooks);
            setPagination(response.pagination);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch audiobooks');
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async () => {
        try {
            const data = await AudiobooksService.getStats();
            setStats(data);
        } catch (err: any) {
            console.error('Failed to fetch stats:', err);
        }
    };

    const getAudiobook = async (id: string) => {
        setLoading(true);
        setError(null);
        try {
            return await AudiobooksService.getById(id);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch audiobook');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const createAudiobook = async (data: FormData) => {
        setLoading(true);
        setError(null);
        try {
            const audiobook = await AudiobooksService.create(data);
            return audiobook;
        } catch (err: any) {
            setError(err.message || 'Failed to create audiobook');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const updateAudiobook = async (id: string, data: FormData) => {
        setLoading(true);
        setError(null);
        try {
            const audiobook = await AudiobooksService.update(id, data);
            return audiobook;
        } catch (err: any) {
            setError(err.message || 'Failed to update audiobook');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const deleteAudiobook = async (id: string) => {
        setLoading(true);
        setError(null);
        try {
            await AudiobooksService.delete(id);
            setAudiobooks(audiobooks.filter(ab => ab._id !== id));
        } catch (err: any) {
            setError(err.message || 'Failed to delete audiobook');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const toggleFeature = async (id: string) => {
        setLoading(true);
        setError(null);
        try {
            const response = await AudiobooksService.toggleFeature?.(id);
            return response;
        } catch (err: any) {
            setError(err.message || 'Failed to toggle feature');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const approveAudiobook = async (id: string, note?: string) => {
        setLoading(true);
        setError(null);
        try {
            return await AudiobooksService.approve(id, note);
        } catch (err: any) {
            setError(err.message || 'Failed to approve audiobook');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const rejectAudiobook = async (id: string, reason: string) => {
        setLoading(true);
        setError(null);
        try {
            return await AudiobooksService.reject(id, reason);
        } catch (err: any) {
            setError(err.message || 'Failed to reject audiobook');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    return {
        audiobooks,
        pagination,
        stats,
        loading,
        error,
        fetchAudiobooks,
        fetchStats,
        getAudiobook,
        createAudiobook,
        updateAudiobook,
        deleteAudiobook,
        toggleFeature,
        approveAudiobook,
        rejectAudiobook
    };
};
