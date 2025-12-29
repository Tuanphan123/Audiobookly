import mongoose from 'mongoose';
import Coupon from '../models/commerce/Coupon';
import { connectDB } from '../config/database';

async function createCoupons() {
    await connectDB();

    const coupons = [
        {
            code: 'WELCOME10',
            discountType: 'percentage',
            discountValue: 10,
            validFrom: new Date('2024-01-01'),
            validTo: new Date('2025-12-31'),
            minOrderValue: 50000,
            maxDiscount: 100000,
            usageLimit: 1000,
            isActive: true
        },
        {
            code: 'SAVE20K',
            discountType: 'fixed',
            discountValue: 20000,
            validFrom: new Date('2024-01-01'),
            validTo: new Date('2025-12-31'),
            minOrderValue: 100000,
            usageLimit: 500,
            isActive: true
        },
        {
            code: 'MEGA50',
            discountType: 'percentage',
            discountValue: 50,
            validFrom: new Date('2024-01-01'),
            validTo: new Date('2025-12-31'),
            minOrderValue: 200000,
            maxDiscount: 500000,
            usageLimit: 100,
            isActive: true
        },
        {
            code: 'NEWUSER',
            discountType: 'percentage',
            discountValue: 15,
            validFrom: new Date('2024-01-01'),
            validTo: new Date('2025-12-31'),
            minOrderValue: 0,
            maxDiscount: 50000,
            usageLimit: 10000,
            isActive: true
        }
    ];

    try {
        for (const couponData of coupons) {
            const existing = await Coupon.findOne({ code: couponData.code });
            if (existing) {
                console.log(`Coupon ${couponData.code} already exists`);
                continue;
            }

            const coupon = await Coupon.create(couponData);
            console.log(`Created coupon: ${coupon.code}`);
        }

        console.log('All coupons created successfully!');
    } catch (error) {
        console.error('Error creating coupons:', error);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
}

createCoupons();