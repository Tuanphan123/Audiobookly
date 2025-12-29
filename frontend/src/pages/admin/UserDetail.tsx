import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AdminService from '../../services/AdminService';
import AdminLayout from '../../layouts/AdminLayout';

const UserDetail: React.FC = () => {
    const { userId } = useParams<{ userId: string }>();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<any>(null);
    const [activeTab, setActiveTab] = useState<'orders' | 'activities' | 'access'>('orders');
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [showRoleModal, setShowRoleModal] = useState(false);
    const [statusReason, setStatusReason] = useState('');
    const [selectedRole, setSelectedRole] = useState('');

    useEffect(() => {
        if (userId) {
            fetchUserDetail();
        }
    }, [userId]);

    const fetchUserDetail = async () => {
        try {
            setLoading(true);
            const response = await AdminService.getUserDetail(userId!);
            setData(response);
        } catch (error: any) {
            console.error('Error fetching user detail:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleImpersonate = async () => {
        try {
            const result = await AdminService.impersonateUser(userId!);

            // Save current admin token
            const adminToken = localStorage.getItem('accessToken');
            localStorage.setItem('adminToken', adminToken!);

            // Set impersonation token
            localStorage.setItem('accessToken', result.token);
            localStorage.setItem('impersonating', 'true');
            localStorage.setItem('impersonatedUser', JSON.stringify(result.user));

            // Redirect to home
            window.location.href = '/home';
        } catch (error: any) {
            console.error('Error impersonating user:', error);
            alert('Failed to impersonate user');
        }
    };

    const handleUpdateStatus = async (newStatus: boolean) => {
        try {
            await AdminService.updateUserStatus(userId!, newStatus, statusReason);
            setShowStatusModal(false);
            setStatusReason('');
            fetchUserDetail();
            alert(`User ${newStatus ? 'activated' : 'suspended'} successfully`);
        } catch (error: any) {
            alert('Failed to update user status: ' + error.message);
        }
    };

    const handleUpdateRole = async () => {
        try {
            await AdminService.updateUserRole(userId!, selectedRole);
            setShowRoleModal(false);
            setSelectedRole('');
            fetchUserDetail();
            alert('User role updated successfully');
        } catch (error: any) {
            alert('Failed to update user role: ' + error.message);
        }
    };

    if (loading) {
        return (
            <AdminLayout>
                <div className="flex items-center justify-center h-screen">
                    <div className="text-xl">Loading...</div>
                </div>
            </AdminLayout>
        );
    }

    if (!data) {
        return (
            <AdminLayout>
                <div className="flex items-center justify-center h-screen">
                    <div className="text-xl">User not found</div>
                </div>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <div className="p-4 bg-gray-50 min-h-screen">
                <div className="max-w-7xl mx-auto">
                    {/* Header - Compact */}
                    <div className="mb-4 flex justify-between items-center">
                        <button
                            onClick={() => navigate('/admin/users')}
                            className="text-blue-600 hover:text-blue-800 font-medium"
                        >
                            ← Back to Users
                        </button>
                        <div className="flex gap-2">
                            <button
                                onClick={() => {
                                    setSelectedRole(data.user.role);
                                    setShowRoleModal(true);
                                }}
                                className="bg-blue-600 text-white px-3 py-1.5 text-sm rounded hover:bg-blue-700"
                            >
                                Change Role
                            </button>
                            <button
                                onClick={() => setShowStatusModal(true)}
                                className={`px-3 py-1.5 text-sm rounded text-white ${data.user.isActive ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'
                                    }`}
                            >
                                {data.user.isActive ? 'Suspend' : 'Activate'}
                            </button>
                            <button
                                onClick={handleImpersonate}
                                className="bg-purple-600 text-white px-3 py-1.5 text-sm rounded hover:bg-purple-700"
                            >
                                Impersonate
                            </button>
                        </div>
                    </div>

                    {/* User Info Card - Compact */}
                    <div className="bg-white rounded-lg shadow-sm p-4 mb-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                {data.user.avatar && (
                                    <img
                                        src={data.user.avatar}
                                        alt={data.user.name}
                                        className="h-16 w-16 rounded-full"
                                    />
                                )}
                                <div>
                                    <h1 className="text-2xl font-bold">{data.user.name}</h1>
                                    <p className="text-gray-600 text-sm">{data.user.email}</p>
                                    <div className="flex gap-2 mt-1">
                                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${data.user.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                                                data.user.role === 'manager' ? 'bg-blue-100 text-blue-800' :
                                                    'bg-gray-100 text-gray-800'
                                            }`}>
                                            {data.user.role}
                                        </span>
                                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${data.user.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                            }`}>
                                            {data.user.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Statistics - Inline */}
                            <div className="grid grid-cols-4 gap-6">
                                <div className="text-center">
                                    <div className="text-2xl font-bold text-blue-600">{data.statistics.totalOrders}</div>
                                    <div className="text-xs text-gray-600">Total Orders</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-2xl font-bold text-green-600">{data.statistics.completedOrders}</div>
                                    <div className="text-xs text-gray-600">Completed</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-2xl font-bold text-purple-600">${(data.statistics.totalSpent / 100).toFixed(2)}</div>
                                    <div className="text-xs text-gray-600">Total Spent</div>
                                </div>
                                <div className="text-center">
                                    <div className="text-2xl font-bold text-orange-600">{data.statistics.accessRightsCount}</div>
                                    <div className="text-xs text-gray-600">Access Rights</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Tabs - Compact */}
                    <div className="bg-white rounded-lg shadow-sm">
                        <div className="border-b border-gray-200">
                            <nav className="flex">
                                <button
                                    onClick={() => setActiveTab('orders')}
                                    className={`px-4 py-2.5 text-sm font-medium ${activeTab === 'orders'
                                            ? 'border-b-2 border-blue-500 text-blue-600'
                                            : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    Orders ({data.orders.length})
                                </button>
                                <button
                                    onClick={() => setActiveTab('activities')}
                                    className={`px-4 py-2.5 text-sm font-medium ${activeTab === 'activities'
                                            ? 'border-b-2 border-blue-500 text-blue-600'
                                            : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    Activities ({data.activities.length})
                                </button>
                                <button
                                    onClick={() => setActiveTab('access')}
                                    className={`px-4 py-2.5 text-sm font-medium ${activeTab === 'access'
                                            ? 'border-b-2 border-blue-500 text-blue-600'
                                            : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    Access Rights ({data.accessRights.length})
                                </button>
                            </nav>
                        </div>

                        <div className="p-4">
                            {/* Orders Tab */}
                            {activeTab === 'orders' && (
                                <div className="space-y-3">
                                    {data.orders.map((order: any) => (
                                        <div key={order._id} className="border rounded-lg p-3 hover:border-blue-300 transition-colors">
                                            <div className="flex justify-between items-start mb-2">
                                                <div>
                                                    <div className="font-semibold">{order.orderNumber}</div>
                                                    <div className="text-xs text-gray-500">
                                                        {new Date(order.orderDate).toLocaleDateString()}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-lg font-bold text-blue-600">
                                                        ${(order.total / 100).toFixed(2)}
                                                    </div>
                                                    <div className="flex gap-1.5 mt-1">
                                                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${order.status === 'completed' ? 'bg-green-100 text-green-800' :
                                                                order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                                                    'bg-red-100 text-red-800'
                                                            }`}>
                                                            {order.status}
                                                        </span>
                                                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${order.paymentStatus === 'paid' ? 'bg-green-100 text-green-800' :
                                                                'bg-yellow-100 text-yellow-800'
                                                            }`}>
                                                            {order.paymentStatus}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="space-y-1 text-sm bg-gray-50 rounded p-2">
                                                {order.details.map((detail: any) => (
                                                    <div key={detail._id} className="flex justify-between">
                                                        <span className="text-gray-700">
                                                            {detail.audiobookId?.title || 'Audiobook not available'}
                                                        </span>
                                                        <span className="text-gray-600 font-medium">
                                                            {detail.quantity} × ${(detail.price / 100).toFixed(2)}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>

                                            <div className="mt-2 pt-2 border-t text-sm space-y-0.5">
                                                <div className="flex justify-between text-gray-600">
                                                    <span>Subtotal:</span>
                                                    <span>${(order.subtotal / 100).toFixed(2)}</span>
                                                </div>
                                                {order.discount > 0 && (
                                                    <div className="flex justify-between text-green-600">
                                                        <span>Discount:</span>
                                                        <span>-${(order.discount / 100).toFixed(2)}</span>
                                                    </div>
                                                )}
                                                <div className="flex justify-between text-gray-600">
                                                    <span>Tax:</span>
                                                    <span>${(order.tax / 100).toFixed(2)}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}

                                    {data.orders.length === 0 && (
                                        <div className="text-center text-gray-500 py-8">
                                            No orders found
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Activities Tab */}
                            {activeTab === 'activities' && (
                                <div className="space-y-2">
                                    {data.activities.map((activity: any) => (
                                        <div key={activity._id} className="border-l-4 border-blue-500 pl-3 py-2 bg-blue-50 rounded-r">
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <div className="font-medium text-sm">{activity.activityType}</div>
                                                    {activity.metadata && (
                                                        <div className="text-xs text-gray-600 mt-0.5">
                                                            {JSON.stringify(activity.metadata)}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                    {new Date(activity.activityDate).toLocaleString()}
                                                </div>
                                            </div>
                                        </div>
                                    ))}

                                    {data.activities.length === 0 && (
                                        <div className="text-center text-gray-500 py-8">
                                            No activities found
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Access Rights Tab */}
                            {activeTab === 'access' && (
                                <div className="space-y-2">
                                    {data.accessRights.map((access: any) => (
                                        <div key={access._id} className="flex justify-between items-center border rounded p-3 hover:border-blue-300 transition-colors">
                                            <div className="flex items-center gap-3">
                                                {access.audiobookId.coverImage && (
                                                    <img
                                                        src={access.audiobookId.coverImage}
                                                        alt={access.audiobookId.title}
                                                        className="w-12 h-12 rounded object-cover"
                                                    />
                                                )}
                                                <div>
                                                    <div className="font-medium text-sm">{access.audiobookId.title}</div>
                                                    <div className="text-xs text-gray-600">
                                                        by {access.audiobookId.author}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-xs text-gray-500">
                                                Granted: {new Date(access.grantedAt).toLocaleDateString()}
                                            </div>
                                        </div>
                                    ))}

                                    {data.accessRights.length === 0 && (
                                        <div className="text-center text-gray-500 py-8">
                                            No access rights found
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Status Modal */}
            {showStatusModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-5 max-w-md w-full mx-4">
                        <h3 className="text-lg font-bold mb-3">
                            {data.user.isActive ? 'Suspend User' : 'Activate User'}
                        </h3>
                        <p className="mb-3 text-sm text-gray-600">
                            Are you sure you want to {data.user.isActive ? 'suspend' : 'activate'} this user?
                        </p>
                        <textarea
                            placeholder="Reason (optional)"
                            value={statusReason}
                            onChange={(e) => setStatusReason(e.target.value)}
                            className="w-full border rounded px-3 py-2 mb-3 text-sm"
                            rows={3}
                        />
                        <div className="flex gap-2 justify-end">
                            <button
                                onClick={() => {
                                    setShowStatusModal(false);
                                    setStatusReason('');
                                }}
                                className="px-3 py-1.5 text-sm border rounded hover:bg-gray-100"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => handleUpdateStatus(!data.user.isActive)}
                                className={`px-3 py-1.5 text-sm rounded text-white ${data.user.isActive ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'
                                    }`}
                            >
                                Confirm
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Role Modal */}
            {showRoleModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-5 max-w-md w-full mx-4">
                        <h3 className="text-lg font-bold mb-3">Change User Role</h3>
                        <p className="mb-3 text-sm text-gray-600">Select new role for {data.user.name}</p>
                        <select
                            value={selectedRole}
                            onChange={(e) => setSelectedRole(e.target.value)}
                            className="w-full border rounded px-3 py-2 mb-3 text-sm"
                        >
                            <option value="user">User</option>
                            <option value="manager">Manager</option>
                            <option value="admin">Admin</option>
                        </select>
                        <div className="flex gap-2 justify-end">
                            <button
                                onClick={() => {
                                    setShowRoleModal(false);
                                    setSelectedRole('');
                                }}
                                className="px-3 py-1.5 text-sm border rounded hover:bg-gray-100"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleUpdateRole}
                                className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                            >
                                Update Role
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
};

export default UserDetail;