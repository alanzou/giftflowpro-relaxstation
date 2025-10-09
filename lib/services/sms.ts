import twilio from 'twilio';
import prisma from '../db';

// Lazy initialization of Twilio client
let client: ReturnType<typeof twilio> | null = null;

function getTwilioClient() {
   if (!client) {
      if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
         throw new Error('Twilio credentials not configured');
      }
      client = twilio(
         process.env.TWILIO_ACCOUNT_SID,
         process.env.TWILIO_AUTH_TOKEN
      );
   }
   return client;
}

export interface SMSResult {
   success: boolean;
   messageId?: string;
   error?: string;
}

export interface GiftCardSMSData {
   id: string;
   code: string;
   amount: number;
   recipientName: string;
   recipientPhone: string;
   senderName: string;
   organizationSmsPhone?: string;
}

export class SMSService {
   private static readonly MAX_RETRIES = 3;
   private static readonly RETRY_DELAY_MS = 1000;

   /**
    * Send gift card SMS notification with retry logic
    */
   static async sendSMSNotification(
      giftCard: GiftCardSMSData
   ): Promise<SMSResult> {
      let lastError: string = '';

      for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
         try {
            // Log delivery attempt
            await this.logDeliveryAttempt(
               giftCard.id,
               'sms',
               'pending',
               attempt
            );

            const messageBody = this.generateSMSTemplate(giftCard);

            // Use organization SMS phone if available, otherwise fall back to environment variable
            const fromPhone =
               giftCard.organizationSmsPhone ||
               process.env.TWILIO_PHONE_NUMBER!;

            const message = await getTwilioClient().messages.create({
               body: messageBody,
               from: fromPhone,
               to: giftCard.recipientPhone,
            });

            // Log successful delivery
            await this.logDeliveryAttempt(
               giftCard.id,
               'sms',
               'sent',
               attempt,
               undefined,
               message.sid
            );

            return {
               success: true,
               messageId: message.sid,
            };
         } catch (error: unknown) {
            lastError =
               error instanceof Error
                  ? error.message
                  : 'Unknown error occurred';

            // Log failed attempt
            await this.logDeliveryAttempt(
               giftCard.id,
               'sms',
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
         giftCard.id,
         'sms',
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
    * Generate SMS message template for gift card delivery
    */
   private static generateSMSTemplate(giftCard: GiftCardSMSData): string {
      const baseUrl =
         process.env.NEXT_PUBLIC_BASE_URL ||
         process.env.VERCEL_URL ||
         'https://giftflowpro.com';
      const imageUrl = `${baseUrl}/api/gift-card-image?giftCardId=${giftCard.id}`;

      return `🎁 Gift Card from ${giftCard.senderName}!

Hi ${giftCard.recipientName}! You've received a $${giftCard.amount.toFixed(
         2
      )} gift card.

Code: ${giftCard.code}

View/Download card: ${imageUrl}

Keep this code safe! Expires in 1 year.`;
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
}
