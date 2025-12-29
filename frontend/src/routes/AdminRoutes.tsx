import { Routes, Route, Navigate } from 'react-router-dom';
import { AdminRoute } from '../components/routes/ProtectedRoute';
import UserManagement from '../pages/admin/UserManagement';
import UserDetail from '../pages/admin/UserDetail';
import ContentManagement from '../pages/admin/ContentManagement';
import GenreManagement from '../pages/admin/GenreManagement';
import StaticPageManagement from '../pages/admin/StaticPageManagement';

const AdminRoutes = () => {
    return (
        <AdminRoute>
            <Routes>
                <Route path="/" element={<Navigate to="/admin/users" replace />} />
                <Route path="/users" element={<UserManagement />} />
                <Route path="/users/:userId" element={<UserDetail />} />
                <Route path="/audiobooks" element={<ContentManagement />} />
                <Route path="/genres" element={<GenreManagement />} />
                <Route path="/pages" element={<StaticPageManagement />} />
            </Routes>
        </AdminRoute>
    );
};

export default AdminRoutes;
