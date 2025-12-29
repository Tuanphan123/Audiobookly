import { useState } from "react";
import { ActivityService } from "../../services/manager/ActivityService";

export const useActivityLogs = () => {
    const [logs, setLogs] = useState<any[]>([]);
    const [pagination, setPagination] = useState({ total: 0, limit: 50, skip: 0 });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchLogs = async (filters: any) => {
        setLoading(true);
        setError(null);
        try {
            const response = await ActivityService.getAll(filters);
            setLogs(response.logs);
            setPagination(response.pagination);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch activity logs');
        } finally {
            setLoading(false);
        }
    };

    return { logs, pagination, loading, error, fetchLogs };
};