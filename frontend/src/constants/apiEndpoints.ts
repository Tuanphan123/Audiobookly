const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: `${API_URL}/auth/login`,
    REGISTER: `${API_URL}/auth/register`,
    LOGOUT: `${API_URL}/auth/logout`,
    REFRESH: `${API_URL}/auth/refresh`,
    FORGOT_PASSWORD: `${API_URL}/auth/forgot-password`,
    RESET_PASSWORD: `${API_URL}/auth/reset-password`
  },
  USERS: {
    PROFILE: `${API_URL}/users/profile`,
    UPDATE_PROFILE: `${API_URL}/users/profile`,
    CHANGE_PASSWORD: `${API_URL}/users/password`
  },
  ADMIN: {
    USERS: '/admin/users',
    EXPORT_USERS: '/admin/users/export',
    USER_DETAIL: (userId: string) => `/admin/users/${userId}`,
    IMPERSONATE: (userId: string) => `/admin/users/${userId}/impersonate`,
    AUDIOBOOKS: '/admin/audiobooks',
    GENRES: '/admin/genres'
  },
  AUTHOR: {
    REGISTER: `${API_URL}/author/register`,
    PROFILE: `${API_URL}/author/profile`,
    UPDATE_PROFILE: `${API_URL}/author/profile`,
    UPLOAD_AVATAR: `${API_URL}/author/avatar`  // ✅ THÊM endpoint avatar
  }
};