/**
 * Script: Send a test email via SendGrid (direct, without DB logging)
 * Usage:
 *   1) Set environment variables:
 *      - SENDGRID_API_KEY
 *      - SENDGRID_FROM_EMAIL (optional, defaults to help@spaxzs.com)
 *      - SENDGRID_FROM_NAME  (optional, defaults to Gift Flow Pro)
 *   2) Run:
 *      pnpm run test:email
 *      # or
 *      pnpm dlx tsx scripts/test-email.ts
 */

import 'dotenv/config';
import sgMail, { MailDataRequired } from '@sendgrid/mail';

async function sendTestEmail() {
  try {
    const apiKey = process.env.SENDGRID_API_KEY;
    if (!apiKey) {
      console.error('❌ SENDGRID_API_KEY is not set. Please add it to your .env');
      return;
    }
    sgMail.setApiKey(apiKey);

    const recipient = 'jfbian99@yahoo.com';
    const fromEmail = process.env.SENDGRID_FROM_EMAIL || 'help@spaxzs.com';
    const fromName = process.env.SENDGRID_FROM_NAME || 'Gift Flow Pro';

    const subject = 'Gift Card from Gift Flow Pro';
    const text = `Hello Test Recipient,

This is a test email sent via SendGrid.

Gift Card Code: TEST-CODE-1234
Amount: $50

Thanks!`;
    const html = `
      <div style="font-family:Arial, sans-serif;">
        <h2>Gift Card from Gift Flow Pro</h2>
        <p>This is a test email sent via SendGrid.</p>
        <p><strong>Gift Card Code:</strong> TEST-CODE-1234</p>
        <p><strong>Amount:</strong> $50</p>
        <p>Thanks!</p>
      </div>
    `;

    const msg: MailDataRequired = {
      to: recipient,
      from: { email: fromEmail, name: fromName },
      subject,
      text,
      html,
    };

    console.log('📧 Sending test email via SendGrid...');
    console.log('   To:', recipient);

    const response = await sgMail.send(msg);
    const messageId = response[0]?.headers?.['x-message-id'] || '(no message id)';

    console.log('✅ Email sent successfully');
    console.log('   Message ID:', messageId);
  } catch (err) {
    console.error('❌ Failed to send email');
    console.error(err);
  }
}

sendTestEmail();