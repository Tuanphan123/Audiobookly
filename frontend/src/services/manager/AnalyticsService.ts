import { api } from '../api/client';

export const AnalyticsService = {
  getDashboard: async (startDate?: Date, endDate?: Date) => {
    const params: any = {};
    if (startDate) params.startDate = startDate.toISOString();
    if (endDate) params.endDate = endDate.toISOString();
    const response = await api.get('/manager/analytics/dashboard', { params });
    return response.data.data;
  },

  getConversionFunnel: async (startDate?: Date, endDate?: Date, audiobookId?: string) => {
    const params: any = {};
    if (startDate) params.startDate = startDate.toISOString();
    if (endDate) params.endDate = endDate.toISOString();
    if (audiobookId) params.audiobookId = audiobookId;
    const response = await api.get('/manager/analytics/funnel', { params });
    return response.data.data;
  },

  getTopAudiobooks: async (startDate?: Date, endDate?: Date, limit?: number) => {
    const params: any = {};
    if (startDate) params.startDate = startDate.toISOString();
    if (endDate) params.endDate = endDate.toISOString();
    if (limit) params.limit = limit;
    const response = await api.get('/manager/analytics/top-audiobooks', { params });
    return response.data.data;
  },

  getRetentionReport: async (startDate?: Date, cohortDate?: Date) => {
    const params: any = {};
    if (startDate) params.startDate = startDate.toISOString();
    if (cohortDate) params.cohortDate = cohortDate.toISOString();
    const response = await api.get('/manager/analytics/retention', { params });
    return response.data.data;
  },

  getChatbotAnalytics: async (startDate?: Date, endDate?: Date) => {
    const params: any = {};
    if (startDate) params.startDate = startDate.toISOString();
    if (endDate) params.endDate = endDate.toISOString();
    const response = await api.get('/manager/analytics/chatbot', { params });
    return response.data.data;
  }
};