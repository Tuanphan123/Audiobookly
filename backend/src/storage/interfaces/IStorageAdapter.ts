export interface IStorageAdapter {
  upload(file: Express.Multer.File, path: string): Promise<string>;
  delete(path: string): Promise<void>;
  getSignedUrl(path: string, expiresIn?: number): Promise<string>;
  exists(path: string): Promise<boolean>;
  getStream(path: string, range?: { start: number; end?: number }): Promise<{
    stream: NodeJS.ReadableStream;
    contentLength: number;
    contentRange?: string;
    etag: string;
  }>;
}