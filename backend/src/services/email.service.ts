import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { EmailJobPayload, getEmailQueue } from '../jobs/queues';

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return null;
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

export const emailService = {
  async deliverImmediate(payload: EmailJobPayload): Promise<void> {
    const mailer = getTransporter();
    if (!mailer) {
      logger.info('SMTP not configured; email payload logged for development', {
        to: payload.to,
        subject: payload.subject,
        preview: payload.text,
      });
      return;
    }

    await mailer.sendMail({
      from: env.SMTP_FROM,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    });
  },

  async sendEmail(payload: EmailJobPayload): Promise<void> {
    const queue = getEmailQueue();
    if (queue) {
      await queue.add('send-email', payload);
      return;
    }
    await this.deliverImmediate(payload);
  },

  async sendVerificationEmail(to: string, firstName: string, token: string): Promise<void> {
    const verifyUrl = `${env.APP_URL}/verify-email?token=${encodeURIComponent(token)}`;
    await this.sendEmail({
      to,
      subject: 'Verify your NEXORA Enterprise account',
      text: `Hello ${firstName}, verify your NEXORA account here: ${verifyUrl}`,
      html: `
        <div style="font-family:Inter,sans-serif;background:#0B0F1A;color:#F5F7FF;padding:32px;border-radius:12px;">
          <h2 style="color:#8B7CF6;margin-top:0;">Welcome to NEXORA, ${firstName}</h2>
          <p>Confirm your email address to activate full enterprise workspace access.</p>
          <a href="${verifyUrl}" style="display:inline-block;margin-top:16px;padding:12px 24px;background:#5046E5;color:#F5F7FF;text-decoration:none;border-radius:8px;font-weight:600;">Verify Email Address</a>
          <p style="margin-top:24px;color:#C7C1FF;font-size:12px;">This link expires in 24 hours.</p>
        </div>
      `,
    });
  },

  async sendPasswordResetEmail(to: string, firstName: string, token: string): Promise<void> {
    const resetUrl = `${env.APP_URL}/reset-password?token=${encodeURIComponent(token)}`;
    await this.sendEmail({
      to,
      subject: 'NEXORA Password Reset Request',
      text: `Hello ${firstName}, reset your password using this link: ${resetUrl}`,
      html: `
        <div style="font-family:Inter,sans-serif;background:#0B0F1A;color:#F5F7FF;padding:32px;border-radius:12px;">
          <h2 style="color:#8B7CF6;margin-top:0;">Password Reset</h2>
          <p>A password reset was requested for your NEXORA Enterprise account.</p>
          <a href="${resetUrl}" style="display:inline-block;margin-top:16px;padding:12px 24px;background:#5046E5;color:#F5F7FF;text-decoration:none;border-radius:8px;font-weight:600;">Reset Password</a>
          <p style="margin-top:24px;color:#C7C1FF;font-size:12px;">If you did not request this, you can safely ignore this message. Link expires in 1 hour.</p>
        </div>
      `,
    });
  },

  async sendInvitationEmail(to: string, orgName: string, inviterName: string, token: string): Promise<void> {
    const inviteUrl = `${env.APP_URL}/register?invite=${encodeURIComponent(token)}`;
    await this.sendEmail({
      to,
      subject: `You have been invited to join ${orgName} on NEXORA`,
      text: `${inviterName} invited you to join ${orgName}. Accept here: ${inviteUrl}`,
      html: `
        <div style="font-family:Inter,sans-serif;background:#0B0F1A;color:#F5F7FF;padding:32px;border-radius:12px;">
          <h2 style="color:#8B7CF6;margin-top:0;">Workspace Invitation</h2>
          <p><strong>${inviterName}</strong> invited you to collaborate inside <strong>${orgName}</strong> on NEXORA.</p>
          <a href="${inviteUrl}" style="display:inline-block;margin-top:16px;padding:12px 24px;background:#5046E5;color:#F5F7FF;text-decoration:none;border-radius:8px;font-weight:600;">Accept Invitation</a>
        </div>
      `,
    });
  },
};
