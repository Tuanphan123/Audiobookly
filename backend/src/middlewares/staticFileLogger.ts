import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger';
import fs from 'fs';
import path from 'path';

export const staticFileLogger = (req: Request, res: Response, next: NextFunction) => {
  // Chỉ log cho requests đến static files
  if (req.url.includes('/uploads/') || req.url.includes('/images/') || req.url.includes('/audio/')) {
    const originalSend = res.send;
    
    res.send = function(data: any) {
      if (res.statusCode === 404) {
        // Log file path để debug
        const requestedPath = path.join(process.cwd(), 'uploads', req.url.replace(/\/uploads\/|\/images\/|\/audio\//, ''));
        logger.warn(`Static file not found: ${req.url}`);
        logger.warn(`Looking for: ${requestedPath}`);
        logger.warn(`File exists: ${fs.existsSync(requestedPath)}`);
        
        // List files in directory
        const dir = path.dirname(requestedPath);
        if (fs.existsSync(dir)) {
          const files = fs.readdirSync(dir);
          logger.warn(`Files in directory: ${files.join(', ')}`);
        }
      }
      return originalSend.call(this, data);
    };
  }
  
  next();
};