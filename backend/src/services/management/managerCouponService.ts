import Coupon from '../../models/commerce/Coupon';
import UserCoupon from '../../models/commerce/UserCoupon';
import Order from '../../models/commerce/Order';
import AdminActivityLog from '../../models/analytics/AdminActivityLog';

// ✅ FIX: Thêm đầy đủ các fields
interface CouponData {
    code: string;
    discountType: 'percentage' | 'fixed';  // ✅ Thêm field này
    discountValue: number;
    validFrom: Date;
    validTo: Date;
    minOrderValue: number;
    maxDiscount?: number;  // ✅ Thêm field này
    isActive?: boolean;
    usageLimit?: number;
}

export const createCoupon = async (
    managerId: string,
    data: CouponData,
    ipAddress?: string,
    userAgent?: string
) => {
    // ✅ FIX: Thêm validation đầy đủ
    const { code, discountType, discountValue, validFrom, validTo, minOrderValue } = data;

    // Validate required fields
    if (!code || !discountType || !discountValue || !validFrom || !validTo || minOrderValue === undefined) {
        throw new Error('Missing required fields');
    }

    // Validate discountType
    if (!['percentage', 'fixed'].includes(discountType)) {
        throw new Error('Discount type must be either "percentage" or "fixed"');
    }

    // Validate discountValue
    if (discountValue <= 0) {
        throw new Error('Discount value must be greater than 0');
    }

    // Validate percentage không vượt quá 100%
    if (discountType === 'percentage' && discountValue > 100) {
        throw new Error('Percentage discount cannot exceed 100%');
    }

    // Validate dates
    if (new Date(validFrom) >= new Date(validTo)) {
        throw new Error('Valid from date must be before valid to date');
    }

    // Validate minOrderValue
    if (minOrderValue < 0) {
        throw new Error('Min order value must be non-negative');
    }

    // Validate maxDiscount (nếu có)
    if (data.maxDiscount !== undefined) {
        if (data.maxDiscount <= 0) {
            throw new Error('Max discount must be greater than 0');
        }
        // maxDiscount chỉ áp dụng cho percentage
        if (discountType !== 'percentage') {
            throw new Error('Max discount only applies to percentage discounts');
        }
    }

    // Validate usageLimit
    if (data.usageLimit !== undefined && data.usageLimit < 1) {
        throw new Error('Usage limit must be at least 1');
    }

    // Check duplicate code
    const existingCoupon = await Coupon.findOne({ code: code.toUpperCase() });
    if (existingCoupon) {
        throw new Error('Coupon code already exists');
    }

    // ✅ FIX: Tạo coupon với đầy đủ fields
    const couponData: any = {
        code: code.toUpperCase(),
        discountType,  // ✅ Thêm field
        discountValue,
        validFrom: new Date(validFrom),
        validTo: new Date(validTo),
        minOrderValue,
        isActive: data.isActive !== undefined ? data.isActive : true,
        usageLimit: data.usageLimit || 1
    };

    // Chỉ thêm maxDiscount nếu có giá trị
    if (data.maxDiscount !== undefined && data.maxDiscount > 0) {
        couponData.maxDiscount = data.maxDiscount;
    }

    const coupon = await Coupon.create(couponData);

    await AdminActivityLog.create({
        adminId: managerId,
        action: 'CREATE',
        targetType: 'COUPON',
        targetId: coupon._id,
        details: {
            after: coupon.toObject()
        },
        ipAddress,
        userAgent
    });

    return coupon;
};

export const getAllCoupons = async (filters?: {
    page?: number;
    limit?: number;
    isActive?: boolean;
    search?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}) => {
    const query: any = {};

    if (filters?.isActive !== undefined) {
        query.isActive = filters.isActive;
    }

    if (filters?.search) {
        query.code = { $regex: filters.search, $options: 'i' };
    }

    const page = filters?.page || 1;
    const limit = filters?.limit || 20;
    const skip = (page - 1) * limit;

    const sortBy = filters?.sortBy || 'createdAt';
    const sortOrder = filters?.sortOrder === 'asc' ? 1 : -1;
    const sort: any = { [sortBy]: sortOrder };

    const coupons = await Coupon.find(query)
        .sort(sort)
        .limit(limit)
        .skip(skip);

    const total = await Coupon.countDocuments(query);

    const couponsWithStats = await Promise.all(
        coupons.map(async (coupon) => {
            const usageCount = await UserCoupon.countDocuments({
                couponId: coupon._id,
                used: true
            });

            const orders = await Order.find({
                couponId: coupon._id,
                status: 'completed'
            }).populate('couponId');

            const totalDiscount = orders.reduce((sum, order) => {
                return sum + (order.couponId as any)?.discountValue || 0;
            }, 0);

            return {
                ...coupon.toObject(),
                stats: {
                    usageCount,
                    totalDiscount
                }
            };
        })
    );

    return {
        coupons: couponsWithStats,
        pagination: {
            total,
            page,
            limit,
            pages: Math.ceil(total / limit)
        }
    };
};

export const getCouponById = async (couponId: string) => {
    const coupon = await Coupon.findById(couponId);

    if (!coupon) {
        throw new Error('Coupon not found');
    }

    const usageCount = await UserCoupon.countDocuments({
        couponId: coupon._id,
        used: true
    });

    const orders = await Order.find({
        couponId: coupon._id,
        status: 'completed'
    }).populate('couponId');

    const totalDiscount = orders.reduce((sum, order) => {
        return sum + (order.couponId as any)?.discountValue || 0;
    }, 0);

    return {
        ...coupon.toObject(),
        stats: {
            usageCount,
            totalDiscount
        }
    };
};

export const updateCoupon = async (
    managerId: string,
    couponId: string,
    data: Partial<CouponData>,
    ipAddress?: string,
    userAgent?: string
) => {
    const coupon = await Coupon.findById(couponId);

    if (!coupon) {
        throw new Error('Coupon not found');
    }

    const originalData = coupon.toObject();

    // Validate code
    if (data.code && data.code !== coupon.code) {
        const existingCoupon = await Coupon.findOne({
            code: data.code.toUpperCase(),
            _id: { $ne: couponId }
        });
        if (existingCoupon) {
            throw new Error('Coupon code already exists');
        }
        coupon.code = data.code.toUpperCase();
    }

    // ✅ FIX: Thêm validation cho discountType
    if (data.discountType !== undefined) {
        if (!['percentage', 'fixed'].includes(data.discountType)) {
            throw new Error('Discount type must be either "percentage" or "fixed"');
        }
        (coupon as any).discountType = data.discountType;
    }

    // Validate discountValue
    if (data.discountValue !== undefined) {
        if (data.discountValue <= 0) {
            throw new Error('Discount value must be greater than 0');
        }
        const discountType = data.discountType || (coupon as any).discountType;
        if (discountType === 'percentage' && data.discountValue > 100) {
            throw new Error('Percentage discount cannot exceed 100%');
        }
        coupon.discountValue = data.discountValue;
    }

    // Validate dates
    if (data.validFrom) {
        coupon.validFrom = new Date(data.validFrom);
    }

    if (data.validTo) {
        coupon.validTo = new Date(data.validTo);
    }

    if (coupon.validFrom >= coupon.validTo) {
        throw new Error('Valid from date must be before valid to date');
    }

    // Validate minOrderValue
    if (data.minOrderValue !== undefined) {
        if (data.minOrderValue < 0) {
            throw new Error('Min order value must be non-negative');
        }
        coupon.minOrderValue = data.minOrderValue;
    }

    // ✅ FIX: Thêm xử lý maxDiscount
    if (data.maxDiscount !== undefined) {
        if (data.maxDiscount <= 0) {
            throw new Error('Max discount must be greater than 0');
        }
        (coupon as any).maxDiscount = data.maxDiscount;
    }

    // ✅ FIX: Thêm xử lý usageLimit
    if (data.usageLimit !== undefined) {
        if (data.usageLimit < 1) {
            throw new Error('Usage limit must be at least 1');
        }
        (coupon as any).usageLimit = data.usageLimit;
    }

    // Update isActive
    if (data.isActive !== undefined) {
        coupon.isActive = data.isActive;
    }

    await coupon.save();

    await AdminActivityLog.create({
        adminId: managerId,
        action: 'UPDATE',
        targetType: 'COUPON',
        targetId: coupon._id,
        details: {
            before: originalData,
            after: coupon.toObject(),
            metadata: {
                fieldsChanged: Object.keys(data)
            }
        },
        ipAddress,
        userAgent
    });

    return coupon;
};

export const deleteCoupon = async (
    managerId: string,
    couponId: string,
    ipAddress?: string,
    userAgent?: string
) => {
    const coupon = await Coupon.findById(couponId);

    if (!coupon) {
        throw new Error('Coupon not found');
    }

    const usageCount = await UserCoupon.countDocuments({
        couponId: coupon._id,
        used: true
    });

    if (usageCount > 0) {
        throw new Error('Cannot delete coupon that has been used');
    }

    const couponData = coupon.toObject();

    await Coupon.findByIdAndDelete(couponId);
    await UserCoupon.deleteMany({ couponId });

    await AdminActivityLog.create({
        adminId: managerId,
        action: 'DELETE',
        targetType: 'COUPON',
        targetId: coupon._id,
        details: {
            before: couponData,
            metadata: {
                deletedAt: new Date()
            }
        },
        ipAddress,
        userAgent
    });
};

export const toggleCouponStatus = async (
    managerId: string,
    couponId: string,
    ipAddress?: string,
    userAgent?: string
) => {
    const coupon = await Coupon.findById(couponId);

    if (!coupon) {
        throw new Error('Coupon not found');
    }

    const originalStatus = coupon.isActive;
    coupon.isActive = !coupon.isActive;
    await coupon.save();

    await AdminActivityLog.create({
        adminId: managerId,
        action: 'UPDATE',
        targetType: 'COUPON',
        targetId: coupon._id,
        details: {
            before: { isActive: originalStatus },
            after: { isActive: coupon.isActive },
            metadata: {
                action: coupon.isActive ? 'activated' : 'deactivated'
            }
        },
        ipAddress,
        userAgent
    });

    return coupon;
};

export const getCouponStats = async (couponId: string) => {
    const coupon = await Coupon.findById(couponId);

    if (!coupon) {
        throw new Error('Coupon not found');
    }

    const totalAssigned = await UserCoupon.countDocuments({ couponId });
    const totalUsed = await UserCoupon.countDocuments({ couponId, used: true });
    const totalUnused = totalAssigned - totalUsed;

    const orders = await Order.find({
        couponId,
        status: 'completed'
    }).populate('userId', 'name email');

    const totalDiscount = orders.reduce((sum, order) => {
        return sum + coupon.discountValue;
    }, 0);

    const usersList = await UserCoupon.find({ couponId, used: true })
        .populate('userId', 'name email')
        .limit(100);

    const now = new Date();
    const isExpired = coupon.validTo < now;
    const isActive = coupon.isActive && !isExpired && coupon.validFrom <= now;

    return {
        coupon: coupon.toObject(),
        stats: {
            totalAssigned,
            totalUsed,
            totalUnused,
            usageRate: totalAssigned > 0 ? (totalUsed / totalAssigned * 100).toFixed(2) : 0,
            totalDiscount,
            totalOrders: orders.length,
            isExpired,
            isActive
        },
        recentUsers: usersList.map(uc => ({
            user: uc.userId,
            used: uc.used
        }))
    };
};

export const getAllCouponsStats = async (filters?: {
    startDate?: Date;
    endDate?: Date;
}) => {

    console.log('getAllCouponsStats filters:', filters);

    const coupons = await Coupon.find({});

    const stats = await Promise.all(
        coupons.map(async (coupon) => {
            const totalAssigned = await UserCoupon.countDocuments({ couponId: coupon._id });
            const totalUsed = await UserCoupon.countDocuments({ couponId: coupon._id, used: true });

            const orderQuery: any = {
                couponId: coupon._id,
                status: 'completed'
            };

            if (filters?.startDate || filters?.endDate) {
                orderQuery.orderDate = {};
                if (filters.startDate) orderQuery.orderDate.$gte = filters.startDate;
                if (filters.endDate) orderQuery.orderDate.$lte = filters.endDate;
            }

            const orders = await Order.find(orderQuery);

            console.log(`Coupon ${coupon.code}: found ${orders.length} orders`, orderQuery);

            const totalDiscount = orders.reduce((sum, order) => {
                return sum + (order.discount || 0);
            }, 0);

            return {
                couponId: coupon._id,
                code: coupon.code,
                discountValue: coupon.discountValue,
                isActive: coupon.isActive,
                validFrom: coupon.validFrom,
                validTo: coupon.validTo,
                stats: {
                    totalAssigned,
                    totalUsed,
                    totalUnused: totalAssigned - totalUsed,
                    usageRate: totalAssigned > 0 ? (totalUsed / totalAssigned * 100).toFixed(2) : 0,
                    totalDiscount,
                    totalOrders: orders.length
                }
            };
        })
    );

    const now = new Date();

    const summary = {
        totalCoupons: coupons.length,
        active: coupons.filter(c => c.isActive && c.validTo > now && c.validFrom <= now).length,
        inactive: coupons.filter(c => !c.isActive || c.validTo <= now).length,
        totalAssigned: stats.reduce((sum, s) => sum + s.stats.totalAssigned, 0),
        totalUsed: stats.reduce((sum, s) => sum + s.stats.totalUsed, 0),
        totalDiscount: stats.reduce((sum, s) => sum + s.stats.totalDiscount, 0),
        totalOrders: stats.reduce((sum, s) => sum + s.stats.totalOrders, 0)
    };

    return {
        summary,
        coupons: stats
    };
};