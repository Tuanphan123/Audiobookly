import type { Response } from 'express';
import type { AuthRequest } from '../../middlewares/authMiddleware';
import * as couponService from '../../services/commerce/couponService';
import * as cartService from '../../services/commerce/cartService';

export const applyCouponController = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.userId as string;
        const { code, subtotal } = req.body;

        if (!code) {
            return res.status(400).json({ success: false, message: 'Coupon code is required' });
        }

        let calculatedSubtotal = subtotal;

        if (!calculatedSubtotal) {
            const cartSummary = await cartService.getCartSummary(userId);
            calculatedSubtotal = cartSummary.subtotal;
        }

        const result = await couponService.applyCoupon(code, userId, calculatedSubtotal);

        res.status(200).json({
            success: true,
            message: 'Coupon applied successfully',
            data: result
        });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getUserCouponsController = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.userId as string;
        const coupons = await couponService.getUserCoupons(userId);

        res.status(200).json({
            success: true,
            data: coupons
        });
    } catch (error: any) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const validateCouponController = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.userId as string;
        const { code, subtotal } = req.body;

        if (!code) {
            return res.status(400).json({ success: false, message: 'Coupon code is required' });
        }

        let calculatedSubtotal = subtotal;

        if (!calculatedSubtotal) {
            const cartSummary = await cartService.getCartSummary(userId);
            calculatedSubtotal = cartSummary.subtotal;
        }

        const coupon = await couponService.validateCoupon(code, userId, calculatedSubtotal);

        res.status(200).json({
            success: true,
            message: 'Coupon is valid',
            data: {
                code: coupon.code,
                discountType: coupon.discountType,
                discountValue: coupon.discountValue,
                minOrderValue: coupon.minOrderValue,
                maxDiscount: coupon.maxDiscount
            }
        });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};