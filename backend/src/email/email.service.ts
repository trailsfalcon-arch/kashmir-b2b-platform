import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter | null = null;
  private readonly enabled: boolean;
  private readonly fromAddress: string;

  constructor(private readonly configService: ConfigService) {
    this.enabled = this.configService.get<string>('email.enabled') === 'true' ||
                   this.configService.get<boolean>('email.enabled') === true;
    this.fromAddress = this.configService.get<string>('email.from') || 'noreply@falcontrails.in';

    if (this.enabled) {
      this.transporter = nodemailer.createTransport({
        host: this.configService.get<string>('email.host'),
        port: this.configService.get<number>('email.port'),
        secure: this.configService.get<boolean>('email.secure'),
        auth: {
          user: this.configService.get<string>('email.user'),
          pass: this.configService.get<string>('email.password'),
        },
      });

      // Verify connection
      this.transporter.verify().then(() => {
        this.logger.log('Email service connected successfully');
      }).catch((err) => {
        this.logger.warn(`Email service connection failed: ${err.message}. Emails will be logged only.`);
        this.transporter = null;
      });
    } else {
      this.logger.log('Email service disabled. Set EMAIL_ENABLED=true in .env to enable.');
    }
  }

  // ── Core send method ──
  async send(to: string, subject: string, html: string): Promise<boolean> {
    // Always log for debugging
    this.logger.debug(`Email → ${to} | Subject: ${subject}`);

    if (!this.enabled || !this.transporter) {
      this.logger.debug('Email not sent (disabled or no transporter). Content logged above.');
      return false;
    }

    try {
      await this.transporter.sendMail({
        from: `"B2B Travel Platform" <${this.fromAddress}>`,
        to,
        subject,
        html,
      });
      this.logger.log(`Email sent to ${to}: ${subject}`);
      return true;
    } catch (err) {
      this.logger.error(`Failed to send email to ${to}: ${err.message}`);
      return false;
    }
  }

  // ── Template: Base wrapper ──
  private wrap(content: string): string {
    return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin:0;padding:0;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
      <div style="max-width:560px;margin:32px auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
        <!-- Header -->
        <div style="background:#0f2440;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:18px;font-weight:700;">B2B Travel Platform</h1>
          <p style="margin:4px 0 0;color:rgba(255,255,255,0.5);font-size:12px;">Kashmir · Ladakh · Jammu</p>
        </div>
        <!-- Content -->
        <div style="padding:32px;">
          ${content}
        </div>
        <!-- Footer -->
        <div style="padding:20px 32px;background:#f9fafb;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">
            This is an automated email from B2B Travel Platform. Please do not reply directly.
          </p>
        </div>
      </div>
    </body>
    </html>`;
  }

  // ═══════════════════════════════════════════
  // EMAIL TEMPLATES
  // ═══════════════════════════════════════════

  async sendAgentApproved(to: string, agentName: string) {
    const html = this.wrap(`
      <div style="text-align:center;margin-bottom:24px;">
        <div style="width:56px;height:56px;border-radius:50%;background:#d1fae5;margin:0 auto 12px;display:flex;align-items:center;justify-content:center;">
          <span style="font-size:28px;">✓</span>
        </div>
        <h2 style="margin:0;color:#111827;font-size:22px;">Account Approved!</h2>
      </div>
      <p style="color:#374151;font-size:15px;line-height:1.6;">
        Hi <strong>${agentName}</strong>,
      </p>
      <p style="color:#374151;font-size:15px;line-height:1.6;">
        Great news! Your agent account has been verified and approved. You can now log in to search hotels, compare rates, and make bookings.
      </p>
      <div style="text-align:center;margin:28px 0;">
        <a href="http://localhost:5173/login" style="display:inline-block;background:#0f2440;color:#ffffff;padding:12px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
          Log In to Your Account
        </a>
      </div>
      <p style="color:#6b7280;font-size:13px;">
        Welcome to the platform. If you have any questions, reach out to the admin team.
      </p>
    `);
    return this.send(to, 'Your Agent Account Has Been Approved', html);
  }

  async sendAgentRejected(to: string, agentName: string, reason: string) {
    const html = this.wrap(`
      <h2 style="margin:0 0 16px;color:#111827;font-size:20px;">Account Verification Update</h2>
      <p style="color:#374151;font-size:15px;line-height:1.6;">
        Hi <strong>${agentName}</strong>,
      </p>
      <p style="color:#374151;font-size:15px;line-height:1.6;">
        We've reviewed your agent registration and unfortunately we're unable to approve it at this time.
      </p>
      <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:16px;margin:20px 0;">
        <p style="margin:0;color:#991b1b;font-size:14px;font-weight:600;">Reason:</p>
        <p style="margin:8px 0 0;color:#7f1d1d;font-size:14px;">${reason}</p>
      </div>
      <p style="color:#6b7280;font-size:13px;">
        If you believe this is an error or have additional documentation, please contact the admin team.
      </p>
    `);
    return this.send(to, 'Agent Account Verification Update', html);
  }

  async sendAgentTierChanged(to: string, agentName: string, newTier: string) {
    const tierLabel = newTier === 'local' ? 'Local DMC' : 'Outbound';
    const tierColor = newTier === 'local' ? '#065f46' : '#5b21b6';
    const tierBg = newTier === 'local' ? '#d1fae5' : '#ede9fe';

    const html = this.wrap(`
      <h2 style="margin:0 0 16px;color:#111827;font-size:20px;">Agent Tier Updated</h2>
      <p style="color:#374151;font-size:15px;line-height:1.6;">
        Hi <strong>${agentName}</strong>,
      </p>
      <p style="color:#374151;font-size:15px;line-height:1.6;">
        Your agent tier has been updated:
      </p>
      <div style="text-align:center;margin:24px 0;">
        <span style="display:inline-block;background:${tierBg};color:${tierColor};padding:10px 24px;border-radius:24px;font-weight:700;font-size:16px;">
          ${tierLabel}
        </span>
      </div>
      <p style="color:#374151;font-size:15px;line-height:1.6;">
        ${newTier === 'local'
          ? 'As a Local DMC agent, you now have access to preferred local rates when searching for hotels in your state.'
          : 'As an Outbound agent, you have access to standard B2B rates across all listed hotels.'}
      </p>
    `);
    return this.send(to, `Your Agent Tier: ${tierLabel}`, html);
  }

  async sendBookingConfirmed(to: string, agentName: string, bookingRef: string, hotelName: string) {
    const html = this.wrap(`
      <div style="text-align:center;margin-bottom:24px;">
        <div style="width:56px;height:56px;border-radius:50%;background:#d1fae5;margin:0 auto 12px;display:flex;align-items:center;justify-content:center;">
          <span style="font-size:28px;">✓</span>
        </div>
        <h2 style="margin:0;color:#111827;font-size:22px;">Booking Confirmed!</h2>
      </div>
      <p style="color:#374151;font-size:15px;line-height:1.6;">
        Hi <strong>${agentName}</strong>,
      </p>
      <p style="color:#374151;font-size:15px;line-height:1.6;">
        Your booking has been confirmed by the hotel.
      </p>
      <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:16px;margin:20px 0;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="padding:6px 0;color:#6b7280;font-size:13px;">Booking Ref</td>
            <td style="padding:6px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${bookingRef}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#6b7280;font-size:13px;">Hotel</td>
            <td style="padding:6px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${hotelName}</td>
          </tr>
        </table>
      </div>
      <div style="text-align:center;margin:28px 0;">
        <a href="http://localhost:5173/agent/bookings" style="display:inline-block;background:#0f2440;color:#ffffff;padding:12px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
          View Booking
        </a>
      </div>
    `);
    return this.send(to, `Booking ${bookingRef} Confirmed — ${hotelName}`, html);
  }

  async sendBookingCancelled(to: string, name: string, bookingRef: string, hotelName: string, reason?: string) {
    const html = this.wrap(`
      <h2 style="margin:0 0 16px;color:#111827;font-size:20px;">Booking Cancelled</h2>
      <p style="color:#374151;font-size:15px;line-height:1.6;">
        Hi <strong>${name}</strong>,
      </p>
      <p style="color:#374151;font-size:15px;line-height:1.6;">
        The following booking has been cancelled:
      </p>
      <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:16px;margin:20px 0;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="padding:6px 0;color:#6b7280;font-size:13px;">Booking Ref</td>
            <td style="padding:6px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${bookingRef}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#6b7280;font-size:13px;">Hotel</td>
            <td style="padding:6px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${hotelName}</td>
          </tr>
          ${reason ? `<tr>
            <td style="padding:6px 0;color:#6b7280;font-size:13px;">Reason</td>
            <td style="padding:6px 0;color:#991b1b;font-size:14px;text-align:right;">${reason}</td>
          </tr>` : ''}
        </table>
      </div>
    `);
    return this.send(to, `Booking ${bookingRef} Cancelled`, html);
  }

  async sendPasswordReset(to: string, name: string, url: string) {
    const html = this.wrap(`
      <h2 style="margin:0 0 16px;color:#111827;font-size:20px;">Reset your password</h2>
      <p style="color:#374151;font-size:15px;line-height:1.6;">
        Hi <strong>${name}</strong>,
      </p>
      <p style="color:#374151;font-size:15px;line-height:1.6;">
        We received a request to reset your Zaal password. This link expires in one hour.
      </p>
      <div style="text-align:center;margin:28px 0;">
        <a href="${url}" style="display:inline-block;background:#0f2440;color:#ffffff;padding:12px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
          Choose a new password
        </a>
      </div>
      <p style="color:#6b7280;font-size:13px;">If you did not request this, you can ignore this email.</p>
    `);
    return this.send(to, 'Reset your Zaal password', html);
  }

  async sendNewBookingToHotel(to: string, hotelName: string, bookingRef: string, agentName: string, checkIn: string) {
    const html = this.wrap(`
      <div style="text-align:center;margin-bottom:24px;">
        <div style="width:56px;height:56px;border-radius:50%;background:#dbeafe;margin:0 auto 12px;display:flex;align-items:center;justify-content:center;">
          <span style="font-size:28px;">📋</span>
        </div>
        <h2 style="margin:0;color:#111827;font-size:22px;">New Booking Received</h2>
      </div>
      <p style="color:#374151;font-size:15px;line-height:1.6;">
        Hi <strong>${hotelName}</strong>,
      </p>
      <p style="color:#374151;font-size:15px;line-height:1.6;">
        You have a new booking that needs your attention.
      </p>
      <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:16px;margin:20px 0;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="padding:6px 0;color:#6b7280;font-size:13px;">Booking Ref</td>
            <td style="padding:6px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${bookingRef}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#6b7280;font-size:13px;">Agent</td>
            <td style="padding:6px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${agentName}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#6b7280;font-size:13px;">Check-in</td>
            <td style="padding:6px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${checkIn}</td>
          </tr>
        </table>
      </div>
      <div style="text-align:center;margin:28px 0;">
        <a href="http://localhost:5173/hotel/bookings" style="display:inline-block;background:#0f2440;color:#ffffff;padding:12px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
          Review Booking
        </a>
      </div>
    `);
    return this.send(to, `New Booking ${bookingRef} from ${agentName}`, html);
  }
}
