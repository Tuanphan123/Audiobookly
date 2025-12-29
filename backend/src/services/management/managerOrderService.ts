import Order from '../../models/commerce/Order';
import OrderDetail from '../../models/commerce/OrderDetail';
import Coupon from '../../models/commerce/Coupon';
import Payment from '../../models/commerce/Payment';
import AdminActivityLog from '../../models/analytics/AdminActivityLog';

interface OrderFilters {
    status?: string;
    startDate?: Date;
    endDate?: Date;
    userId?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

export const getAllOrders = async (filters: OrderFilters) => {
    const query: any = {};

    if (filters.status) {
        query.status = filters.status;
    }

    if (filters.userId) {
        query.userId = filters.userId;
    }

    if (filters.startDate || filters.endDate) {
        query.orderDate = {};
        if (filters.startDate) query.orderDate.$gte = filters.startDate;
        if (filters.endDate) query.orderDate.$lte = filters.endDate;
    }

    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    let sort: any = {};
    const sortBy = filters.sortBy || 'orderDate';
    sort[sortBy] = filters.sortOrder === 'asc' ? 1 : -1;

    const orders = await Order.find(query)
        .populate('userId', 'name email')
        .populate('couponId', 'code discountValue')
        .sort(sort)
        .limit(limit)
        .skip(skip);

    const ordersWithDetails = await Promise.all(
        orders.map(async (order) => {
            const details = await OrderDetail.find({ orderId: order._id })
                .populate('audiobookId', 'title price coverImage');

            const payment = await Payment.findOne({ orderId: order._id });

            let totalAmount = 0;
            details.forEach((detail) => {
                totalAmount += detail.price * detail.quantity;
            });

            if (order.couponId) {
                const coupon = await Coupon.findById(order.couponId);
                if (coupon) {
                    totalAmount -= coupon.discountValue;
                    if (totalAmount < 0) totalAmount = 0;
                }
            }

            return {
                ...order.toObject(),
                details,
                payment,
                totalAmount
            };
        })
    );

    const total = await Order.countDocuments(query);

    return {
        orders: ordersWithDetails,
        pagination: {
            total,
            page,
            limit,
            pages: Math.ceil(total / limit)
        }
    };
};

export const getOrderDetail = async (orderId: string) => {
    const order = await Order.findById(orderId)
        .populate('userId', 'name email avatar')
        .populate('couponId', 'code discountValue validFrom validTo minOrderValue')
        .populate({
            path: 'items.audiobookId',
            select: 'title author price coverImage genre duration narrator language'
        });

    if (!order) throw new Error('Order not found');

    const details = await OrderDetail.find({ orderId: order._id })
        .populate('audiobookId', 'title author price coverImage genre duration');

    const payment = await Payment.findOne({ orderId: order._id });

    let totalAmount = 0;
    details.forEach((detail) => {
        totalAmount += detail.price * detail.quantity;
    });

    let discountAmount = 0;
    if (order.couponId) {
        const coupon = await Coupon.findById(order.couponId);
        if (coupon) {
            discountAmount = coupon.discountValue;
            totalAmount -= discountAmount;
            if (totalAmount < 0) totalAmount = 0;
        }
    }

    return {
        order: {
            ...order.toObject(),
            // Map items để đảm bảo audiobookId là object
            items: order.items.map((item: any) => ({
                _id: item._id,
                audiobookId: item.audiobookId, // Đã được populate
                title: item.title,
                price: item.price,
                quantity: item.quantity
            }))
        },
        details,
        payment,
        summary: {
            subtotal: details.reduce((sum, d) => sum + d.price * d.quantity, 0),
            discount: discountAmount,
            total: totalAmount
        }
    };
};

export const exportOrdersToCSV = async (filters: Omit<OrderFilters, 'page' | 'limit' | 'sortBy' | 'sortOrder'>) => {
    const query: any = {};

    if (filters.status) {
        query.status = filters.status;
    }

    if (filters.userId) {
        query.userId = filters.userId;
    }

    if (filters.startDate || filters.endDate) {
        query.orderDate = {};
        if (filters.startDate) query.orderDate.$gte = filters.startDate;
        if (filters.endDate) query.orderDate.$lte = filters.endDate;
    }

    const orders = await Order.find(query)
        .populate('userId', 'name email')
        .populate('couponId', 'code discountValue')
        .sort({ orderDate: -1 });

    const ordersWithDetails = await Promise.all(
        orders.map(async (order) => {
            const details = await OrderDetail.find({ orderId: order._id })
                .populate('audiobookId', 'title price');

            const payment = await Payment.findOne({ orderId: order._id });

            let totalAmount = 0;
            details.forEach((detail) => {
                totalAmount += detail.price * detail.quantity;
            });

            if (order.couponId) {
                const coupon = await Coupon.findById(order.couponId);
                if (coupon) {
                    totalAmount -= coupon.discountValue;
                    if (totalAmount < 0) totalAmount = 0;
                }
            }

            return {
                orderId: order._id.toString(),
                orderDate: order.orderDate.toISOString(),
                customerName: (order.userId as any)?.name || 'N/A',
                customerEmail: (order.userId as any)?.email || 'N/A',
                status: order.status,
                couponCode: (order.couponId as any)?.code || 'N/A',
                discount: (order.couponId as any)?.discountValue || 0,
                totalAmount,
                paymentMethod: payment?.method || 'N/A',
                paymentStatus: payment?.status || 'N/A',
                audiobooks: details.map((d: any) => d.audiobookId?.title || 'N/A').join('; '),
                itemCount: details.length
            };
        })
    );

    const headers = [
        'Order ID',
        'Order Date',
        'Customer Name',
        'Customer Email',
        'Status',
        'Coupon Code',
        'Discount',
        'Total Amount',
        'Payment Method',
        'Payment Status',
        'Audiobooks',
        'Item Count'
    ];

    const csvRows = [
        headers.join(','),
        ...ordersWithDetails.map(order => [
            order.orderId,
            order.orderDate,
            `"${order.customerName}"`,
            order.customerEmail,
            order.status,
            order.couponCode,
            order.discount,
            order.totalAmount,
            order.paymentMethod,
            order.paymentStatus,
            `"${order.audiobooks}"`,
            order.itemCount
        ].join(','))
    ];

    return '\uFEFF' + csvRows.join('\n');
};

export const getOrderStats = async (filters?: {
    startDate?: Date;
    endDate?: Date;
}) => {
    const query: any = {};

    if (filters?.startDate || filters?.endDate) {
        query.orderDate = {};
        if (filters.startDate) query.orderDate.$gte = filters.startDate;
        if (filters.endDate) query.orderDate.$lte = filters.endDate;
    }

    const totalOrders = await Order.countDocuments(query);
    const pendingOrders = await Order.countDocuments({ ...query, status: 'pending' });
    const completedOrders = await Order.countDocuments({ ...query, status: 'completed' });
    const cancelledOrders = await Order.countDocuments({ ...query, status: 'cancelled' });

    // ✅ Tính totalRevenue trực tiếp từ Order.total của các đơn completed
    const revenueData = await Order.aggregate([
        {
            $match: {
                ...query,
                status: 'completed'
            }
        },
        {
            $group: {
                _id: null,
                totalRevenue: { $sum: '$total' }
            }
        }
    ]);

    const totalRevenue = revenueData.length > 0 ? revenueData[0].totalRevenue : 0;

    // ✅ THÊM: Tính revenue và orders theo ngày
    const dailyRevenue = await Order.aggregate([
        { $match: query },
        {
            $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$orderDate' } },
                revenue: {
                    $sum: {
                        $cond: [{ $eq: ['$status', 'completed'] }, '$total', 0]
                    }
                },
                orders: { $sum: 1 }
            }
        },
        { $sort: { _id: 1 } },
        {
            $project: {
                _id: 0,
                date: '$_id',
                revenue: 1,
                orders: 1
            }
        }
    ]);

    const ordersByDate = await Order.aggregate([
        { $match: query },
        {
            $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$orderDate' } },
                count: { $sum: 1 }
            }
        },
        { $sort: { _id: 1 } }
    ]);

    const ordersByStatus = [
        { status: 'pending', count: pendingOrders },
        { status: 'completed', count: completedOrders },
        { status: 'cancelled', count: cancelledOrders }
    ];

    const topAudiobooks = await Order.aggregate([
        {
            $match: {
                status: 'completed',
                ...query
            }
        },
        { $unwind: '$items' },
        {
            $group: {
                _id: '$items.audiobookId',
                title: { $first: '$items.title' },
                sales: { $sum: '$items.quantity' },
                revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
            }
        },
        { $sort: { revenue: -1 } },
        { $limit: 5 },
        {
            $lookup: {
                from: 'audiobooks',
                localField: '_id',
                foreignField: '_id',
                as: 'audiobook'
            }
        },
        { $unwind: { path: '$audiobook', preserveNullAndEmptyArrays: true } },
        {
            $project: {
                _id: 1,
                title: { $ifNull: ['$audiobook.title', '$title'] },
                author: { $ifNull: ['$audiobook.author', 'Unknown'] },
                sales: 1,
                revenue: 1
            }
        }
    ]);

    // ✅ THÊM: Sales by Genre theo timeRange
    const salesByGenre = await Order.aggregate([
        {
            $match: {
                status: 'completed',
                ...query
            }
        },
        { $unwind: '$items' },
        {
            $lookup: {
                from: 'audiobooks',
                localField: 'items.audiobookId',
                foreignField: '_id',
                as: 'audiobook'
            }
        },
        { $unwind: { path: '$audiobook', preserveNullAndEmptyArrays: true } },
        {
            $group: {
                _id: '$audiobook.genre',
                count: { $sum: '$items.quantity' },
                revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
            }
        },
        { $sort: { count: -1 } },
        {
            $project: {
                _id: 1,
                genre: { $ifNull: ['$_id', 'Unknown'] },
                count: 1,
                revenue: 1
            }
        }
    ]);

    return {
        total: totalOrders,
        pending: pendingOrders,
        completed: completedOrders,
        cancelled: cancelledOrders,
        totalRevenue,
        dailyRevenue,
        topAudiobooks,
        salesByGenre,  // ← THÊM field này
        ordersByDate,
        ordersByStatus
    };
};

export const updateOrderStatus = async (
    managerId: string,
    orderId: string,
    status: string,
    ipAddress?: string,
    userAgent?: string
) => {
    const order = await Order.findById(orderId);
    if (!order) throw new Error('Order not found');

    const originalStatus = order.status;

    order.status = status;
    await order.save();

    await AdminActivityLog.create({
        adminId: managerId,
        action: 'UPDATE',
        targetType: 'ORDER',
        targetId: order._id,
        details: {
            before: { status: originalStatus },
            after: { status },
            metadata: {
                statusChange: `${originalStatus} → ${status}`
            }
        },
        ipAddress,
        userAgent
    });

    return order;
};