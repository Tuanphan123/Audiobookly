import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import PageView from '../models/analytics/PageView';
import { AuthRequest } from './authMiddleware';

export interface TrackingRequest extends AuthRequest {
    sessionId?: string;
}

export const sessionMiddleware = (req: TrackingRequest, res: Response, next: NextFunction) => {
    const existingSessionId = req.cookies?.sessionId;

    if (existingSessionId) {
        req.sessionId = existingSessionId;
    } else {
        req.sessionId = uuidv4();
        res.cookie('sessionId', req.sessionId, {
            maxAge: 30 * 24 * 60 * 60 * 1000,
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax'
        });
    }

    next();
};

export const autoTrackPageView = (req: TrackingRequest, res: Response, next: NextFunction) => {
    const page = req.originalUrl;
    const sessionId = req.sessionId || uuidv4();
    const referrer = req.get('referer');
    const userAgent = req.get('user-agent');
    const ipAddress = req.ip;

    PageView.create({
        sessionId,
        page,
        referrer,
        userAgent,
        ipAddress
    }).catch(err => {
        console.error('Auto page view tracking error:', err);
    });

    next();
};