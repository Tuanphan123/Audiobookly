export interface User {
  userId: string;
  name: string;
  email: string;
  role: 'user' | 'manager' | 'admin' | 'author';
  avatar?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}