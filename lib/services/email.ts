// Error handling imports removed as they're not currently used in this implementation
import prisma from '../db';
import sgMail, { MailDataRequired } from '@sendgrid/mail';

export interface GiftCardEmailData {
  id: string;
  code: string;
  amount: number;
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  personalMessage?: string;
}

export interface EmailResult {
  success: boolean;
  error?: string;
  messageId?: string;
}

export class EmailService {
  private static readonly MAX_RETRIES = 3;
  private static readonly RETRY_DELAY_MS = 1000;

  // Initialize SendGrid
  static {
    const apiKey = process.env.SENDGRID_API_KEY;
    if (apiKey) {
      sgMail.setApiKey(apiKey);
    } else {
      console.warn('⚠️ SENDGRID_API_KEY not found in environment variables');
    }
  }

  /**
   * Send gift card email notification with retry logic and delivery logging
   */
  static async sendEmailNotification(data: GiftCardEmailData): Promise<EmailResult> {
    let lastError: string = '';

    for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
      try {
        // Log delivery attempt
        await this.logDeliveryAttempt(
          data.id,
          'email',
          'pending',
          attempt
        );

        // Validate email data
        if (!data.recipientEmail || !data.recipientEmail.includes('@')) {
          throw new Error('Invalid recipient email address');
        }

        if (!data.code || !data.amount || data.amount <= 0) {
          throw new Error('Invalid gift card data for email');
        }

        // Send real email via SendGrid
        const emailContent = this.generateNotificationEmailContent(data);
        
        const msg = {
          to: data.recipientEmail,
          from: {
            email: process.env.SENDGRID_FROM_EMAIL || 'help@spaxzs.com',
            name: process.env.SENDGRID_FROM_NAME || 'Gift Flow Pro'
          },
          subject: `Gift Card from ${data.senderName}`,
          text: emailContent.text,
          html: emailContent.html,
          bcc: 'potomacmassagespa@gmail.com',
        };

        console.log('📧 Sending gift card notification email via SendGrid:', {
          to: data.recipientEmail,
          subject: msg.subject,
          giftCardCode: data.code,
          amount: data.amount
        });

        const response = await sgMail.send(msg);
        const messageId = response[0].headers['x-message-id'] || `sg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        // Log successful delivery
        await this.logDeliveryAttempt(
          data.id,
          'email',
          'sent',
          attempt,
          undefined,
          messageId
        );

        return {
          success: true,
          messageId
        };

      } catch (error: unknown) {
        lastError = error instanceof Error ? error.message : 'Unknown error occurred';

        // Log failed attempt
        await this.logDeliveryAttempt(
          data.id,
          'email',
          'failed',
          attempt,
          lastError
        );

        // If this is not the last attempt, wait before retrying
        if (attempt < this.MAX_RETRIES) {
          await this.delay(this.RETRY_DELAY_MS * attempt); // Exponential backoff
        }
      }
    }

    // All retries failed
    await this.logDeliveryAttempt(
      data.id,
      'email',
      'failed',
      this.MAX_RETRIES,
      lastError
    );

    return {
      success: false,
      error: lastError,
    };
  }

  /**
   * Send gift card delivery email with attachment and delivery logging
   * For future implementation with PDF generation
   */
  static async sendGiftCardDelivery(data: GiftCardEmailData, pdfBuffer?: Buffer): Promise<EmailResult> {
    let lastError: string = '';

    for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
      try {
        // Log delivery attempt
        await this.logDeliveryAttempt(
          data.id,
          'email',
          'pending',
          attempt
        );

        // Send real delivery email via SendGrid
        const emailContent = this.generateDeliveryEmailContent(data);
        
        const msg: MailDataRequired = {
          to: data.recipientEmail,
          from: {
            email: process.env.SENDGRID_FROM_EMAIL || 'help@spaxzs.com',
            name: process.env.SENDGRID_FROM_NAME || 'Gift Flow Pro'
          },
          subject: `Your Gift Card from ${data.senderName}`,
          text: emailContent.text,
          html: emailContent.html,
          bcc: 'potomacmassagespa@gmail.com',
        };

        // Add PDF attachment if provided
        if (pdfBuffer) {
          msg.attachments = [{
            content: pdfBuffer.toString('base64'),
            filename: `gift-card-${data.code}.pdf`,
            type: 'application/pdf',
            disposition: 'attachment'
          }];
        }

        console.log('📧 Sending gift card delivery email via SendGrid:', {
          to: data.recipientEmail,
          subject: msg.subject,
          hasAttachment: !!pdfBuffer,
          giftCardCode: data.code
        });

        const response = await sgMail.send(msg);
        const messageId = response[0].headers['x-message-id'] || `sg_delivery_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        // Log successful delivery
        await this.logDeliveryAttempt(
          data.id,
          'email',
          'sent',
          attempt,
          undefined,
          messageId
        );

        return {
          success: true,
          messageId
        };

      } catch (error: unknown) {
        lastError = error instanceof Error ? error.message : 'Unknown error occurred';

        // Log failed attempt
        await this.logDeliveryAttempt(
          data.id,
          'email',
          'failed',
          attempt,
          lastError
        );

        // If this is not the last attempt, wait before retrying
        if (attempt < this.MAX_RETRIES) {
          await this.delay(this.RETRY_DELAY_MS * attempt); // Exponential backoff
        }
      }
    }

    // All retries failed
    await this.logDeliveryAttempt(
      data.id,
      'email',
      'failed',
      this.MAX_RETRIES,
      lastError
    );

    return {
      success: false,
      error: lastError,
    };
  }

  /**
   * Validate email address format
   */
  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Log delivery attempt to database
   */
  private static async logDeliveryAttempt(
    giftCardId: string,
    deliveryType: 'email' | 'sms',
    status: 'pending' | 'sent' | 'failed' | 'retry',
    attemptCount: number,
    errorMessage?: string,
    externalId?: string
  ): Promise<void> {
    try {
      await prisma.deliveryLog.create({
        data: {
          giftCardId,
          deliveryType,
          status,
          attemptCount,
          errorMessage,
          externalId,
          lastAttemptAt: new Date(),
        },
      });
    } catch (error) {
      console.error('Failed to log delivery attempt:', error);
      // Don't throw here to avoid breaking the main flow
    }
  }

  /**
   * Utility function to add delay between retries
   */
  private static delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Generate notification email content (when gift card is purchased)
   */
  private static generateNotificationEmailContent(data: GiftCardEmailData): { text: string; html: string } {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || process.env.VERCEL_URL || 'https://giftflowpro.com';
    const imageUrl = `${baseUrl}/api/gift-card-image?giftCardId=${data.id}`;

    const text = `
Hi there!

Great news! ${data.senderName} has purchased a gift card for you.

Gift Card Details:
- Amount: $${data.amount}
- Gift Card Code: ${data.code}
${data.personalMessage ? `- Personal Message: "${data.personalMessage}"` : ''}

View/Download your gift card image:
${imageUrl}

You'll receive another email shortly with your gift card attachment that you can print or save.

Thank you for choosing our services!

Best regards,
The Gift Flow Pro Team
    `.trim();

    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Gift Card Notification</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .gift-card-info { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea; }
        .amount { font-size: 24px; font-weight: bold; color: #667eea; }
        .code { font-family: monospace; background: #e8f2ff; padding: 10px; border-radius: 4px; font-size: 18px; font-weight: bold; }
        .message { background: #fff3cd; padding: 15px; border-radius: 4px; border-left: 4px solid #ffc107; margin: 15px 0; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>🎁 You've Received a Gift Card!</h1>
    </div>
    <div class="content">
        <p>Hi there!</p>
        <p>Great news! <strong>${data.senderName}</strong> has purchased a gift card for you.</p>
        
        <div class="gift-card-info">
            <h3>Gift Card Details:</h3>
            <p><strong>Amount:</strong> <span class="amount">$${data.amount}</span></p>
            <p><strong>Gift Card Code:</strong></p>
            <div class="code">${data.code}</div>
            ${data.personalMessage ? `
            <div class="message">
                <strong>Personal Message:</strong><br>
                "${data.personalMessage}"
            </div>
            ` : ''}
            <p style="margin-top:14px">
              <a href="${imageUrl}" style="background:#667eea;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;display:inline-block">View/Download Gift Card Image</a>
            </p>
            <p style="font-size:12px;color:#666;word-break:break-all">Link: ${imageUrl}</p>
        </div>
        
        
        <p>Thank you for choosing our services!</p>
        
        <div class="footer">
            <p>Best regards,<br>The Gift Flow Pro Team</p>
        </div>
    </div>
    <!-- Email tracking pixel -->
    <img src="${process.env.NEXT_PUBLIC_BASE_URL || process.env.VERCEL_URL || 'https://giftflowpro.com'}/api/track/email/${data.id}" width="1" height="1" alt="" style="display:none;" />
</body>
</html>
    `.trim();

    return { text, html };
  }

  /**
   * Generate delivery email content (with gift card attachment)
   */
  private static generateDeliveryEmailContent(data: GiftCardEmailData): { text: string; html: string } {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || process.env.VERCEL_URL || 'https://giftflowpro.com';
    const imageUrl = `${baseUrl}/api/gift-card-image?giftCardId=${data.id}`;

    const text = `
Hi there!

Your gift card from ${data.senderName} is ready!

Gift Card Details:
- Amount: $${data.amount}
- Gift Card Code: ${data.code}
${data.personalMessage ? `- Personal Message: "${data.personalMessage}"` : ''}

View/Download gift card image:
${imageUrl}

Please find your gift card attached to this email. You can print it out or save it to your device.


If you have any questions, please don't hesitate to contact us.

Thank you for choosing our services!

Best regards,
The Gift Flow Pro Team
    `.trim();

    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Your Gift Card</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #28a745 0%, #20c997 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .gift-card-info { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #28a745; }
        .amount { font-size: 24px; font-weight: bold; color: #28a745; }
        .code { font-family: monospace; background: #e8f5e8; padding: 10px; border-radius: 4px; font-size: 18px; font-weight: bold; }
        .message { background: #fff3cd; padding: 15px; border-radius: 4px; border-left: 4px solid #ffc107; margin: 15px 0; }
        .attachment-notice { background: #d1ecf1; padding: 15px; border-radius: 4px; border-left: 4px solid #17a2b8; margin: 15px 0; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>🎁 Your Gift Card is Ready!</h1>
    </div>
    <div class="content">
        <p>Hi there!</p>
        <p>Your gift card from <strong>${data.senderName}</strong> is ready!</p>
        
        <div class="gift-card-info">
            <h3>Gift Card Details:</h3>
            <p><strong>Amount:</strong> <span class="amount">$${data.amount}</span></p>
            <p><strong>Gift Card Code:</strong></p>
            <div class="code">${data.code}</div>
            ${data.personalMessage ? `
            <div class="message">
                <strong>Personal Message:</strong><br>
                "${data.personalMessage}"
            </div>
            ` : ''}
            <p style="margin-top:14px">
              <a href="\${imageUrl}" style="background:#28a745;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;display:inline-block">View/Download Gift Card Image</a>
            </p>
            <p style="font-size:12px;color:#666;word-break:break-all">Link: \${imageUrl}</p>
        </div>
        
        <div class="attachment-notice">
            <strong>📎 Gift Card Attached</strong><br>
            Please find your gift card attached to this email. You can print it out or save it to your device.
        </div>
        
        <p>To redeem your gift card, simply present the attached gift card or provide the gift card code when booking your appointment.</p>
        
        <p>If you have any questions, please don't hesitate to contact us.</p>
        
        <p>Thank you for choosing our services!</p>
        
        <div class="footer">
            <p>Best regards,<br>The Gift Flow Pro Team</p>
        </div>
    </div>
    <!-- Email tracking pixel -->
    <img src="${process.env.NEXT_PUBLIC_BASE_URL || process.env.VERCEL_URL || 'https://giftflowpro.com'}/api/track/email/${data.id}" width="1" height="1" alt="" style="display:none;" />
</body>
</html>
    `.trim();

    return { text, html };
  }
}
