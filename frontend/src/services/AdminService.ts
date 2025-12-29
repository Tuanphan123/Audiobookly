import apiClient from '../utils/axios';
import { API_ENDPOINTS } from '../constants/apiEndpoints';

interface GetUsersParams {
    search?: string;
    role?: string;
    isActive?: boolean;
    sortBy?: string;
    sortOrder?: string;
    page?: number;
    limit?: number;
}

class AdminService {
    async getUsers(params: GetUsersParams) {
        const response = await apiClient.get(API_ENDPOINTS.ADMIN.USERS, { params });
        return response.data.data;
    }

    async exportUsers(params: Omit<GetUsersParams, 'page' | 'limit' | 'sortBy' | 'sortOrder'>) {
        const response = await apiClient.get(API_ENDPOINTS.ADMIN.EXPORT_USERS, {
            params,
            responseType: 'blob'
        });
        return response.data;
    }

    async getUserDetail(userId: string) {
        const response = await apiClient.get(`${API_ENDPOINTS.ADMIN.USERS}/${userId}`);
        return response.data.data;
    }

    async impersonateUser(userId: string) {
        const response = await apiClient.post(`${API_ENDPOINTS.ADMIN.USERS}/${userId}/impersonate`);
        return response.data.data;
    }

    async updateUserStatus(userId: string, isActive: boolean, reason?: string) {
        const response = await apiClient.patch(`${API_ENDPOINTS.ADMIN.USERS}/${userId}/status`, {
            isActive,
            reason
        });
        return response.data.data;
    }

    async updateUserRole(userId: string, role: string) {
        const response = await apiClient.patch(`${API_ENDPOINTS.ADMIN.USERS}/${userId}/role`, {
            role
        });
        return response.data.data;
    }
}

export default new AdminService();