// services/manager/AudiobooksService.ts
import apiClient from '../../utils/axios';

export const AudiobooksService = {
  // ✅ Get all audiobooks for manager (với status filter)
  getAll: async (filters: any) => {
    try {
      console.log('📡 Fetching audiobooks with filters:', filters);
      
      const response = await apiClient.get('/manager/audiobooks', {
        params: filters
      });
      
      console.log('✅ Audiobooks fetched:', response.data);
      
      return response.data.data;
    } catch (error: any) {
      console.error('❌ Failed to fetch audiobooks:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch audiobooks');
    }
  },

  // ✅ Get audiobook stats
  getStats: async () => {
    try {
      const response = await apiClient.get('/manager/audiobooks/stats');
      return response.data.data;
    } catch (error: any) {
      console.error('❌ Failed to fetch stats:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch stats');
    }
  },

  // Get audiobook by ID
  getById: async (id: string) => {
    try {
      const response = await apiClient.get(`/audiobooks/${id}`);
      return response.data.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to fetch audiobook');
    }
  },

  // Create audiobook
  create: async (data: FormData) => {
    try {
      const response = await apiClient.post('/manager/audiobooks', data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to create audiobook');
    }
  },

  // Update audiobook
  update: async (id: string, data: FormData) => {
    try {
      const response = await apiClient.put(`/manager/audiobooks/${id}`, data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to update audiobook');
    }
  },

  // Delete audiobook
  delete: async (id: string) => {
    try {
      const response = await apiClient.delete(`/manager/audiobooks/${id}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to delete audiobook');
    }
  },

  // Toggle feature (nếu có)
  toggleFeature: async (id: string) => {
    try {
      const response = await apiClient.patch(`/manager/audiobooks/${id}/toggle-feature`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Failed to toggle feature');
    }
  },

  // ✅ Approve audiobook
  approve: async (id: string, note?: string) => {
    try {
      console.log('✅ Approving audiobook:', { id, note });
      
      const response = await apiClient.patch(`/manager/audiobooks/${id}/approve`, {
        note: note || ''
      });
      
      console.log('✅ Approved successfully:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('❌ Failed to approve:', error);
      console.error('Response:', error.response?.data);
      throw new Error(error.response?.data?.message || 'Failed to approve audiobook');
    }
  },

  // ✅ Reject audiobook
  reject: async (id: string, reason: string) => {
    try {
      console.log('❌ Rejecting audiobook:', { id, reason });
      
      if (!reason || !reason.trim()) {
        throw new Error('Rejection reason is required');
      }
      
      const response = await apiClient.patch(`/manager/audiobooks/${id}/reject`, {
        reason: reason.trim()
      });
      
      console.log('✅ Rejected successfully:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('❌ Failed to reject:', error);
      console.error('Response:', error.response?.data);
      throw new Error(error.response?.data?.message || 'Failed to reject audiobook');
    }
  }
};