import { createNotification, notifyAllManagers } 
from '../services/management/notificationService';

export const notifyNewOrder = async (orderId: string, customerId: string, customerName: string) => {
  await notifyAllManagers(
    'order',
    '🛒 Đơn hàng mới',
    `Khách hàng ${customerName} vừa đặt đơn hàng mới`,
    orderId,
    'Order'
  );
};

/**
 * Thông báo khi đơn hàng được thanh toán
 */
export const notifyOrderPaid = async (orderId: string, customerId: string) => {
  await createNotification({
    recipientId: customerId,
    recipientRole: 'customer',
    type: 'order',
    title: '✅ Thanh toán thành công',
    message: 'Đơn hàng của bạn đã được thanh toán thành công',
    relatedId: orderId,
    relatedModel: 'Order'
  });
};

/**
 * Thông báo khi có review mới
 */
export const notifyNewReview = async (
  audiobookId: string,
  authorId: string,
  reviewerName: string,
  rating: number
) => {
  await createNotification({
    recipientId: authorId,
    recipientRole: 'author',
    type: 'review',
    title: '⭐ Review mới',
    message: `${reviewerName} đã đánh giá ${rating} sao cho audiobook của bạn`,
    relatedId: audiobookId,
    relatedModel: 'Audiobook'
  });
};

/**
 * Thông báo khi review bị báo cáo
 */
export const notifyReviewReported = async (
  reviewId: string,
  reason: string
) => {
  const reasonLabels: { [key: string]: string } = {
    spam: 'Spam',
    inappropriate: 'Không phù hợp',
    offensive: 'Xúc phạm',
    fake: 'Giả mạo',
    other: 'Khác'
  };

  await notifyAllManagers(
    'report',
    '🚨 Báo cáo review mới',
    `Một review đã bị báo cáo với lý do: ${reasonLabels[reason]}`,
    reviewId,
    'ReviewReport'
  );
};

/**
 * Thông báo khi audiobook được duyệt
 */
export const notifyAudiobookApproved = async (
  audiobookId: string,
  authorId: string,
  audiobookTitle: string
) => {
  await createNotification({
    recipientId: authorId,
    recipientRole: 'author',
    type: 'audiobook',
    title: '✅ Audiobook đã được duyệt',
    message: `Audiobook "${audiobookTitle}" của bạn đã được phê duyệt và xuất bản`,
    relatedId: audiobookId,
    relatedModel: 'Audiobook'
  });
};

/**
 * Thông báo khi audiobook bị từ chối
 */
export const notifyAudiobookRejected = async (
  audiobookId: string,
  authorId: string,
  audiobookTitle: string,
  reason?: string
) => {
  await createNotification({
    recipientId: authorId,
    recipientRole: 'author',
    type: 'audiobook',
    title: '❌ Audiobook bị từ chối',
    message: `Audiobook "${audiobookTitle}" đã bị từ chối. ${reason ? `Lý do: ${reason}` : ''}`,
    relatedId: audiobookId,
    relatedModel: 'Audiobook'
  });
};

/**
 * Thông báo khi có audiobook mới chờ duyệt
 */
export const notifyNewAudiobookPending = async (
  audiobookId: string,
  authorName: string,
  audiobookTitle: string
) => {
  await notifyAllManagers(
    'audiobook',
    '📚 Audiobook mới chờ duyệt',
    `${authorName} đã gửi audiobook "${audiobookTitle}" chờ phê duyệt`,
    audiobookId,
    'Audiobook'
  );
};

/**
 * Thông báo hệ thống
 */
export const notifySystem = async (
  recipientId: string,
  recipientRole: 'customer' | 'author' | 'manager' | 'admin',
  title: string,
  message: string
) => {
  await createNotification({
    recipientId,
    recipientRole,
    type: 'system',
    title,
    message
  });
};