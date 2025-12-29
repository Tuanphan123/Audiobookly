// ✅ Đã cập nhật: thêm route cho Review Reports
import { Routes, Route, Navigate } from 'react-router-dom';
import { ManagerRoute } from '../components/routes/ProtectedRoute';
import Dashboard from '../pages/manager/Dashboard';
import Audiobooks from '../pages/manager/Audiobooks';
import PendingApproval from '../pages/manager/PendingApproval';

import Orders from '../pages/manager/Orders';
import OrderDetail from '../pages/manager/OrderDetail';
import Coupons from '../pages/manager/Coupons';
import CouponCreate from '../pages/manager/CouponCreate';
import CouponEdit from '../pages/manager/CouponEdit';
import ActivityLogs from '../pages/manager/ActivityLogs';
import Profile from '../pages/manager/Profile';
import Settings from '../pages/manager/Settings';
import Notifications from '../pages/manager/Notifications';
import Reviews from '../pages/manager/Reviews';
import Analytics from '../pages/manager/Analytics';
import Customers from '../pages/manager/Customers';
import CustomerDetail from '../pages/manager/CustomerDetail';
import ManagerLayout from '../layouts/ManagerLayout';
import ManagerChatInterface from '../pages/manager/ManagerChatInterface';

const ManagerRoutes = () => {
    return (
        <ManagerRoute>
            <Routes>
                <Route element={<ManagerLayout />}>
                    <Route path="/" element={<Navigate to="/manager/dashboard" replace />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/customers" element={<Customers />} />
                    <Route path="/customers/:id" element={<CustomerDetail />} />
                    <Route path="/audiobooks" element={<Audiobooks />} />
                    <Route path="/pending" element={<PendingApproval />} />
                    <Route path="/orders" element={<Orders />} />
                    <Route path="/orders/:id" element={<OrderDetail />} />
                    <Route path="/coupons" element={<Coupons />} />
                    <Route path="/coupons/create" element={<CouponCreate />} />
                    <Route path="/coupons/edit/:id" element={<CouponEdit />} />
                    <Route path="/reviews" element={<Reviews />} />
                    <Route path="/analytics" element={<Analytics />} />
                    <Route path="/activity-logs" element={<ActivityLogs />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/notifications" element={<Notifications />} />
                    <Route path="/chat" element={<ManagerChatInterface />} />
                </Route>
            </Routes>
        </ManagerRoute>
    );
}

export default ManagerRoutes;