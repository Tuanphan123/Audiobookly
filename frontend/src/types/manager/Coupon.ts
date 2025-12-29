export interface Coupon {
    _id: string;
    code: string;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
    validFrom: string;
    validTo: string;
    minOrderValue: number;
    maxDiscount?: number;
    usageLimit: number;
    usedCount: number;
    isActive: boolean;
    stats?: {
        usageCount: number;
        totalDiscount: number;
    };
}