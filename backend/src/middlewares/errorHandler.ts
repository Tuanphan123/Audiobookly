
import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger';

export const errorHandler = (
    err: Error,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    logger.error(`Error: ${err.message}`, { stack: err.stack, url: req.originalUrl, method: req.method });

    res.status(500).json({
        success: false,
        message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message
    });
};