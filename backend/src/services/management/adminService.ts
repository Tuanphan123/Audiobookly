import User from '../../models/user/User';
import Order from '../../models/commerce/Order';
import OrderDetail from '../../models/commerce/OrderDetail';
import UserActivity from '../../models/analytics/UserActivity';
import AccessRight from '../../models/content/AccessRight';

interface GetUsersParams {
    search?: string;
    role?: string;
    isActive?: boolean;
    sortBy?: string;
    sortOrder?: string;
    page: number;
    limit: number;
}

interface ExportUsersParams {
    search?: string;
    role?: string;
    isActive?: boolean;
}

export const getUsers = async (params: GetUsersParams) => {
    const { search, role, isActive, sortBy = 'createdAt', sortOrder = 'desc', page, limit } = params;

    const query: any = {};

    if (search) {
        query.$or = [
            { name: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } }
        ];
    }

    if (role) {
        query.role = role;
    }

    if (isActive !== undefined) {
        query.isActive = isActive;
    }

    const sort: any = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const skip = (page - 1) * limit;

    const users = await User.find(query)
        .select('-password')
        .sort(sort)
        .skip(skip)
        .limit(limit);

    const total = await User.countDocuments(query);

    return {
        users,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        }
    };
};

export const exportUsers = async (params: ExportUsersParams) => {
    const { search, role, isActive } = params;

    const query: any = {};

    if (search) {
        query.$or = [
            { name: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } }
        ];
    }

    if (role) {
        query.role = role;
    }

    if (isActive !== undefined) {
        query.isActive = isActive;
    }

    const users = await User.find(query)
        .select('-password')
        .sort({ createdAt: -1 });

    // CSV header
    let csv = 'ID,Name,Email,Role,Status,Created At,Updated At\n';

    // CSV data
    users.forEach(user => {
        csv += `${user._id},${user.name},"${user.email}",${user.role},${user.isActive ? 'Active' : 'Inactive'},${user.createdAt},${user.updatedAt}\n`;
    });

    return csv;
};

export const getUserDetail = async (userId: string) => {
    const user = await User.findById(userId).select('-password');

    if (!user) {
        throw new Error('User not found');
    }

    // Get orders
    const orders = await Order.find({ userId })
        .populate('couponId')
        .sort({ createdAt: -1 })
        .limit(20);

    const ordersWithDetails = await Promise.all(
        orders.map(async (order) => {
            const details = await OrderDetail.find({ orderId: order._id }).populate('audiobookId');
            return {
                ...order.toObject(),
                details
            };
        })
    );

    // Get activities
    const activities = await UserActivity.find({ userId })
        .sort({ activityDate: -1 })
        .limit(50);

    // Get access rights
    const accessRights = await AccessRight.find({ userId })
        .populate('audiobookId')
        .sort({ grantedAt: -1 });

    // Get statistics
    const totalOrders = await Order.countDocuments({ userId });
    const completedOrders = await Order.countDocuments({ userId, status: 'completed' });
    const totalSpent = await Order.aggregate([
        { $match: { userId: user._id, status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$total' } } }
    ]);

    return {
        user,
        orders: ordersWithDetails,
        activities,
        accessRights,
        statistics: {
            totalOrders,
            completedOrders,
            totalSpent: totalSpent[0]?.total || 0,
            accessRightsCount: accessRights.length
        }
    };
};

export const generateImpersonationToken = async (adminId: string, targetUserId: string) => {
    const admin = await User.findById(adminId);
    const targetUser = await User.findById(targetUserId);

    if (!admin || admin.role !== 'admin') {
        throw new Error('Unauthorized');
    }

    if (!targetUser) {
        throw new Error('Target user not found');
    }

    // Generate temporary access token for target user
    const { generateAccessToken } = await import('../../utils/jwt');
    const impersonationToken = generateAccessToken(targetUserId);

    return {
        token: impersonationToken,
        user: {
            userId: targetUser._id,
            name: targetUser.name,
            email: targetUser.email,
            role: targetUser.role
        }
    };
};

export const updateUserStatus = async (userId: string, isActive: boolean, reason?: string) => {
    const user = await User.findById(userId);

    if (!user) {
        throw new Error('User not found');
    }

    if (user.role === 'admin') {
        throw new Error('Cannot modify admin account status');
    }

    user.isActive = isActive;
    await user.save();

    // Log activity
    await UserActivity.create({
        userId: user._id,
        activityType: isActive ? 'account_activated' : 'account_suspended',
        metadata: { reason }
    });

    return {
        userId: user._id,
        isActive: user.isActive,
        message: isActive ? 'User activated successfully' : 'User suspended successfully'
    };
};

export const updateUserRole = async (adminId: string, targetUserId: string, newRole: string) => {
    const admin = await User.findById(adminId);
    const targetUser = await User.findById(targetUserId);

    if (!admin || admin.role !== 'admin') {
        throw new Error('Unauthorized');
    }

    if (!targetUser) {
        throw new Error('Target user not found');
    }

    if (targetUser.role === 'admin' && admin._id.toString() !== targetUser._id.toString()) {
        throw new Error('Cannot modify another admin role');
    }

    const oldRole = targetUser.role;
    targetUser.role = newRole as 'user' | 'manager' | 'admin';
    await targetUser.save();

    // Log activity
    await UserActivity.create({
        userId: targetUser._id,
        activityType: 'role_changed',
        metadata: { oldRole, newRole, changedBy: adminId }
    });

    return {
        userId: targetUser._id,
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
        message: 'Role updated successfully'
    };
};