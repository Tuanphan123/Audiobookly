import Coupon from '../../models/commerce/Coupon';
import UserCoupon from '../../models/commerce/UserCoupon';

export const validateCoupon = async (code: string, userId: string, subtotal: number) => {
    const coupon = await Coupon.findOne({
        code: code.toUpperCase(),
        isActive: true
    });

    if (!coupon) {
        throw new Error('Invalid coupon code');
    }

    const now = new Date();
    if (now < coupon.validFrom || now > coupon.validTo) {
        throw new Error('Coupon has expired or not yet valid');
    }

    if (subtotal < coupon.minOrderValue) {
        throw new Error(`Minimum order value is ${coupon.minOrderValue}`);
    }

    if (coupon.usedCount >= coupon.usageLimit) {
        throw new Error('Coupon usage limit reached');
    }

    let userCoupon = await UserCoupon.findOne({ userId, couponId: coupon._id });

    if (userCoupon && userCoupon.usedCount >= coupon.usageLimit) {
        throw new Error('You have reached the usage limit for this coupon');
    }

    return coupon;
};

export const applyCoupon = async (code: string, userId: string, subtotal: number) => {
    const coupon = await validateCoupon(code, userId, subtotal);

    let discount = 0;

    if (coupon.discountType === 'percentage') {
        discount = (subtotal * coupon.discountValue) / 100;

        if (coupon.maxDiscount && discount > coupon.maxDiscount) {
            discount = coupon.maxDiscount;
        }
    } else {
        discount = coupon.discountValue;
    }

    discount = Math.min(discount, subtotal);

    return {
        couponId: coupon._id,
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        discount: Math.round(discount),
        maxDiscount: coupon.maxDiscount
    };
};

export const incrementCouponUsage = async (couponId: string, userId: string) => {
    await Coupon.findByIdAndUpdate(couponId, { $inc: { usedCount: 1 } });

    let userCoupon = await UserCoupon.findOne({ userId, couponId });

    if (!userCoupon) {
        userCoupon = await UserCoupon.create({
            userId,
            couponId,
            usedCount: 1,
            lastUsedAt: new Date()
        });
    } else {
        userCoupon.usedCount += 1;
        userCoupon.lastUsedAt = new Date();
        await userCoupon.save();
    }

    return userCoupon;
};

export const getUserCoupons = async (userId: string) => {
    const now = new Date();

    const availableCoupons = await Coupon.find({
        isActive: true,
        validFrom: { $lte: now },
        validTo: { $gte: now }
    }).select('code discountType discountValue minOrderValue maxDiscount validFrom validTo usageLimit usedCount');

    const userCoupons = await UserCoupon.find({ userId }).select('couponId usedCount');
    const userCouponMap = new Map(userCoupons.map(uc => [uc.couponId.toString(), uc.usedCount]));

    const couponsWithUsage = availableCoupons.map(coupon => ({
        ...coupon.toObject(),
        userUsedCount: userCouponMap.get(coupon._id.toString()) || 0,
        canUse: (coupon.usedCount < coupon.usageLimit) &&
            ((userCouponMap.get(coupon._id.toString()) || 0) < coupon.usageLimit)
    }));

    return couponsWithUsage;
};