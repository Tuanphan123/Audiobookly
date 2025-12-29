import { api } from './api/client';

interface User {
  userId: string;
  name: string;
  email: string;
  role: 'user' | 'manager' | 'admin' | 'author';
}

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

const AuthService = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const response = await api.post<{ success: boolean; data: LoginResponse }>('/auth/login', { 
      email, 
      password 
    });
    return response.data.data;
  },

  register: async (name: string, email: string, password: string) => {
    const response = await api.post<{ success: boolean; data: any }>('/auth/register', { 
      name, 
      email, 
      password 
    });
    return response.data.data;
  },

  forgotPassword: async (email: string) => {
    const response = await api.post<{ success: boolean; data: any }>('/auth/forgot-password', { 
      email 
    });
    return response.data;
  },

  resetPassword: async (token: string, newPassword: string) => {
    const response = await api.post<{ success: boolean; data: any }>('/auth/reset-password', { 
      token, 
      newPassword 
    });
    return response.data;
  },

  logout: async (refreshToken: string) => {
    const response = await api.post<{ success: boolean; data: any }>('/auth/logout', { 
      refreshToken 
    });
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    return response.data;
  },

  refreshToken: async (refreshToken: string) => {
    const response = await api.post<{ success: boolean; data: any }>('/auth/refresh', { 
      refreshToken 
    });
    return response.data.data;
  }
};

export default AuthService;