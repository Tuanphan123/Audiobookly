import crypto from 'crypto';
import querystring from 'qs';
import { VNPAY_CONFIG } from '../../config/vnpay';
import Order from '../../models/commerce/Order';
import logger from '../../config/logger';

class VNPayService {
  createPaymentUrl(orderId: string, amount: number, orderInfo: string, ipAddr: string, locale: string = 'vn') {
    const date = new Date();
    const createDate = this.formatDate(date);
    const expireDate = this.formatDate(new Date(date.getTime() + 15 * 60 * 1000));

    // Generate unique vnpayOrderId
    const vnpayOrderId = `VNP${Date.now()}${Math.floor(Math.random() * 1000)}`;

    let vnpParams: any = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: VNPAY_CONFIG.tmnCode,
      vnp_Locale: locale === 'en' ? 'en' : 'vn',
      vnp_CurrCode: 'VND',
      vnp_TxnRef: vnpayOrderId,  // Use vnpayOrderId instead of orderId
      vnp_OrderInfo: orderInfo,
      vnp_OrderType: 'other',
      vnp_Amount: Math.round(amount * 100),
      vnp_ReturnUrl: VNPAY_CONFIG.returnUrl,
      vnp_IpAddr: ipAddr,
      vnp_CreateDate: createDate,
      vnp_ExpireDate: expireDate
    };

    vnpParams = this.sortObject(vnpParams);

    const signData = querystring.stringify(vnpParams, { encode: false });
    const hmac = crypto.createHmac('sha512', VNPAY_CONFIG.hashSecret);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');
    vnpParams['vnp_SecureHash'] = signed;

    const paymentUrl = VNPAY_CONFIG.url + '?' + querystring.stringify(vnpParams, { encode: false });

    logger.info('VNPay Payment URL created:', { orderId, vnpayOrderId, amount, paymentUrl });

    return {
      paymentUrl,
      vnpayOrderId  // Return vnpayOrderId to save in order
    };
  }

  verifyReturnUrl(vnpParams: any): {
    isValid: boolean;
    message?: string;
    txnRef?: string;
    responseCode?: string;
    transactionNo?: string;
  } {
    const secureHash = vnpParams['vnp_SecureHash'];
    delete vnpParams['vnp_SecureHash'];
    delete vnpParams['vnp_SecureHashType'];

    const sortedParams = this.sortObject(vnpParams);
    const signData = querystring.stringify(sortedParams, { encode: false });
    const hmac = crypto.createHmac('sha512', VNPAY_CONFIG.hashSecret);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    if (secureHash === signed) {
      return {
        isValid: true,
        txnRef: vnpParams['vnp_TxnRef'],
        responseCode: vnpParams['vnp_ResponseCode'],
        transactionNo: vnpParams['vnp_TransactionNo'] || vnpParams['vnp_TransactionId']
      };
    } else {
      return {
        isValid: false,
        message: 'Invalid signature'
      };
    }
  }

  async verifyIpnUrl(vnpParams: any): Promise<{ RspCode: string; Message: string }> {
    const secureHash = vnpParams['vnp_SecureHash'];
    const orderId = vnpParams['vnp_TxnRef'];
    const rspCode = vnpParams['vnp_ResponseCode'];

    delete vnpParams['vnp_SecureHash'];
    delete vnpParams['vnp_SecureHashType'];

    const sortedParams = this.sortObject(vnpParams);
    const signData = querystring.stringify(sortedParams, { encode: false });
    const hmac = crypto.createHmac('sha512', VNPAY_CONFIG.hashSecret);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    try {
      const order = await Order.findOne({ vnpayOrderId: orderId });

      if (!order) {
        return { RspCode: '01', Message: 'Order not found' };
      }

      const amountPaid = parseInt(vnpParams['vnp_Amount']) / 100;
      if (amountPaid !== order.total) {
        return { RspCode: '04', Message: 'Invalid amount' };
      }

      if (order.paymentStatus === 'paid') {
        return { RspCode: '02', Message: 'Order already confirmed' };
      }

      if (secureHash === signed) {
        if (rspCode === '00') {
          order.status = 'completed';
          order.paymentStatus = 'paid';
          await order.save();

          return { RspCode: '00', Message: 'Success' };
        } else {
          order.status = 'failed';
          order.paymentStatus = 'failed';
          await order.save();

          return { RspCode: '00', Message: 'Success' };
        }
      } else {
        return { RspCode: '97', Message: 'Invalid signature' };
      }
    } catch (error) {
      logger.error('Error in VNPay IPN:', error);
      return { RspCode: '99', Message: 'Unknown error' };
    }
  }

  async createQRPayment(
    orderId: string,
    amount: number,
    orderInfo: string,
    ipAddr: string,
    locale: string = 'vn'
  ) {
    const date = new Date();
    const createDate = this.formatDate(date);
    const expireDate = this.formatDate(new Date(date.getTime() + 15 * 60 * 1000));

    // Generate unique vnpayOrderId
    const vnpayOrderId = `VNP${Date.now()}${Math.floor(Math.random() * 1000)}`;

    let vnpParams: any = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: VNPAY_CONFIG.tmnCode,
      vnp_Locale: locale === 'en' ? 'en' : 'vn',
      vnp_CurrCode: 'VND',
      vnp_TxnRef: vnpayOrderId,
      vnp_OrderInfo: orderInfo,
      vnp_OrderType: 'other',
      vnp_Amount: Math.round(amount * 100),
      vnp_ReturnUrl: VNPAY_CONFIG.returnUrl,
      vnp_IpAddr: ipAddr,
      vnp_CreateDate: createDate,
      vnp_ExpireDate: expireDate,
      // ⭐ QUAN TRỌNG: Thêm bankCode rỗng để VNPay hiển thị QR
      vnp_BankCode: ''
    };

    vnpParams = this.sortObject(vnpParams);

    const signData = querystring.stringify(vnpParams, { encode: false });
    const hmac = crypto.createHmac('sha512', VNPAY_CONFIG.hashSecret);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');
    vnpParams['vnp_SecureHash'] = signed;

    const paymentUrl = VNPAY_CONFIG.url + '?' + querystring.stringify(vnpParams, { encode: false });

    // ✅ Tạo QR Code từ payment URL
    let qrCodeBase64: string;
    try {
      qrCodeBase64 = await QRCode.toDataURL(paymentUrl, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });
    } catch (error) {
      logger.error('QR Code generation failed:', error);
      throw new Error('Failed to generate QR code');
    }

    logger.info('VNPay QR Payment created:', {
      orderId,
      vnpayOrderId,
      amount,
      qrGenerated: true
    });

    return {
      paymentUrl,
      qrCode: qrCodeBase64, // Base64 image string
      vnpayOrderId,
      expiresIn: 900 // 15 minutes in seconds
    };
  }

  private sortObject(obj: any) {
    const sorted: any = {};
    const keys = Object.keys(obj).sort();
    keys.forEach(key => {
      sorted[key] = obj[key];
    });
    return sorted;
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');
    const second = String(date.getSeconds()).padStart(2, '0');
    return `${year}${month}${day}${hour}${minute}${second}`;
  }
}

export default new VNPayService();