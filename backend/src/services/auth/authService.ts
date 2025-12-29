import User from '../../models/user/User';
import RefreshToken from '../../models/user/RefreshToken';
import TempPassword from '../../models/user/TempPassword';
import { hashPassword, comparePassword } from '../../utils/bcrypt';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../../utils/jwt';
import ResetToken from '../../models/user/ResetToken';
import { generateResetToken, verifyResetToken } from '../../utils/jwt';
import { isValidEmail, isValidPassword, isValidName } from '../../utils/validation';
import { sendPasswordResetEmail, sendWelcomeEmail } from '../management/emailService';

export const register = async (name: string, email: string, password: string) => {
  // Validate name
  if (!isValidName(name)) {
    throw new Error('Name must be between 2 and 100 characters');
  }

  // Validate email
  if (!isValidEmail(email)) {
    throw new Error('Invalid email format');
  }

  // Validate password
  if (!isValidPassword(password)) {
    throw new Error('Password must be at least 8 characters long');
  }

  // Check existing user
  const existingUser = await User.findOne({ email });
  if (existingUser) throw new Error('Email already exists');

  // Hash password
  const hashedPassword = await hashPassword(password);

  // Create user
  const user = await User.create({ name: name.trim(), email: email.toLowerCase(), password: hashedPassword });

  // Send welcome email (non-blocking)
  sendWelcomeEmail(user.email, user.name).catch(err => {
    console.error('Error sending welcome email:', err);
  });

  return { userId: user._id.toString(), name: user.name, email: user.email };
};

export const login = async (email: string, password: string) => {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) throw new Error('Invalid email or password');

  const isMatch = await comparePassword(password, user.password);
  if (!isMatch) throw new Error('Invalid email or password');

  const accessToken = generateAccessToken(user._id.toString());
  const refreshToken = generateRefreshToken(user._id.toString());

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await RefreshToken.create({ userId: user._id, token: refreshToken, expiresAt });

  return { accessToken, refreshToken, user: { userId: user._id.toString(), name: user.name, email: user.email, role: user.role } };
};

export const logout = async (userId: string, refreshToken: string) => {
  await RefreshToken.deleteOne({ userId, token: refreshToken });
  return { message: 'Logout successful' };
};

export const refreshAccessToken = async (token: string) => {
  const decoded: any = verifyRefreshToken(token);
  const storedToken = await RefreshToken.findOne({ userId: decoded.userId, token });

  if (!storedToken || storedToken.expiresAt < new Date()) {
    throw new Error('Invalid or expired refresh token');
  }

  const accessToken = generateAccessToken(decoded.userId);
  return { accessToken };
};

export const forgotPassword = async (email: string) => {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) throw new Error('Email not registered');

  const resetToken = generateResetToken(user._id.toString());
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  await ResetToken.deleteMany({ userId: user._id });
  await ResetToken.create({ userId: user._id, token: resetToken, expiresAt, isRevoked: false });

  // Thêm log và gửi email
  console.log('=== FORGOT PASSWORD ===');
  console.log('Email:', email);
  console.log('User ID:', user._id.toString());
  console.log('Reset Token:', resetToken);
  console.log('Expires At:', expiresAt);

  // Gửi email reset password
  try {
    await sendPasswordResetEmail(email, user.name, resetToken);
    console.log('Reset email sent successfully');
  } catch (error: any) {
    console.error('Failed to send reset email:', error.message);
    // Không throw error để vẫn trả về token cho testing
  }

  return { resetToken };
};

export const resetPassword = async (token: string, newPassword: string) => {
  const decoded: any = verifyResetToken(token);

  const resetToken = await ResetToken.findOne({ token, isRevoked: false });
  if (!resetToken || resetToken.expiresAt < new Date()) {
    throw new Error('Invalid or expired reset token');
  }

  const user = await User.findById(decoded.userId);
  if (!user) throw new Error('User not found');

  const hashedPassword = await hashPassword(newPassword);
  user.password = hashedPassword;
  await user.save();

  resetToken.isRevoked = true;
  await resetToken.save();

  return { message: 'Password reset successful' };
};

export const loginWithTempPassword = async (email: string, tempPassword: string) => {
  const tempRecord = await TempPassword.findOne({ email: email.toLowerCase() });
  if (!tempRecord || tempRecord.expiresAt < new Date()) {
    throw new Error('Temporary password expired');
  }

  const isMatch = await comparePassword(tempPassword, tempRecord.tempPassword);
  if (!isMatch) throw new Error('Invalid temporary password');

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) throw new Error('User not found');

  await TempPassword.deleteOne({ _id: tempRecord._id });

  const accessToken = generateAccessToken(user._id.toString());
  const refreshToken = generateRefreshToken(user._id.toString());

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await RefreshToken.create({ userId: user._id, token: refreshToken, expiresAt });

  return { accessToken, refreshToken, user: { userId: user._id, name: user.name, email: user.email } };
};