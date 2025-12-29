import { Navigate, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import apiClient from '../../utils/axios';

interface RouteProps {
  children: React.ReactNode;
}

interface User {
  role: 'user' | 'manager' | 'admin' | 'author';
  isActive: boolean;
}

// Loading component
const RouteLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-100">
    <div className="text-center">
      <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto"></div>
      <p className="mt-4 text-gray-600 text-lg">Verifying access...</p>
    </div>
  </div>
);

// Hook to check user role
const useAuth = () => {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      const response = await apiClient.get('/users/profile');
      setUser(response.data.data);
    } catch (error) {
      console.error('Auth check failed:', error);
      setUser(null);
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    } finally {
      setLoading(false);
    }
  };

  return { loading, user };
};

// Public Route - chỉ cho phép khi chưa đăng nhập
export const PublicRoute: React.FC<RouteProps> = ({ children }) => {
  const { loading, user } = useAuth();

  if (loading) {
    return <RouteLoader />;
  }

  if (user) {
    // Redirect dựa trên role
    switch (user.role) {
      case 'admin':
        return <Navigate to="/admin/users" replace />;
      case 'manager':
        return <Navigate to="/manager/dashboard" replace />;
      case 'author':
        return <Navigate to="/author-portal/dashboard" replace />; // ✅ Đổi từ /author sang /author-portal
      default:
        return <Navigate to="/audiobooks" replace />;
    }
  }

  return <>{children}</>;
};

// Customer Route - cho phép cả 'user' và 'author' truy cập customer pages
export const CustomerRoute: React.FC<RouteProps> = ({ children }) => {
  const { loading, user } = useAuth();

  if (loading) {
    return <RouteLoader />;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  // ✅ CHO PHÉP cả user VÀ author vào customer routes
  // Chỉ block admin và manager
  if (user.role === 'admin') {
    return <Navigate to="/admin/users" replace />;
  }

  if (user.role === 'manager') {
    return <Navigate to="/manager/dashboard" replace />;
  }

  // ✅ user và author đều được phép vào
  return <>{children}</>;
};

// Manager Route - chỉ cho phép role 'manager' (KHÔNG bao gồm admin)
export const ManagerRoute: React.FC<RouteProps> = ({ children }) => {
  const { loading, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handlePopState = () => {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        console.log('🚫 No token, redirecting to login');
        navigate('/auth/login', { replace: true });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [navigate]);

  if (loading) {
    return <RouteLoader />;
  }

  if (!user) {
    return <Navigate to="/auth/login" replace />;
  }

  // CHỈ manager được vào, admin phải dùng /admin
  if (user.role !== 'manager') {
    switch (user.role) {
      case 'admin':
        return <Navigate to="/admin/users" replace />;
      case 'author':
        return <Navigate to="/author-portal/dashboard" replace />;
      case 'user':
        return <Navigate to="/audiobooks" replace />;
      default:
        return <Navigate to="/auth/login" replace />;
    }
  }

  return <>{children}</>;
};

// Admin Route - chỉ cho phép role 'admin'
export const AdminRoute: React.FC<RouteProps> = ({ children }) => {
  const { loading, user } = useAuth();
  const navigate = useNavigate();

  // Prevent back button after logout
  useEffect(() => {
    const handlePopState = () => {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        navigate('/auth/login', { replace: true });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [navigate]);

  if (loading) {
    return <RouteLoader />;
  }

  if (!user) {
    return <Navigate to="/auth/login" replace />;
  }

  // CHỈ admin được vào
  if (user.role !== 'admin') {
    switch (user.role) {
      case 'manager':
        return <Navigate to="/manager/dashboard" replace />;
      case 'author':
        return <Navigate to="/author-portal/dashboard" replace />; // ✅ Đổi
      case 'user':
        return <Navigate to="/audiobooks" replace />;
      default:
        return <Navigate to="/auth/login" replace />;
    }
  }

  return <>{children}</>;
};

// Author Route - chỉ cho phép role 'author'
export const AuthorRoute: React.FC<RouteProps> = ({ children }) => {
  const { loading, user } = useAuth();

  if (loading) {
    return <RouteLoader />;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  // CHỈ author được vào
  if (user.role !== 'author') {
    switch (user.role) {
      case 'admin':
        return <Navigate to="/admin/users" replace />;
      case 'manager':
        return <Navigate to="/manager/dashboard" replace />;
      case 'user':
        return <Navigate to="/audiobooks" replace />;
      default:
        return <Navigate to="/" replace />;
    }
  }

  return <>{children}</>;
};