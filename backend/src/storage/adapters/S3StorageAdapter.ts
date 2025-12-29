import { S3Client, PutObjectCommand, DeleteObjectCommand, HeadObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { IStorageAdapter } from '../interfaces/IStorageAdapter';
import { STORAGE_CONFIG } from '../../config/storage';
import { Readable } from 'stream';
import * as fs from 'fs';

export class S3StorageAdapter implements IStorageAdapter {
  private client: S3Client;
  private bucket: string;

  constructor() {
    const config = STORAGE_CONFIG.s3;
    this.client = new S3Client({
      region: config.region,
      ...(config.endpoint ? { endpoint: config.endpoint } : {}),
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey
      }
    });
    this.bucket = config.bucket;
  }

  async upload(file: Express.Multer.File, key: string): Promise<string> {
    const buffer = file.buffer || fs.readFileSync(file.path);
    
    await this.client.send(new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: buffer,
      ContentType: file.mimetype
    }));

    return key;
  }

  async delete(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: key
    }));
  }

  async getSignedUrl(key: string, expiresIn: number = STORAGE_CONFIG.s3.signedUrlExpires): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key
    });

    return await getSignedUrl(this.client, command, { expiresIn });
  }

  async exists(key: string): Promise<boolean> {
    try {
      await this.client.send(new HeadObjectCommand({
        Bucket: this.bucket,
        Key: key
      }));
      return true;
    } catch {
      return false;
    }
  }

  async getStream(key: string, range?: { start: number; end?: number }) {
    const rangeHeader = range ? `bytes=${range.start}-${range.end || ''}` : undefined;

    const response = await this.client.send(new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Range: rangeHeader
    }));

    const contentLength = response.ContentLength || 0;
    const etag = response.ETag || '';
    const contentRange = response.ContentRange;

    return {
      stream: response.Body as Readable,
      contentLength,
      ...(contentRange !== undefined ? { contentRange } : {}),
      etag
    };
  }
}