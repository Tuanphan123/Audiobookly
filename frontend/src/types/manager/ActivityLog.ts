export interface ActivityLog {
    _id: string;
    adminId: {
        name: string;
        email: string;
    };
    action: string;
    targetType: string;
    targetId?: string;
    details: {
        metadata?: any;
    };
    createdAt: string;
}

export interface ActivityLogFiltersProps {
    filters: {
        action: string;
        targetType: string;
        startDate: string;
        endDate: string;
    };
    onChange: (filters: any) => void;
}

export interface ActivityLogTableProps {
    logs: ActivityLog[];
    loading: boolean;
    hasMore: boolean;
    onLoadMore: () => void;
}