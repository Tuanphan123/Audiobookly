import { IStorageAdapter } from './interfaces/IStorageAdapter';
import { LocalStorageAdapter } from './adapters/LocalStorageAdapter';
import { S3StorageAdapter } from './adapters/S3StorageAdapter';
import { STORAGE_CONFIG } from '../config/storage';

export class StorageFactory {
  private static instance: IStorageAdapter;

  static getAdapter(): IStorageAdapter {
    if (!this.instance) {
      this.instance = STORAGE_CONFIG.provider === 's3' 
        ? new S3StorageAdapter() 
        : new LocalStorageAdapter();
    }
    return this.instance;
  }
}