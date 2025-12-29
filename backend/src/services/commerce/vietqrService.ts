import crypto from 'crypto';
import https from 'https';

interface VietQRConfig {
  clientId: string;
  apiKey: string;
  apiUrl: string;
}

interface GenerateQRParams {
  accountNo: string;
  accountName: string;
  amount: number;
  description: string;
}

class VietQRService {
  private config: VietQRConfig;

  constructor() {
    this.config = {
      clientId: process.env.VIETQR_CLIENT_ID || '',
      apiKey: process.env.VIETQR_API_KEY || '',
      apiUrl: process.env.VIETQR_API_URL || 'https://api.vietqr.io'
    };
  }

  /**
   * Tạo QR code với VietQR API
   */
  async generateQR(params: GenerateQRParams): Promise<{ qrCode: string; qrString: string }> {
    return new Promise((resolve, reject) => {
      const postData = JSON.stringify({
        accountNo: params.accountNo,
        accountName: params.accountName,
        acqId: 970436, // Mã ngân hàng Vietcombank
        amount: Math.round(params.amount),
        addInfo: params.description,
        format: 'text',
        template: 'compact'
      });

      const url = new URL(`${this.config.apiUrl}/v2/generate`);
      
      const options = {
        hostname: url.hostname,
        port: url.port || 443,
        path: url.pathname,
        method: 'POST',
        headers: {
          'x-client-id': this.config.clientId,
          'x-api-key': this.config.apiKey,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData)
        }
      };

      const req = https.request(options, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          try {
            const response = JSON.parse(data);
            
            if (response.code === '00') {
              resolve({
                qrCode: response.data.qrDataURL,
                qrString: response.data.qrCode
              });
            } else {
              reject(new Error(response.desc || 'Failed to generate QR code'));
            }
          } catch (error: any) {
            reject(new Error('Failed to parse response'));
          }
        });
      });

      req.on('error', (error) => {
        console.error('VietQR API error:', error.message);
        reject(new Error('Failed to generate QR code'));
      });

      req.write(postData);
      req.end();
    });
  }

  /**
   * Tạo URL QR đơn giản (không cần API)
   */
  generateQRUrl(params: GenerateQRParams): string {
    const bankId = 'VCB'; // hoặc 970436
    const encodedAccountName = encodeURIComponent(params.accountName);
    const amount = Math.round(params.amount);
    const description = encodeURIComponent(params.description);

    return `https://img.vietqr.io/image/${bankId}-${params.accountNo}-compact.png?amount=${amount}&addInfo=${description}&accountName=${encodedAccountName}`;
  }

  /**
   * Verify webhook signature từ VietQR
   */
  verifyWebhookSignature(payload: any, signature: string): boolean {
    try {
      const dataString = JSON.stringify(payload);
      const hash = crypto
        .createHmac('sha256', this.config.apiKey)
        .update(dataString)
        .digest('hex');

      return hash === signature;
    } catch (error) {
      console.error('Signature verification error:', error);
      return false;
    }
  }

  /**
   * Parse webhook data
   */
  parseWebhookData(payload: any) {
    return {
      transactionId: payload.data?.id || '',
      orderId: payload.data?.description || '',
      amount: payload.data?.amount || 0,
      bankAccount: payload.data?.accountNo || '',
      status: payload.data?.status || '',
      transactionDate: payload.data?.when || new Date()
    };
  }
}

export default new VietQRService();