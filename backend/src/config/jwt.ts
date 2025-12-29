export const JWT_CONFIG = {
  ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || 'access_secret_key',
  REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'refresh_secret_key',
  RESET_SECRET: process.env.JWT_RESET_SECRET || 'reset_secret_key',
  ACCESS_EXPIRES: 900,
  REFRESH_EXPIRES: 604800,
  RESET_EXPIRES: 900
};