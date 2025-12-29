export interface DashboardStats {
    totalRevenue: number;
    revenueChange: number;
    totalOrders: number;
    ordersChange: number;
    totalCustomers: number;
    customersChange: number;
    activeAudiobooks: number;
    audiobooksChange: number;
}

export interface RevenueData {
    date: string;
    revenue: number;
    orders: number;
}

export interface GenreData {
    name: string;
    value: number;
    color: string;
}

export interface TopAudiobook {
    _id: string;
    title: string;
    author: string;
    sales: number;
    revenue: number;
    trend: 'up' | 'down';
    coverImage?: string;
}

export interface OrderStatusDistribution {
    status: string;
    count: number;
    percentage: number;
    color: string;
}

export interface RecentActivity {
    _id: string;
    type: 'order' | 'coupon' | 'audiobook' | 'customer' | 'author';
    user: string;
    action: string;
    item?: string;
    time: string;
    icon: string;
}

export interface DashboardData {
    stats: DashboardStats;
    revenueData: RevenueData[];
    genreData: GenreData[];
    topAudiobooks: TopAudiobook[];
    orderStatusData: OrderStatusDistribution[];
    recentActivities: RecentActivity[];
}