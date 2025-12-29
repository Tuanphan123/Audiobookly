import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { IStorageAdapter } from '../interfaces/IStorageAdapter';
import { STORAGE_CONFIG } from '../../config/storage';

export class LocalStorageAdapter implements IStorageAdapter {
  private uploadDir: string;
  private baseUrl: string;

  constructor() {
    this.uploadDir = STORAGE_CONFIG.local.uploadDir;
    this.baseUrl = STORAGE_CONFIG.local.baseUrl;
    this.ensureDirectoryExists(this.uploadDir);
  }

  private ensureDirectoryExists(dir: string): void {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  async upload(file: Express.Multer.File, relativePath: string): Promise<string> {
    const fullPath = path.join(this.uploadDir, relativePath);
    this.ensureDirectoryExists(path.dirname(fullPath));

    if (file.path) {
      fs.renameSync(file.path, fullPath);
    } else {
      fs.writeFileSync(fullPath, file.buffer);
    }

    return `/${relativePath}`;
  }

  async delete(relativePath: string): Promise<void> {
    const fullPath = path.join(this.uploadDir, relativePath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }

  async getSignedUrl(relativePath: string, expiresIn: number = 3600): Promise<string> {
    const token = crypto.randomBytes(32).toString('hex');
    const expires = Date.now() + expiresIn * 1000;
    return `${this.baseUrl}/${relativePath}?token=${token}&expires=${expires}`;
  }

  async exists(relativePath: string): Promise<boolean> {
    const cleanPath = relativePath.replace(/^\/+/, '').replace(/^uploads\//, '');
    const fullPath = path.join(this.uploadDir, cleanPath);
    return fs.existsSync(fullPath);
  }

  async getStream(relativePath: string, range?: { start: number; end?: number }) {
    // Remove leading slash và 'uploads/' prefix
    const cleanPath = relativePath.replace(/^\/+/, '').replace(/^uploads\//, '');
    const fullPath = path.join(this.uploadDir, cleanPath);
    
    if (!fs.existsSync(fullPath)) {
      throw new Error(`File not found: ${fullPath}`);
    }

    const stats = fs.statSync(fullPath);
    const etag = crypto.createHash('md5').update(stats.mtime.toISOString()).digest('hex');

    if (range) {
      const start = range.start;
      const end = range.end || stats.size - 1;
      const contentLength = end - start + 1;

      return {
        stream: fs.createReadStream(fullPath, { start, end }),
        contentLength,
        contentRange: `bytes ${start}-${end}/${stats.size}`,
        etag
      };
    }

    return {
      stream: fs.createReadStream(fullPath),
      contentLength: stats.size,
      etag
    };
  }
}