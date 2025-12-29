import type { Request, Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as authService from '../../services/auth/authService';
import { verifyResetToken } from '../../utils/jwt';
import ResetToken from '../../models/user/ResetToken';

export const registerController = async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const user = await authService.register(name, email, password);
    res.status(201).json({ success: true, message: 'Registration successful', data: user });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const loginController = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const result = await authService.login(email, password);
    console.log('Login result:', result);
    res.status(200).json({ success: true, message: 'Login successful', data: result });
  } catch (error: any) {
    res.status(401).json({ success: false, message: error.message });
  }
};

export const logoutController = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId as string;
    const { refreshToken } = req.body;
    const result = await authService.logout(userId, refreshToken);
    res.status(200).json({ success: true, message: result.message });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const refreshTokenController = async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;
    const result = await authService.refreshAccessToken(refreshToken);
    res.status(200).json({ success: true, data: result });
  } catch (error: any) {
    res.status(401).json({ success: false, message: error.message });
  }
};

export const forgotPasswordController = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    const result = await authService.forgotPassword(email);
    res.status(200).json({ success: true, message: 'Reset token sent', data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const resetPasswordController = async (req: Request, res: Response) => {
  try {
    const { token, newPassword } = req.body;
    const result = await authService.resetPassword(token, newPassword);
    res.status(200).json({ success: true, message: result.message });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Thêm controller mới
export const renderResetPasswordPageController = async (req: Request, res: Response) => {
  try {
    const token = req.params.token as string;

    // Verify token còn hợp lệ không
    const decoded: any = verifyResetToken(token);
    const resetToken = await ResetToken.findOne({ token, isRevoked: false });

    if (!resetToken || resetToken.expiresAt < new Date()) {
      return res.status(400).send(`
        <h1>Link đã hết hạn</h1>
        <p>Vui lòng yêu cầu reset password mới</p>
      `);
    }

    // Render HTML form
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Reset Password</title>
      </head>
      <body>
        <h1>Reset Your Password</h1>
        <form id="resetForm">
          <input type="password" id="newPassword" placeholder="New Password" required />
          <button type="submit">Reset Password</button>
        </form>
        <div id="message"></div>
        
        <script>
          document.getElementById('resetForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const newPassword = document.getElementById('newPassword').value;
            
            const response = await fetch('/api/auth/reset-password', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ token: '${token}', newPassword })
            });
            
            const data = await response.json();
            document.getElementById('message').innerHTML = 
              data.success ? '<p style="color:green">Password reset successful!</p>' 
                          : '<p style="color:red">' + data.message + '</p>';
          });
        </script>
      </body>
      </html>
    `);
  } catch (error: any) {
    res.status(400).send('<h1>Invalid token</h1>');
  }
};

export const loginWithTempPasswordController = async (req: Request, res: Response) => {
  try {
    const { email, tempPassword } = req.body;
    const result = await authService.loginWithTempPassword(email, tempPassword);
    res.status(200).json({ success: true, message: 'Login successful', data: result });
  } catch (error: any) {
    res.status(401).json({ success: false, message: error.message });
  }
};