import User from '../../models/user/User';
import Order from '../../models/commerce/Order';
import AccessRight from '../../models/content/AccessRight';
import AdminActivityLog from '../../models/analytics/AdminActivityLog';

interface CustomerFilters {
  status?: string;
  role?: string;
  startDate?: Date;
  endDate?: Date;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

// ✅ Tính totalSpent từ items embedded trong Order
const calculateTotalSpent = (orders: any[]) => {
  return orders.reduce((total, order) => {
    const orderTotal = order.items?.reduce((sum: number, item: any) =>
      sum + (item.price * item.quantity), 0
    ) || 0;
    return total + orderTotal;
  }, 0);
};

export const getAllCustomers = async (filters: CustomerFilters) => {
  const query: any = {
    role: { $in: ['user', 'author'] }
  };

  if (filters.role && ['user', 'author'].includes(filters.role)) {
    query.role = filters.role;
  }

  if (filters.status === 'active') {
    query.isActive = true;
  } else if (filters.status === 'inactive') {
    query.isActive = false;
  }

  if (filters.startDate || filters.endDate) {
    query.createdAt = {};
    if (filters.startDate) query.createdAt.$gte = filters.startDate;
    if (filters.endDate) query.createdAt.$lte = filters.endDate;
  }

  if (filters.search) {
    query.$or = [
      { name: { $regex: filters.search, $options: 'i' } },
      { email: { $regex: filters.search, $options: 'i' } },
      { phone: { $regex: filters.search, $options: 'i' } }
    ];
  }

  const page = filters.page || 1;
  const limit = filters.limit || 20;
  const skip = (page - 1) * limit;

  let sort: Record<string, 1 | -1> = {};
  const sortBy = filters.sortBy || 'createdAt';
  sort[sortBy] = filters.sortOrder === 'asc' ? 1 : -1;

  const customers = await User.find(query)
    .select('-password')
    .sort(sort)
    .limit(limit)
    .skip(skip)
    .lean();

  const customersWithStats = await Promise.all(
    customers.map(async (customer) => {
      // ✅ Lấy tất cả orders với items embedded
      const allOrders = await Order.find({ userId: customer._id })
        .select('items status orderDate total')
        .lean();

      // ✅ Lọc completed orders
      const completedOrders = allOrders.filter(o => o.status === 'completed');

      // ✅ Tính totalSpent từ items trong completed orders
      const totalSpent = calculateTotalSpent(completedOrders);

      // Đếm audiobooks
      const totalAudiobooks = await AccessRight.countDocuments({ userId: customer._id });

      // Order gần nhất
      const sortedOrders = allOrders.sort((a, b) =>
        new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()
      );

      return {
        _id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone || null,
        role: customer.role,
        isActive: customer.isActive,
        avatar: customer.avatar || null,
        createdAt: customer.createdAt,
        updatedAt: customer.updatedAt,
        totalOrders: allOrders.length,
        totalSpent: Math.round(totalSpent * 100) / 100,
        totalAudiobooks,
        lastOrderDate: sortedOrders[0]?.orderDate || null
      };
    })
  );

  const total = await User.countDocuments(query);

  return {
    customers: customersWithStats,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    }
  };
};

export const getCustomerDetail = async (customerId: string) => {
  const customer = await User.findById(customerId).select('-password').lean();

  if (!customer) {
    throw new Error('Customer not found');
  }

  // ✅ Lấy orders với items
  const allOrders = await Order.find({ userId: customerId })
    .select('items status orderDate total')
    .lean();

  const completedOrders = allOrders.filter(o => o.status === 'completed');

  // ✅ Tính totalSpent từ items
  const totalSpent = calculateTotalSpent(completedOrders);

  const totalAudiobooks = await AccessRight.countDocuments({ userId: customerId });

  const sortedOrders = allOrders.sort((a, b) =>
    new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()
  );

  return {
    _id: customer._id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone || null,
    role: customer.role,
    isActive: customer.isActive,
    avatar: customer.avatar || null,
    createdAt: customer.createdAt,
    updatedAt: customer.updatedAt,
    totalOrders: allOrders.length,
    totalSpent: Math.round(totalSpent * 100) / 100,
    totalAudiobooks,
    lastOrderDate: sortedOrders[0]?.orderDate || null
  };
};

export const getCustomerStats = async () => {
  const total = await User.countDocuments({ role: { $in: ['user', 'author'] } });
  const active = await User.countDocuments({ role: { $in: ['user', 'author'] }, isActive: true });
  const inactive = await User.countDocuments({ role: { $in: ['user', 'author'] }, isActive: false });

  const now = new Date();
  const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const newThisMonth = await User.countDocuments({
    role: { $in: ['user', 'author'] },
    createdAt: { $gte: firstDayOfMonth }
  });

  // ✅ Lấy completed orders với items
  const completedOrders = await Order.find({ status: 'completed' })
    .select('items')
    .lean();

  // ✅ Tính total revenue từ items
  const totalRevenue = calculateTotalSpent(completedOrders);

  const avgOrderValue = completedOrders.length > 0
    ? Math.round((totalRevenue / completedOrders.length) * 100) / 100
    : 0;

  return {
    total,
    active,
    inactive,
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    avgOrderValue,
    newThisMonth
  };
};

export const updateCustomerStatus = async (
  managerId: string,
  customerId: string,
  isActive: boolean,
  ipAddress?: string,
  userAgent?: string
) => {
  const customer = await User.findById(customerId);

  if (!customer) {
    throw new Error('Customer not found');
  }

  const originalStatus = customer.isActive;
  customer.isActive = isActive;
  await customer.save();

  await AdminActivityLog.create({
    adminId: managerId,
    action: 'UPDATE',
    targetType: 'USER',
    targetId: customer._id,
    details: {
      before: { isActive: originalStatus },
      after: { isActive },
      metadata: { action: isActive ? 'activated' : 'deactivated' }
    },
    ipAddress,
    userAgent
  });

  return customer;
};

export const exportCustomersToCSV = async (
  filters: Omit<CustomerFilters, 'page' | 'limit' | 'sortBy' | 'sortOrder'>
) => {
  const query: any = { role: { $in: ['user', 'author'] } };

  if (filters.role && ['user', 'author'].includes(filters.role)) {
    query.role = filters.role;
  }

  if (filters.status === 'active') query.isActive = true;
  else if (filters.status === 'inactive') query.isActive = false;

  if (filters.startDate || filters.endDate) {
    query.createdAt = {};
    if (filters.startDate) query.createdAt.$gte = filters.startDate;
    if (filters.endDate) query.createdAt.$lte = filters.endDate;
  }

  if (filters.search) {
    query.$or = [
      { name: { $regex: filters.search, $options: 'i' } },
      { email: { $regex: filters.search, $options: 'i' } },
      { phone: { $regex: filters.search, $options: 'i' } }
    ];
  }

  const customers = await User.find(query)
    .select('-password')
    .sort({ createdAt: -1 })
    .lean();

  const customersWithStats = await Promise.all(
    customers.map(async (customer) => {
      // ✅ Lấy orders với items
      const allOrders = await Order.find({ userId: customer._id })
        .select('items status')
        .lean();

      const completedOrders = allOrders.filter(o => o.status === 'completed');

      // ✅ Tính totalSpent từ items
      const totalSpent = calculateTotalSpent(completedOrders);
      const totalAudiobooks = await AccessRight.countDocuments({ userId: customer._id });

      return {
        id: customer._id.toString(),
        name: customer.name,
        email: customer.email,
        phone: customer.phone || 'N/A',
        role: customer.role,
        isActive: customer.isActive ? 'Active' : 'Inactive',
        totalOrders: allOrders.length,
        totalSpent: totalSpent.toFixed(2),
        totalAudiobooks,
        createdAt: new Date(customer.createdAt).toISOString()
      };
    })
  );

  const headers = [
    'ID',
    'Name',
    'Email',
    'Phone',
    'Role',
    'Status',
    'Total Orders',
    'Total Spent',
    'Audiobooks Owned',
    'Registration Date'
  ];

  const csvRows = [
    headers.join(','),
    ...customersWithStats.map(c =>
      [
        c.id,
        `"${c.name}"`,
        c.email,
        c.phone,
        c.role,
        c.isActive,
        c.totalOrders,
        c.totalSpent,
        c.totalAudiobooks,
        c.createdAt
      ].join(',')
    )
  ];

  return '\uFEFF' + csvRows.join('\n');
};

export const getCustomerOrders = async (customerId: string) => {
  // ✅ Orders đã có items embedded, không cần join OrderDetail
  const orders = await Order.find({ userId: customerId })
    .select('orderNumber items status total orderDate paymentStatus')
    .sort({ orderDate: -1 })
    .lean();

  return orders.map(order => ({
    _id: order._id,
    orderNumber: order.orderNumber,
    items: order.items.map(item => ({
      audiobookId: item.audiobookId,
      title: item.title,
      price: item.price,
      quantity: item.quantity
    })),
    total: order.total,
    status: order.status,
    paymentStatus: order.paymentStatus,
    orderDate: order.orderDate
  }));
};

export const sendCustomerEmail = async (customerId: string, subject: string, message: string) => {
  const customer = await User.findById(customerId);

  if (!customer) {
    throw new Error('Customer not found');
  }

  console.log(`Sending email to ${customer.email}`);
  console.log(`Subject: ${subject}`);
  console.log(`Message: ${message}`);

  return { success: true };
};