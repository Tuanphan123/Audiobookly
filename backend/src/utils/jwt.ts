import jwt, {type SignOptions} from 'jsonwebtoken';
import { JWT_CONFIG } from '../config/jwt';

export const generateAccessToken = (userId: string) => {
    const options: SignOptions = { expiresIn: JWT_CONFIG.ACCESS_EXPIRES };
    return jwt.sign({ userId }, JWT_CONFIG.ACCESS_SECRET, options);
};

export const generateRefreshToken = (userId: string) => {
    const options: SignOptions = { expiresIn: JWT_CONFIG.REFRESH_EXPIRES };
  return jwt.sign({ userId }, JWT_CONFIG.REFRESH_SECRET, options);
};

export const generateResetToken = (userId: string) => {
  const options: SignOptions = { expiresIn: JWT_CONFIG.RESET_EXPIRES };
  return jwt.sign({ userId, type: 'reset' }, JWT_CONFIG.RESET_SECRET, options);
};

export const verifyAccessToken = (token: string) => {
  return jwt.verify(token, JWT_CONFIG.ACCESS_SECRET);
};

export const verifyRefreshToken = (token: string) => {
  return jwt.verify(token, JWT_CONFIG.REFRESH_SECRET);
};

export const verifyResetToken = (token: string) => {
  return jwt.verify(token, JWT_CONFIG.RESET_SECRET);
};