import Wishlist from '../../models/commerce/Wishlist';
import WishlistItem from '../../models/commerce/WishlistItem';
import PriceAlert from '../../models/commerce/PriceAlert';
import Audiobook from '../../models/content/Audiobook';
import crypto from 'crypto';
import cron from 'node-cron';
import logger from '../../config/logger';

/**
 * Lấy hoặc tạo wishlist cho user
 */
export const getOrCreateWishlist = async (userId: string) => {
  let wishlist = await Wishlist.findOne({ userId });

  if (!wishlist) {
    console.log('📝 Creating new wishlist for user:', userId);
    wishlist = await Wishlist.create({ userId });
  }

  return wishlist;
};

/**
 * Lấy wishlist với tất cả items của user
 */
export const getWishlistWithItems = async (userId: string) => {
  try {
    const wishlist = await getOrCreateWishlist(userId);

    const items = await WishlistItem.find({ wishlistId: wishlist._id })
      .populate({
        path: 'audiobookId',
        select: 'title author price coverImage genre rating totalReviews duration language isFree'
      })
      .sort({ addedAt: -1 });

    const itemsWithDiscount = items.map((item: any) => {
      const audiobook = item.audiobookId;
      const originalPrice = item.originalPrice;
      const currentPrice = audiobook?.price || 0;
      const hasDiscount = currentPrice < originalPrice;
      const discountPercentage = hasDiscount
        ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
        : 0;

      return {
        _id: item._id,
        audiobook,
        addedAt: item.addedAt,
        notifyOnDiscount: item.notifyOnDiscount,
        originalPrice,
        currentPrice,
        hasDiscount,
        discountPercentage
      };
    });

    return {
      wishlist,
      items: itemsWithDiscount,
      totalItems: items.length
    };
  } catch (error: any) {
    console.error('❌ Error getting wishlist:', error);
    throw new Error('Failed to get wishlist: ' + error.message);
  }
};

/**
 * Thêm audiobook vào wishlist
 */
export const addToWishlist = async (userId: string, audiobookId: string) => {
  try {
    console.log('🔍 addToWishlist called:', { userId, audiobookId });

    // Kiểm tra audiobook có tồn tại không
    const audiobook = await Audiobook.findById(audiobookId);
    if (!audiobook) {
      throw new Error('Audiobook not found');
    }

    console.log('✅ Audiobook found:', { 
      id: audiobook._id, 
      title: audiobook.title,
      price: audiobook.price,
      isFree: audiobook.isFree
    });

    // Lấy hoặc tạo wishlist
    const wishlist = await getOrCreateWishlist(userId);
    console.log('✅ Wishlist found/created:', wishlist._id);

    // Kiểm tra đã có trong wishlist chưa
    const existingItem = await WishlistItem.findOne({
      wishlistId: wishlist._id,
      audiobookId
    });

    if (existingItem) {
      throw new Error('Audiobook already in wishlist');
    }

    console.log('📝 Creating wishlist item...');

    // Tạo wishlist item mới
    const wishlistItem = await WishlistItem.create({
      wishlistId: wishlist._id,
      audiobookId,
      originalPrice: audiobook.price,
      notifyOnDiscount: true,
      addedAt: new Date()
    });

    console.log('✅ Wishlist item created:', wishlistItem._id);

    // Populate audiobook info
    const populatedItem = await WishlistItem.findById(wishlistItem._id).populate({
      path: 'audiobookId',
      select: 'title author price coverImage genre rating totalReviews duration language isFree'
    });

    console.log('✅ Item populated and returning');

    return populatedItem;
  } catch (error: any) {
    console.error('❌ Error adding to wishlist:', error);
    throw error;
  }
};

/**
 * Xóa item khỏi wishlist
 */
export const removeFromWishlist = async (userId: string, wishlistItemId: string) => {
  try {
    const wishlist = await Wishlist.findOne({ userId });
    if (!wishlist) {
      throw new Error('Wishlist not found');
    }

    const item = await WishlistItem.findOneAndDelete({
      _id: wishlistItemId,
      wishlistId: wishlist._id
    });

    if (!item) {
      throw new Error('Item not found in wishlist');
    }

    console.log('✅ Item removed from wishlist:', wishlistItemId);

    return { message: 'Item removed from wishlist' };
  } catch (error: any) {
    console.error('❌ Error removing from wishlist:', error);
    throw error;
  }
};

/**
 * Bật/tắt thông báo giảm giá cho item
 */
export const toggleNotification = async (userId: string, wishlistItemId: string) => {
  try {
    const wishlist = await Wishlist.findOne({ userId });
    if (!wishlist) {
      throw new Error('Wishlist not found');
    }

    const item = await WishlistItem.findOne({
      _id: wishlistItemId,
      wishlistId: wishlist._id
    });

    if (!item) {
      throw new Error('Item not found in wishlist');
    }

    item.notifyOnDiscount = !item.notifyOnDiscount;
    await item.save();

    console.log('✅ Notification toggled:', { 
      itemId: wishlistItemId, 
      notifyOnDiscount: item.notifyOnDiscount 
    });

    return item;
  } catch (error: any) {
    console.error('❌ Error toggling notification:', error);
    throw error;
  }
};

/**
 * Tạo link chia sẻ wishlist
 */
export const generateShareToken = async (userId: string) => {
  try {
    const wishlist = await getOrCreateWishlist(userId);

    if (!wishlist.shareToken) {
      wishlist.shareToken = crypto.randomBytes(16).toString('hex');
      wishlist.isPublic = true;
      await wishlist.save();
      console.log('✅ Share token generated:', wishlist.shareToken);
    }

    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const shareUrl = `${baseUrl}/wishlist/shared/${wishlist.shareToken}`;

    return {
      shareToken: wishlist.shareToken,
      shareUrl
    };
  } catch (error: any) {
    console.error('❌ Error generating share token:', error);
    throw new Error('Failed to generate share link');
  }
};

/**
 * Lấy wishlist được chia sẻ
 */
export const getSharedWishlist = async (shareToken: string) => {
  try {
    const wishlist = await Wishlist.findOne({ 
      shareToken, 
      isPublic: true 
    }).populate('userId', 'name');

    if (!wishlist) {
      throw new Error('Wishlist not found or not public');
    }

    const items = await WishlistItem.find({ wishlistId: wishlist._id })
      .populate({
        path: 'audiobookId',
        select: 'title author price coverImage genre rating totalReviews duration language isFree'
      })
      .sort({ addedAt: -1 });

    return {
      wishlist,
      items,
      totalItems: items.length
    };
  } catch (error: any) {
    console.error('❌ Error getting shared wishlist:', error);
    throw error;
  }
};

/**
 * Thu hồi link chia sẻ
 */
export const revokeShareToken = async (userId: string) => {
  try {
    const wishlist = await Wishlist.findOne({ userId });
    if (!wishlist) {
      throw new Error('Wishlist not found');
    }

    wishlist.shareToken = undefined;
    wishlist.isPublic = false;
    await wishlist.save();

    console.log('✅ Share link revoked for user:', userId);

    return { message: 'Share link revoked' };
  } catch (error: any) {
    console.error('❌ Error revoking share link:', error);
    throw new Error('Failed to revoke share link');
  }
};

/**
 * Lấy danh sách cảnh báo giảm giá
 */
export const getPriceAlerts = async (userId: string) => {
  try {
    const alerts = await PriceAlert.find({ 
      userId, 
      notified: false 
    })
      .populate({
        path: 'audiobookId',
        select: 'title author price coverImage genre rating'
      })
      .sort({ createdAt: -1 });

    console.log('✅ Price alerts found:', alerts.length);

    return alerts;
  } catch (error: any) {
    console.error('❌ Error getting price alerts:', error);
    throw new Error('Failed to get price alerts');
  }
};

/**
 * Đánh dấu cảnh báo đã đọc
 */
export const markAlertAsRead = async (userId: string, alertId: string) => {
  try {
    const alert = await PriceAlert.findOne({ 
      _id: alertId, 
      userId 
    });

    if (!alert) {
      throw new Error('Alert not found');
    }

    alert.notified = true;
    await alert.save();

    console.log('✅ Alert marked as read:', alertId);

    return alert;
  } catch (error: any) {
    console.error('❌ Error marking alert as read:', error);
    throw error;
  }
};

/**
 * Kiểm tra thay đổi giá và tạo cảnh báo
 */
export const checkPriceChanges = async () => {
  try {
    console.log('🔍 Starting price check...');

    const items = await WishlistItem.find({ notifyOnDiscount: true })
      .populate('audiobookId')
      .populate('wishlistId');

    let alertsCreated = 0;

    for (const item of items) {
      const audiobook = item.audiobookId as any;
      const wishlist = item.wishlistId as any;

      if (!audiobook || !wishlist) continue;

      const currentPrice = audiobook.price;
      const originalPrice = item.originalPrice;

      // Nếu giá giảm
      if (currentPrice < originalPrice) {
        const discountPercentage = Math.round(((originalPrice - currentPrice) / originalPrice) * 100);

        // Chỉ tạo alert nếu giảm >= 10%
        if (discountPercentage >= 10) {
          const existingAlert = await PriceAlert.findOne({
            userId: wishlist.userId,
            audiobookId: audiobook._id,
            notified: false
          });

          if (!existingAlert) {
            await PriceAlert.create({
              userId: wishlist.userId,
              audiobookId: audiobook._id,
              originalPrice,
              currentPrice,
              discountPercentage
            });
            alertsCreated++;
          }
        }
      }
    }

    console.log(`✅ Price check completed. Alerts created: ${alertsCreated}`);
  } catch (error: any) {
    console.error('❌ Error checking price changes:', error);
    throw error;
  }
};

/**
 * Khởi động scheduler kiểm tra giá
 * Chạy mỗi 6 giờ
 */
export const startPriceCheckScheduler = () => {
  cron.schedule('0 */6 * * *', async () => {
    try {
      logger.info('🕐 Running scheduled price check...');
      await checkPriceChanges();
      logger.info('✅ Scheduled price check completed');
    } catch (error) {
      logger.error('❌ Scheduled price check failed:', error);
    }
  });
  
  console.log('✅ Price check scheduler started (runs every 6 hours)');
};