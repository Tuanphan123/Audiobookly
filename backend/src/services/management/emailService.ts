import nodemailer from 'nodemailer';
import logger from '../../config/logger';
import { emailQueue } from '../../config/queue';

// Gửi welcome email (existing)
export const sendWelcomeEmail = async (email: string, name: string) => {
    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_PASS;

    logger.info(`Email User: ${emailUser ? 'SET' : 'NOT SET'}`);
    logger.info(`Email Pass: ${emailPass ? 'SET' : 'NOT SET'}`);

    if (!emailUser || !emailPass) {
        logger.warn(`Email credentials missing. User: ${emailUser}, Pass: ${emailPass ? 'exists' : 'missing'}`);
        return;
    }

    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: emailUser,
            pass: emailPass
        }
    });

    try {
        const info = await transporter.sendMail({
            from: `"Audiobook Platform" <${emailUser}>`,
            to: email,
            subject: 'Welcome to Audiobook Platform',
            html: `
        <h1>Welcome ${name}!</h1>
        <p>Thank you for registering with our audiobook platform.</p>
        <p>Start exploring thousands of audiobooks today!</p>
      `
        });

        logger.info(`Welcome email sent to ${email} - MessageID: ${info.messageId}`);
    } catch (error: any) {
        logger.error(`Failed to send welcome email to ${email}:`, error);
    }
};

// Gửi email reset password qua queue
export const queuePasswordResetEmail = async (email: string, name: string, resetToken: string) => {
    try {
        await emailQueue.add(
            'password-reset',
            {
                email,
                name,
                resetToken
            },
            {
                attempts: 3,
                backoff: {
                    type: 'exponential',
                    delay: 2000
                },
                removeOnComplete: true,
                removeOnFail: false
            }
        );
        logger.info(`Password reset email queued for ${email}`);
    } catch (error: any) {
        logger.error(`Failed to queue password reset email for ${email}:`, error);
        throw error;
    }
};

// Xử lý gửi email reset password thực tế
export const sendPasswordResetEmail = async (email: string, name: string, resetToken: string) => {
    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_PASS;
    const baseUrl = process.env.BASE_URL || 'http://localhost:5000';

    console.log('=== SENDING PASSWORD RESET EMAIL ===');
    console.log('To:', email);
    console.log('Email User:', emailUser ? 'SET' : 'NOT SET');
    console.log('Email Pass:', emailPass ? 'SET' : 'NOT SET');
    console.log('Base URL:', baseUrl);
    console.log('Reset Token:', resetToken);

    if (!emailUser || !emailPass) {
        const error = 'Email credentials not configured';
        console.error(error);
        logger.error(error);
        throw new Error(error);
    }

    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: emailUser,
            pass: emailPass
        }
    });

    const resetLink = `${baseUrl}/api/auth/reset-password-page/${resetToken}`;
    console.log('Reset Link:', resetLink);

    try {
        const info = await transporter.sendMail({
            from: `"Audiobook Platform" <${emailUser}>`,
            to: email,
            subject: 'Reset Your Password',
            html: `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2>Hi ${name},</h2>
  <p>You requested to reset your password for your Audiobook Platform account.</p>
  <p>Click the button below to reset your password:</p>
  <div style="text-align: center; margin: 30px 0;">
    <a href="${resetLink}"
       style="background-color: #4CAF50; color: white; padding: 14px 28px;
       text-decoration: none; border-radius: 4px; display: inline-block;">
      Reset Password
    </a>
  </div>
  <p><strong>This link will expire in 15 minutes.</strong></p>
  <p>If you didn't request this, please ignore this email.</p>
  <hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;">
  <p style="color: #666; font-size: 12px;">
    If the button doesn't work, copy and paste this link into your browser:<br>
    <a href="${resetLink}">${resetLink}</a>
  </p>
</div>
      `
        });

        console.log('Email sent successfully!');
        console.log('Message ID:', info.messageId);
        console.log('Response:', info.response);

        logger.info(`Password reset email sent to ${email} - MessageID: ${info.messageId}`);
        return info;
    } catch (error: any) {
        console.error('=== EMAIL SEND ERROR ===');
        console.error('Error:', error);
        console.error('Message:', error.message);
        console.error('Code:', error.code);

        logger.error(`Failed to send password reset email to ${email}:`, error);
        throw error;
    }
};