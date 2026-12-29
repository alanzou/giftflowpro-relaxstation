import { EmailService, EmailResult, GiftCardEmailData } from './email';
import { SMSService, SMSResult, GiftCardSMSData } from './sms';
import prisma from '../db';
import {
   ErrorHandler,
   ServiceDegradation,
   ErrorType,
   ErrorSeverity,
   AppError,
} from '../utils/error-handler';
import { requireOrganizationId } from '../config/organization';

export interface NotificationResult {
   emailResult?: EmailResult;
   smsResult?: SMSResult;
   success: boolean;
   errors: string[];
}

export interface RetryResult {
   success: boolean;
   result?: EmailResult | SMSResult;
   error?: string;
}

export class NotificationService {
   /**
    * Send both email and SMS notifications for a gift card with enhanced error handling
    */
   static async sendGiftCardNotifications(
      giftCardId: string
   ): Promise<NotificationResult> {
      const errors: string[] = [];
      let emailResult: EmailResult | undefined;
      let smsResult: SMSResult | undefined;

      try {
         // Fetch gift card data with organization from database with error handling
         const giftCard = await ServiceDegradation.withGracefulDegradation(
            'Database',
            async () => {
               return await prisma.gift_card.findUnique({
                  where: { id: giftCardId },
                  include: {
                     Organization: {
                        select: {
                           id: true,
                           name: true,
                           sms_phone: true,
                        }
                     }
                  }
               });
            },
            undefined,
            { timeout: 5000, retries: 2 }
         );

         if (!giftCard) {
            throw ErrorHandler.createNotFoundError('Gift card', { giftCardId });
         }

         // Send email notification only if email is provided
         if (giftCard.recipientEmail) {
            const emailData: GiftCardEmailData = {
               id: giftCard.id,
               code: giftCard.code,
               amount: Number(giftCard.amount),
               recipientName: giftCard.recipientName,
               recipientEmail: giftCard.recipientEmail,
               senderName: giftCard.senderName,
               personalMessage: giftCard.personalMessage || undefined,
            };

            // Send email notification with graceful degradation
            try {
               emailResult = await ServiceDegradation.withGracefulDegradation(
                  'SendGrid',
                  async () => await EmailService.sendEmailNotification(emailData),
                  async () => {
                     // Fallback: Log for manual processing
                     console.warn(
                        'Email service unavailable, logging for manual processing:',
                        {
                           giftCardId,
                           recipientEmail: giftCard.recipientEmail,
                        }
                     );
                     return {
                        success: false,
                        error: 'Service unavailable - logged for manual processing',
                     };
                  },
                  { timeout: 15000, retries: 2, fallbackOnError: true }
               );

               if (!emailResult.success) {
                  errors.push(`Email delivery failed: ${emailResult.error}`);
               }
            } catch (error) {
               const appError = await ErrorHandler.handleError(error, {
                  service: 'email',
                  giftCardId,
                  recipientEmail: giftCard.recipientEmail,
               });
               errors.push(`Email service error: ${appError.message}`);
            }
         }

         // Send SMS notification if phone number is provided
         if (giftCard.recipientPhone) {
            const smsData: GiftCardSMSData = {
               id: giftCard.id,
               code: giftCard.code,
               amount: Number(giftCard.amount),
               recipientName: giftCard.recipientName,
               recipientPhone: giftCard.recipientPhone,
               senderName: giftCard.senderName,
               organizationSmsPhone: giftCard.Organization?.sms_phone || undefined,
            };

            try {
               smsResult = await ServiceDegradation.withGracefulDegradation(
                  'Twilio',
                  async () => await SMSService.sendSMSNotification(smsData),
                  async () => {
                     // Fallback: Log for manual processing
                     console.warn(
                        'SMS service unavailable, logging for manual processing:',
                        {
                           giftCardId,
                           recipientPhone: giftCard.recipientPhone,
                        }
                     );
                     return {
                        success: false,
                        error: 'Service unavailable - logged for manual processing',
                     };
                  },
                  { timeout: 15000, retries: 2, fallbackOnError: true }
               );

               if (!smsResult.success) {
                  errors.push(`SMS delivery failed: ${smsResult.error}`);
               }
            } catch (error) {
               const appError = await ErrorHandler.handleError(error, {
                  service: 'sms',
                  giftCardId,
                  recipientPhone: giftCard.recipientPhone,
               });
               errors.push(`SMS service error: ${appError.message}`);
            }
         }

         // Determine overall success
         const emailExpected = Boolean(giftCard.recipientEmail);
         const smsExpected = Boolean(giftCard.recipientPhone);
         const success =
            (emailExpected ? emailResult?.success === true : true) &&
            (smsExpected ? smsResult?.success === true : true);

         return {
            emailResult,
            smsResult,
            success,
            errors,
         };
      } catch (error: unknown) {
         const appError = await ErrorHandler.handleError(error, {
            operation: 'sendGiftCardNotifications',
            giftCardId,
         });

         errors.push(`Notification service error: ${appError.message}`);
         return {
            emailResult,
            smsResult,
            success: false,
            errors,
         };
      }
   }

   /**
    * Retry a failed delivery by delivery log ID with enhanced error handling
    */
   static async retryFailedDelivery(deliveryId: string): Promise<RetryResult> {
      try {
         const organizationId = requireOrganizationId();

         // Fetch delivery log with error handling
         const deliveryLog = await ServiceDegradation.withGracefulDegradation(
            'Database',
            async () => {
               return await prisma.deliveryLog.findUnique({
                  where: {
                     id: deliveryId,
                     giftCard: { organizationId },
                  },
                  include: {
                     giftCard: {
                        include: {
                           Organization: {
                              select: {
                                 id: true,
                                 name: true,
                                 sms_phone: true,
                              },
                           },
                        },
                     },
                  },
               });
            },
            undefined,
            { timeout: 5000, retries: 2 }
         );

         if (!deliveryLog) {
            throw ErrorHandler.createNotFoundError('Delivery log', {
               deliveryId,
            });
         }

         // Each attempt has its own row, so a failed row can belong to a card that was sent on a later try.
         const sentCount = await prisma.deliveryLog.count({
            where: {
               giftCardId: deliveryLog.giftCardId,
               deliveryType: deliveryLog.deliveryType,
               status: 'sent',
            },
         });
         if (sentCount > 0) {
            return {
               success: false,
               error: 'Delivery already successful',
            };
         }

         // Check if we've exceeded max retry attempts
         if (deliveryLog.attemptCount >= 3) {
            return {
               success: false,
               error: 'Maximum retry attempts exceeded',
            };
         }

         const { giftCard } = deliveryLog;

         // Update delivery log status to retry
         await prisma.deliveryLog.update({
            where: { id: deliveryId },
            data: {
               status: 'retry',
               lastAttemptAt: new Date(),
               attemptCount: deliveryLog.attemptCount + 1,
            },
         });

         let result: EmailResult | SMSResult;

         if (deliveryLog.deliveryType === 'email') {
            // Guard: ensure email exists for email delivery retry
            if (!giftCard.recipientEmail) {
               return {
                  success: false,
                  error: 'No email address available for email retry',
               };
            }

            const emailData: GiftCardEmailData = {
               id: giftCard.id,
               code: giftCard.code,
               amount: Number(giftCard.amount),
               recipientName: giftCard.recipientName,
               recipientEmail: giftCard.recipientEmail,
               senderName: giftCard.senderName,
               personalMessage: giftCard.personalMessage || undefined,
            };

            result = await ServiceDegradation.withGracefulDegradation(
               'SendGrid',
               async () => await EmailService.sendEmailNotification(emailData),
               undefined,
               { timeout: 15000, retries: 1, fallbackOnError: false }
            );
         } else if (deliveryLog.deliveryType === 'sms') {
            if (!giftCard.recipientPhone) {
               return {
                  success: false,
                  error: 'No phone number available for SMS retry',
               };
            }

            const smsData: GiftCardSMSData = {
               id: giftCard.id,
               code: giftCard.code,
               amount: Number(giftCard.amount),
               recipientName: giftCard.recipientName,
               recipientPhone: giftCard.recipientPhone,
               senderName: giftCard.senderName,
               organizationSmsPhone: giftCard.Organization?.sms_phone || undefined,
            };

            result = await ServiceDegradation.withGracefulDegradation(
               'Twilio',
               async () => await SMSService.sendSMSNotification(smsData),
               undefined,
               { timeout: 15000, retries: 1, fallbackOnError: false }
            );
         } else {
            throw new AppError(
               'Invalid delivery type',
               ErrorType.VALIDATION,
               ErrorSeverity.MEDIUM,
               400,
               true,
               { deliveryId, deliveryType: deliveryLog.deliveryType }
            );
         }

         return {
            success: result.success,
            result,
            error: result.success ? undefined : result.error,
         };
      } catch (error: unknown) {
         const appError = await ErrorHandler.handleError(error, {
            operation: 'retryFailedDelivery',
            deliveryId,
         });

         return {
            success: false,
            error: appError.message,
         };
      }
   }

   /**
    * Get failed deliveries that need retry
    */
   static async getFailedDeliveries(limit: number = 50) {
      return await prisma.deliveryLog.findMany({
         where: {
            giftCard: { organizationId: requireOrganizationId() },
            status: 'failed',
            // Skip cards a later attempt delivered, or their old rows would fill every batch.
            OR: (['email', 'sms'] as const).map((deliveryType) => ({
               deliveryType,
               giftCard: {
                  deliveryLogs: { none: { deliveryType, status: 'sent' as const } },
               },
            })),
            attemptCount: {
               lt: 3, // Only get deliveries that haven't exceeded max retries
            },
         },
         include: {
            giftCard: true,
         },
         orderBy: {
            lastAttemptAt: 'asc',
         },
         take: limit,
      });
   }

   /**
    * Process automatic retries for failed deliveries
    */
   static async processAutomaticRetries(): Promise<void> {
      const failedDeliveries = await this.getFailedDeliveries(10);

      for (const delivery of failedDeliveries) {
         // Only retry if it's been at least 5 minutes since last attempt
         const timeSinceLastAttempt =
            Date.now() - delivery.lastAttemptAt.getTime();
         const minRetryDelay = 5 * 60 * 1000; // 5 minutes

         if (timeSinceLastAttempt >= minRetryDelay) {
            try {
               await this.retryFailedDelivery(delivery.id);
            } catch (error) {
               console.error(`Failed to retry delivery ${delivery.id}:`, error);
            }
         }
      }
   }
}
