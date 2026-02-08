import { NextRequest } from 'next/server';
import { PaymentService } from '@/lib/payment/payment-service';
import { GiftCardService } from '@/lib/gift-card/gift-card-service';
import { NotificationService } from '@/lib/services/notification';
import { AwsQueueService } from '@/lib/services/aws-queue';
import prisma from '@/lib/db';
import Stripe from 'stripe';
import { createSuccessResponse } from '@/lib/utils/api-middleware';
import {
   ErrorHandler,
   ErrorType,
   ErrorSeverity,
   AppError,
} from '@/lib/utils/error-handler';

export async function POST(request: NextRequest) {
   const body = await request.text();
   const signature = request.headers.get('stripe-signature');

   if (!signature) {
      throw new AppError(
         'Missing Stripe signature',
         ErrorType.AUTHENTICATION,
         ErrorSeverity.MEDIUM,
         400,
         true,
         { endpoint: '/api/webhooks/stripe' }
      );
   }

   // Get organization ID from environment
   const organizationId = process.env.ORGANIZATION_ID;
   if (!organizationId) {
      throw new AppError(
         'Organization ID not configured',
         ErrorType.INTERNAL,
         ErrorSeverity.CRITICAL,
         500,
         false,
         { endpoint: '/api/webhooks/stripe' }
      );
   }

   // Fetch webhook secret from organization table
   const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { stripe_webhook_secret: true },
   });

   if (!organization?.stripe_webhook_secret) {
      throw new AppError(
         'Webhook secret not configured for organization',
         ErrorType.INTERNAL,
         ErrorSeverity.CRITICAL,
         500,
         false,
         { endpoint: '/api/webhooks/stripe', organizationId }
      );
   }

   // Verify webhook signature
   const event = await PaymentService.verifyWebhookSignature(
      body,
      signature,
      organization.stripe_webhook_secret,
      organizationId
   );

   console.log('\n==============================================');
   console.log('STRIPE WEBHOOK RECEIVED');
   console.log('Event Type:', event.type);
   console.log('Event ID:', event.id);
   console.log('Created:', new Date(event.created * 1000).toISOString());
   console.log('==============================================\n');

   // Handle the event with error handling
   console.log(`🔄 [StripeWebhook] Processing event type: ${event.type}`);
   try {
      switch (event.type) {
         case 'checkout.session.completed':
            console.log(
               '🛒 [StripeWebhook] Handling checkout.session.completed'
            );
            await handleCheckoutSessionCompleted(
               event.data.object as Stripe.Checkout.Session
            );
            console.log(
               '✅ [StripeWebhook] checkout.session.completed handled successfully'
            );
            break;

         case 'checkout.session.expired':
            console.log('⏰ [StripeWebhook] Handling checkout.session.expired');
            await handleCheckoutSessionExpired(
               event.data.object as Stripe.Checkout.Session
            );
            console.log(
               '✅ [StripeWebhook] checkout.session.expired handled successfully'
            );
            break;

         case 'payment_intent.succeeded':
            console.log('💳 [StripeWebhook] Handling payment_intent.succeeded');
            await handlePaymentIntentSucceeded(
               event.data.object as Stripe.PaymentIntent
            );
            console.log(
               '✅ [StripeWebhook] payment_intent.succeeded handled successfully'
            );
            break;

         case 'charge.updated':
            console.log('🔄 [StripeWebhook] Handling charge.updated');
            await handleChargeUpdated(event.data.object as Stripe.Charge);
            console.log(
               '✅ [StripeWebhook] charge.updated handled successfully'
            );
            break;

         default:
            console.log(
               `⚠️ [StripeWebhook] Unhandled event type: ${event.type}`
            );
         // console.log('Event data:', JSON.stringify(event.data.object, null, 2));
      }
   } catch (error) {
      // Log the error but don't fail the webhook
      // Stripe will retry failed webhooks
      console.error(
         `❌ [StripeWebhook] Error processing webhook event ${event.type}:`,
         error
      );
      console.error(`📋 [StripeWebhook] Event details:`, {
         eventId: event.id,
         eventType: event.type,
         created: new Date(event.created * 1000).toISOString(),
         stripeAccount: event.account,
         errorMessage: error instanceof Error ? error.message : 'Unknown error',
      });

      throw await ErrorHandler.handleError(error, {
         endpoint: '/api/webhooks/stripe',
         eventType: event.type,
         eventId: event.id,
         stripeAccount: event.account,
      });
   }

   return createSuccessResponse(
      { received: true, eventType: event.type },
      'Webhook processed successfully'
   );
}

async function handleCheckoutSessionCompleted(
   session: Stripe.Checkout.Session
) {
   console.log(
      '🎯 [StripeWebhook] Processing checkout.session.completed event'
   );
   console.log('📋 [StripeWebhook] Session details:', {
      sessionId: session.id,
      paymentStatus: session.payment_status,
      paymentIntent: session.payment_intent,
      customerEmail: session.customer_email,
      amountTotal: session.amount_total,
      currency: session.currency,
   });

   // Validate session
   if (session.payment_status !== 'paid') {
      console.error(
         '❌ [StripeWebhook] Session not paid:',
         session.payment_status
      );
      throw new AppError(
         'Checkout session not paid',
         ErrorType.VALIDATION,
         ErrorSeverity.MEDIUM,
         400,
         true,
         { sessionId: session.id, paymentStatus: session.payment_status }
      );
   }

   // Extract metadata
   const metadata = session.metadata;
   console.log('📦 [StripeWebhook] Session metadata:', metadata);

   if (!metadata) {
      console.error('❌ [StripeWebhook] No metadata found in checkout session');
      throw new AppError(
         'No metadata found in checkout session',
         ErrorType.VALIDATION,
         ErrorSeverity.HIGH,
         400,
         true,
         { sessionId: session.id }
      );
   }

   // Validate required metadata fields (support phone-only flow)
   const requiredFields = ['amount', 'recipientName', 'senderName'];
   const missingFields = requiredFields.filter((field) => !metadata[field]);

   // Additionally require at least one contact method
   const hasRecipientEmail = Boolean(metadata.recipientEmail);
   const hasRecipientPhone = Boolean(metadata.recipientPhone);

   // Skip contact method check when gift card is pre-created (contact info is in DB)
   const hasGiftCardId = Boolean(metadata.giftCardId);
   if (missingFields.length > 0 || (!hasGiftCardId && !hasRecipientEmail && !hasRecipientPhone)) {
      console.error(
         '❌ [StripeWebhook] Missing required metadata fields or contact method:',
         {
            missingFields,
            hasRecipientEmail,
            hasRecipientPhone,
         }
      );
      throw new AppError(
         'Missing required metadata fields or contact method',
         ErrorType.VALIDATION,
         ErrorSeverity.HIGH,
         400,
         true,
         { sessionId: session.id, missingFields, hasRecipientEmail, hasRecipientPhone }
      );
   }

   // First, check if a gift card ID was provided in the metadata (for pre-created gift cards)
   const giftCardId = metadata.giftCardId;
   let result;

   if (giftCardId) {
      // A gift card was already created in the database before the checkout session
      console.log(
         '🔄 [StripeWebhook] Using pre-existing gift card:',
         giftCardId
      );

      // Prepare update data with all metadata fields
      const updateData: {
         paymentIntentId: string;
         status: string;
         recipientName?: string;
         recipientEmail?: string;
         recipientPhone?: string;
         senderName?: string;
         senderEmail?: string;
         senderPhone?: string;
         sendCopyToSender?: boolean;
         personalMessage?: string;
         sendScheduleTime?: Date;
         giftCardUrl?: string;
      } = {
         paymentIntentId: session.payment_intent as string,
         status: 'paid',
      };

      // Update with all available metadata fields
      if (metadata.recipientName)
         updateData.recipientName = metadata.recipientName;
      if (metadata.recipientEmail)
         updateData.recipientEmail = metadata.recipientEmail;
      if (metadata.recipientPhone)
         updateData.recipientPhone = metadata.recipientPhone;
      if (metadata.senderName) updateData.senderName = metadata.senderName;
      if (metadata.senderEmail) updateData.senderEmail = metadata.senderEmail;
      if (metadata.senderPhone) updateData.senderPhone = metadata.senderPhone;
      if (metadata.sendCopyToSender)
         updateData.sendCopyToSender = metadata.sendCopyToSender === 'true';
      if (metadata.personalMessage)
         updateData.personalMessage = metadata.personalMessage;
      if (metadata.sendScheduleTime)
         updateData.sendScheduleTime = new Date(metadata.sendScheduleTime);
      if (metadata.giftCardUrl) updateData.giftCardUrl = metadata.giftCardUrl;

      console.log('📋 [StripeWebhook] Updating gift card with metadata:', {
         giftCardId,
         fieldsToUpdate: Object.keys(updateData),
      });

      // AWS SQS publish happens after the gift card record is updated (see below),
      // to ensure we include the final code and persisted values.

      // Update the existing gift card with all available data
      const updatedGiftCard = await prisma.gift_card.update({
         where: { id: giftCardId },
         data: updateData,
      });

      console.log(
         '✅ [StripeWebhook] Pre-existing gift card updated successfully:',
         {
            giftCardId: updatedGiftCard.id,
            code: updatedGiftCard.code,
            status: updatedGiftCard.status,
            paymentIntentId: updatedGiftCard.paymentIntentId,
         }
      );

      // Send notifications for pre-existing gift cards since they weren't sent during creation
      let notificationResult;
      const isScheduled = Boolean(updatedGiftCard.sendScheduleTime);
      if (isScheduled) {
         console.log(
            '⏳ [StripeWebhook] Gift card has sendScheduleTime; skipping notifications until scheduled time',
            { sendScheduleTime: updatedGiftCard.sendScheduleTime?.toISOString() }
         );
         notificationResult = { success: true, errors: [] };
      } else {
         console.log(
            '📧 [StripeWebhook] Sending notifications for pre-existing gift card after payment success'
         );
         notificationResult = await NotificationService.sendGiftCardNotifications(
            updatedGiftCard.id
         );
      }

      console.log(
         '📊 [StripeWebhook] Notification result for pre-existing gift card:',
         {
            giftCardId: updatedGiftCard.id,
            emailSuccess: notificationResult.emailResult?.success,
            smsSuccess: notificationResult.smsResult?.success,
            errors: notificationResult.errors,
         }
      );

      result = {
         giftCard: {
            id: updatedGiftCard.id,
            code: updatedGiftCard.code,
            amount: Number(updatedGiftCard.amount),
            recipientName: updatedGiftCard.recipientName,
            recipientEmail: updatedGiftCard.recipientEmail,
            recipientPhone: updatedGiftCard.recipientPhone || undefined,
            senderName: updatedGiftCard.senderName,
            personalMessage: updatedGiftCard.personalMessage || undefined,
            paymentIntentId: updatedGiftCard.paymentIntentId,
            createdAt: updatedGiftCard.createdAt,
         },
         notificationResult,
      };

      console.log(
         '📊 [StripeWebhook] Pre-existing gift card processing complete:',
         {
            giftCardId: result.giftCard.id,
            code: result.giftCard.code,
            notificationSkipped: 'Already notified during creation',
         }
      );

      const storeId = process.env.SPAXZS_STORE_ID ? Number(process.env.SPAXZS_STORE_ID) : null;
      // Publish gift card information to AWS SQS (non-blocking)
      try {
         await AwsQueueService.sendGiftCardInfo({
            id: updatedGiftCard.id,
            code: updatedGiftCard.code,
            storeId: storeId,
            amount: Number(updatedGiftCard.amount),
            recipientName: updatedGiftCard.recipientName || undefined,
            recipientEmail: updatedGiftCard.recipientEmail || undefined,
            recipientPhone: updatedGiftCard.recipientPhone || undefined,
            senderName: updatedGiftCard.senderName || undefined,
            senderEmail: updatedGiftCard.senderEmail || undefined,
            senderPhone: updatedGiftCard.senderPhone || undefined,
            personalMessage: updatedGiftCard.personalMessage || undefined,
            paymentIntentId: updatedGiftCard.paymentIntentId || undefined,
            createdAt: updatedGiftCard.createdAt,
            organizationId: process.env.ORGANIZATION_ID || null,
         });
      } catch (queueError) {
         console.error('❌ [AWS SQS] Failed to publish pre-existing gift card info:', queueError);
      }
   } else {
      // Original flow for when no gift card ID was provided (backwards compatibility)
      console.log('🆕 [StripeWebhook] Creating gift card using original flow');

      // Extract gift card data from metadata
      console.log('🔧 [StripeWebhook] Extracting gift card data from metadata');
      const giftCardData = {
         amount: parseFloat(metadata.amount),
         recipientName: metadata.recipientName,
         recipientEmail: metadata.recipientEmail,
         recipientPhone: metadata.recipientPhone || undefined,
         senderName: metadata.senderName,
         senderEmail: metadata.senderEmail || undefined,
         senderPhone: metadata.senderPhone || undefined,
         personalMessage: metadata.personalMessage || undefined,
         paymentIntentId: session.payment_intent as string,
         inventoryId: metadata.inventoryId || undefined,
         organizationId: metadata.organizationId || process.env.ORGANIZATION_ID,
         giftCardCode: metadata.giftCardCode || undefined,
         sendScheduleTime: metadata.sendScheduleTime
            ? new Date(metadata.sendScheduleTime)
            : undefined,
         expiresAt: metadata.expiresAt
            ? new Date(metadata.expiresAt)
            : undefined,
         giftCardUrl: metadata.giftCardUrl || undefined,
      };

      console.log('📊 [StripeWebhook] Gift card data prepared:', {
         amount: giftCardData.amount,
         recipientEmail: giftCardData.recipientEmail,
         paymentIntentId: giftCardData.paymentIntentId,
         organizationId: giftCardData.organizationId,
         hasInventoryId: !!giftCardData.inventoryId,
         hasPersonalMessage: !!giftCardData.personalMessage,
         hasRecipientPhone: !!giftCardData.recipientPhone,
      });

      // Validate amount
      if (
         isNaN(giftCardData.amount) ||
         giftCardData.amount < 10 ||
         giftCardData.amount > 500
      ) {
         console.error('❌ [StripeWebhook] Invalid gift card amount:', {
            rawAmount: metadata.amount,
            parsedAmount: giftCardData.amount,
            isNaN: isNaN(giftCardData.amount),
         });
         throw new AppError(
            'Invalid gift card amount in session metadata',
            ErrorType.VALIDATION,
            ErrorSeverity.HIGH,
            400,
            true,
            { sessionId: session.id, amount: metadata.amount }
         );
      }

      console.log(
         '🚀 [StripeWebhook] Calling GiftCardService.createGiftCardWithNotifications'
      );
      console.log(
         '📋 [StripeWebhook] Data being sent to service:',
         giftCardData
      );

      // Create gift card and send notifications with error handling
      result = await GiftCardService.createGiftCardWithNotifications(
         giftCardData
      );


      console.log('✅ [StripeWebhook] Gift card created successfully:', {
         giftCardId: result.giftCard.id,
         giftCardCode: result.giftCard.code,
         amount: result.giftCard.amount,
      });
      // Publish gift card information to AWS SQS (non-blocking)
      try {
         await AwsQueueService.sendGiftCardInfo({
            id: result.giftCard.id,
            code: result.giftCard.code,
            amount: Number(result.giftCard.amount),
            recipientName: result.giftCard.recipientName || undefined,
            recipientEmail: result.giftCard.recipientEmail || undefined,
            recipientPhone: result.giftCard.recipientPhone || undefined,
            senderName: result.giftCard.senderName || undefined,
            senderEmail: result.giftCard.senderEmail || undefined,
            senderPhone: result.giftCard.senderPhone || undefined,
            personalMessage: result.giftCard.personalMessage || undefined,
            paymentIntentId: result.giftCard.paymentIntentId || undefined,
            createdAt: result.giftCard.createdAt || new Date().toISOString(),
            organizationId: process.env.ORGANIZATION_ID || null,
         });
      } catch (queueError) {
         console.error('❌ [AWS SQS] Failed to publish gift card info:', queueError);
      }
      
   }

   console.log('📧 [StripeWebhook] Notification result:', {
      emailSuccess: result.notificationResult.emailResult?.success,
      smsSuccess: result.notificationResult.smsResult?.success,
      errors: result.notificationResult.errors,
   });

   // Log any notification failures for monitoring
   if (result.notificationResult.errors.length > 0) {
      console.warn('⚠️ [StripeWebhook] Notification errors occurred:', {
         giftCardId: result.giftCard.id,
         errors: result.notificationResult.errors,
      });
   }

   console.log(
      '🎉 [StripeWebhook] Checkout session completed handler finished successfully'
   );
}

async function handleCheckoutSessionExpired(session: Stripe.Checkout.Session) {
   console.log('Checkout session expired:', session.id);

   // Log the expired session for monitoring
   console.info('Expired session details:', {
      sessionId: session.id,
      createdAt: new Date(session.created * 1000),
      expiresAt: new Date(session.expires_at * 1000),
      metadata: session.metadata,
   });

   // In a production system, you might want to:
   // 1. Clean up any pending records
   // 2. Send notification to customer about expired session
   // 3. Update analytics/metrics
}

async function handlePaymentIntentSucceeded(
   paymentIntent: Stripe.PaymentIntent
) {
   console.log('=== PAYMENT INTENT SUCCEEDED HANDLER START ===');
   console.log('Payment Intent ID:', paymentIntent.id);
   console.log('Payment Intent Amount:', paymentIntent.amount, 'cents');
   console.log('Payment Intent Currency:', paymentIntent.currency);
   console.log('Payment Intent Status:', paymentIntent.status);
   console.log('Payment Intent Metadata:', paymentIntent.metadata);

   try {
      // Find the gift card associated with this payment intent with retry logic
      // to handle race condition with checkout.session.completed
      let giftCard = null;
      let retryCount = 0;
      const maxRetries = 3;
      const retryDelay = 1000; // 1 second

      console.log(
         'Searching for gift card with payment_intent_id:',
         paymentIntent.id
      );

      while (!giftCard && retryCount < maxRetries) {
         console.log(
            `Attempt ${retryCount + 1}/${maxRetries} to find gift card...`
         );

         giftCard = await prisma.gift_card
            .findFirst({
               where: {
                  paymentIntentId: paymentIntent.id,
               },
            })
            .catch((dbError) => {
               console.error(
                  '💥 [DATABASE ERROR] Failed to search for gift card by payment intent:',
                  {
                     error: dbError.message,
                     code: dbError.code,
                     meta: dbError.meta,
                     paymentIntentId: paymentIntent.id,
                     attempt: retryCount + 1,
                     timestamp: new Date().toISOString(),
                     operation: 'prisma.gift_card.findFirst',
                  }
               );
               throw dbError;
            });

         if (giftCard) {
            console.log('✓ Gift card found:', {
               id: giftCard.id,
               code: giftCard.code,
               amount: giftCard.balance,
               status: giftCard.status,
               paymentIntentId: giftCard.paymentIntentId,
            });
         } else {
            retryCount++;
            console.log('✗ Gift card not found on attempt', retryCount);
            if (retryCount < maxRetries) {
               console.log(`Retrying in ${retryDelay}ms...`);
               await new Promise((resolve) => setTimeout(resolve, retryDelay));
            }
         }
      }

      if (!giftCard) {
         console.error(
            '=== CRITICAL: No gift card found after all retries ==='
         );
         console.error('Payment Intent ID:', paymentIntent.id);
         console.error(
            'This means checkout.session.completed may have failed or not been called yet'
         );

         // Log all gift cards to debug
         console.log(
            '🔍 [StripeWebhook] Fetching recent gift cards for debugging...'
         );
         const allGiftCards = await prisma.gift_card
            .findMany({
               orderBy: { createdAt: 'desc' },
               take: 5,
            })
            .catch((dbError) => {
               console.error(
                  '💥 [DATABASE ERROR] Failed to fetch recent gift cards for debugging:',
                  {
                     error: dbError.message,
                     code: dbError.code,
                     meta: dbError.meta,
                     paymentIntentId: paymentIntent.id,
                     timestamp: new Date().toISOString(),
                     operation: 'prisma.gift_card.findMany',
                  }
               );
               return []; // Return empty array to continue execution
            });
         console.error(
            'Recent gift cards in database:',
            allGiftCards.map((gc) => ({
               id: gc.id,
               paymentIntentId: gc.paymentIntentId,
               createdAt: gc.createdAt,
            }))
         );

         return;
      }

      // Create or update transaction record
      console.log('Creating/updating transaction with:', {
         giftCardId: giftCard.id,
         paymentIntentId: paymentIntent.id,
         amount: paymentIntent.amount / 100,
         currency: paymentIntent.currency.toUpperCase(),
         status: 'succeeded',
      });

      const transaction = await PaymentService.createOrUpdateTransaction(
         giftCard.id,
         paymentIntent.id,
         paymentIntent.amount / 100, // Convert from cents to dollars
         paymentIntent.currency.toUpperCase(),
         'succeeded'
      );

      console.log('✓✓✓ Transaction record created/updated successfully:', {
         transactionId: transaction.id,
         giftCardId: giftCard.id,
         paymentIntentId: paymentIntent.id,
         amount: transaction.amount,
         currency: transaction.currency,
         status: transaction.status,
         createdAt: transaction.createdAt,
      });

      // Update gift card status if needed
      if (giftCard.status !== 'paid') {
         console.log(
            '💳 [StripeWebhook] Updating gift card status from',
            giftCard.status,
            'to paid'
         );
         await prisma.gift_card
            .update({
               where: { id: giftCard.id },
               data: { status: 'paid' },
            })
            .catch((dbError) => {
               console.error(
                  '💥 [DATABASE ERROR] Failed to update gift card status to paid:',
                  {
                     error: dbError.message,
                     code: dbError.code,
                     meta: dbError.meta,
                     giftCardId: giftCard.id,
                     currentStatus: giftCard.status,
                     targetStatus: 'paid',
                     paymentIntentId: paymentIntent.id,
                     timestamp: new Date().toISOString(),
                     operation: 'prisma.gift_card.update',
                  }
               );

               if (dbError.code === 'P2025') {
                  console.error(
                     '🚫 [DATABASE ERROR] Gift card not found for status update:',
                     {
                        giftCardId: giftCard.id,
                        cause: dbError.meta?.cause,
                     }
                  );
               }

               throw dbError;
            });
         console.log(
            '✅ [StripeWebhook] Gift card status updated to paid:',
            giftCard.id
         );
      } else {
         console.log(
            'ℹ️ [StripeWebhook] Gift card already paid, no status update needed'
         );
      }

      // Gift card delivery notifications are handled by GiftCardService.createGiftCardWithNotifications
      // during the checkout.session.completed event, so no additional notifications needed here
      console.log(
         '=== GIFT CARD DELIVERY HANDLED BY CHECKOUT SESSION COMPLETED ==='
      );
      console.log(
         '✓ Gift card notifications already sent during creation for gift card:',
         giftCard.id
      );

      console.log('=== PAYMENT INTENT SUCCEEDED HANDLER COMPLETE ===');
   } catch (error) {
      throw await ErrorHandler.handleError(error, {
         paymentIntentId: paymentIntent.id,
         operation: 'handlePaymentIntentSucceeded',
      });
   }
}

async function handleChargeUpdated(charge: Stripe.Charge) {
   console.log('=== CHARGE UPDATED HANDLER START ===');
   console.log('Charge ID:', charge.id);
   console.log('Payment Intent ID:', charge.payment_intent);
   console.log('Amount:', charge.amount);
   console.log('Status:', charge.status);
   console.log('Captured:', charge.captured);
   console.log('Paid:', charge.paid);

   // Log any important status changes
   if (charge.disputed) {
      console.log('⚠️  Charge has been disputed');
   }

   if (charge.amount_refunded > 0) {
      console.log('💰 Partial refund detected:', charge.amount_refunded);
   }

   if (charge.failure_code) {
      console.log(
         '❌ Charge failure:',
         charge.failure_code,
         charge.failure_message
      );
   }

   console.log('=== CHARGE UPDATED HANDLER COMPLETE ===');
}
