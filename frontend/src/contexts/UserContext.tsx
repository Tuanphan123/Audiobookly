import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import axios from 'axios';

interface User {
  userId: string;
  name: string;
  email: string;
  role: 'user' | 'manager' | 'admin' | 'author';
  avatar?: string;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
}

interface UserContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  refreshUser: () => Promise<void>;
  logout: () => void;
  loading: boolean;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // ✅ Wrapper function để đồng bộ với localStorage
  const setUser = (newUser: User | null) => {
    setUserState(newUser);

    // ✅ Cập nhật localStorage khi user thay đổi
    if (newUser) {
      localStorage.setItem('user', JSON.stringify(newUser));
      console.log('✅ User saved to localStorage:', newUser);
    } else {
      localStorage.removeItem('user');
      console.log('🗑️ User removed from localStorage');
    }
  };

  // ✅ Load user từ localStorage khi app khởi động
  useEffect(() => {
    const loadUser = () => {
      try {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const parsedUser = JSON.parse(storedUser);
          console.log('📥 Loaded user from localStorage:', parsedUser);
          setUserState(parsedUser);
        }
      } catch (error) {
        console.error('❌ Failed to load user from localStorage:', error);
        localStorage.removeItem('user');
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  // ✅ Refresh user từ API
  const refreshUser = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        console.log('⚠️ No token found, skipping refresh');
        setLoading(false);
        return;
      }

      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

      console.log('🔄 Refreshing user data from API...');

      const response = await axios.get(`${API_URL}/users/profile`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const userData = response.data.data;
      console.log('✅ User data refreshed:', userData);

      // ✅ Map API response to User type
      const updatedUser: User = {
        userId: userData._id || userData.userId,
        name: userData.name,
        email: userData.email,
        role: userData.role,
        avatar: userData.avatar,
        phone: userData.phone,
        address: userData.address,
        dateOfBirth: userData.dateOfBirth
      };

      // ✅ Sử dụng setUser để tự động lưu vào localStorage
      setUser(updatedUser);

    } catch (error: any) {
      console.error('❌ Failed to refresh user:', error.response?.data || error.message);

      // Nếu token hết hạn, clear user data
      if (error.response?.status === 401) {
        console.log('🔐 Token expired, clearing user data');
        setUser(null);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
      }
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    console.log('🚪 Logging out...');

    // Clear all auth data
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    localStorage.removeItem('guestChatId'); // Clear guest chat ID

    // Reset state
    setUserState(null);

    // Dispatch event để các component khác biết user đã logout
    window.dispatchEvent(new Event('auth-changed'));
    window.dispatchEvent(new Event('user-logout'));

    console.log('✅ Logout complete');
  };

  return (
    <UserContext.Provider value={{ user, setUser, refreshUser, logout, loading }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};