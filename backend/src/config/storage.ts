export const STORAGE_CONFIG = {
  provider: (process.env.STORAGE_PROVIDER || 'local') as 'local' | 's3',
  local: {
    uploadDir: process.env.UPLOAD_DIR || 'uploads',
    baseUrl: process.env.BASE_URL || 'http://localhost:5000'
  },
  s3: {
    endpoint: process.env.S3_ENDPOINT,
    region: process.env.S3_REGION || 'us-east-1',
    bucket: process.env.S3_BUCKET || '',
    accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
    signedUrlExpires: parseInt(process.env.S3_SIGNED_URL_EXPIRES || '3600')
  }
};