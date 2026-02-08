import Stripe from 'stripe';
import prisma from '@/lib/db';
import { stripeConfig, getStripeKeys } from '@/lib/config/stripe';
import { ErrorHandler } from '@/lib/utils/error-handler';

/**
 * Gets a Stripe instance for the given organization
 */
async function getStripeInstance(organizationId?: string): Promise<Stripe> {
   const keys = await getStripeKeys(organizationId);
   return new Stripe(keys.secretKey, {
      apiVersion: stripeConfig.apiVersion,
   });
}

export interface CheckoutSessionData {
   amount: number;
   recipientName: string;
   recipientEmail?: string;
   recipientPhone?: string;
   senderName: string;
   senderEmail?: string;
   senderPhone?: string;
   sendCopyToSender?: boolean;
   personalMessage?: string;
   inventoryId?: string;
   sendScheduleTime?: string; // ISO string format for datetime
   giftCardCode?: string;
   organizationId?: string;
   status?: string;
   expiresAt?: string; // ISO string format for datetime
   giftCardUrl?: string;
}

export interface CheckoutSessionResult {
   sessionId: string;
   url: string;
}

export class PaymentService {
   /**
    * Creates a Stripe Checkout session for gift card purchase
    */
   static async createCheckoutSession(
      data: CheckoutSessionData,
      successUrl: string,
      cancelUrl: string
   ): Promise<CheckoutSessionResult> {
      try {
         const stripe = await getStripeInstance(data.organizationId);
         const session = await stripe.checkout.sessions.create({
            line_items: [
               {
                  price_data: {
                     currency: 'usd',
                     product_data: {
                        name: 'Digital Gift Card',
                        description: `Gift card for ${data.recipientName}`,
                        images: [], // Add gift card image URL if available
                     },
                     unit_amount: Math.round(data.amount * 100), // Convert to cents
                  },
                  quantity: 1,
               },
            ],
            mode: 'payment',
            success_url: successUrl,
            cancel_url: cancelUrl,
            metadata: {
               recipientName: data.recipientName,
               recipientEmail: data.recipientEmail || '',
               recipientPhone: data.recipientPhone || '',
               senderName: data.senderName,
               personalMessage: data.personalMessage || '',
               amount: data.amount.toString(),
               inventoryId: data.inventoryId || '',
            },
            customer_email: data.recipientEmail ? data.recipientEmail : undefined,
         });

         if (!session.id || !session.url) {
            throw new Error('Failed to create checkout session');
         }

         return {
            sessionId: session.id,
            url: session.url,
         };
      } catch (error) {
         console.error('Error creating checkout session:', error);
         throw new Error('Failed to create payment session');
      }
   }

   /**
    * Creates a Stripe Checkout session for gift card purchase with a pre-existing gift card ID
    */
   static async createCheckoutSessionWithGiftCard(
      data: CheckoutSessionData,
      successUrl: string,
      cancelUrl: string,
      giftCardId?: string
   ): Promise<CheckoutSessionResult> {
      try {
         const stripe = await getStripeInstance(data.organizationId);
         const metadata: Record<string, string> = {
            giftCardCode: data.giftCardCode || '',
            amount: data.amount.toString(),
            status: data.status || 'pending',
            recipientName: data.recipientName,
            senderName: data.senderName,
            personalMessage: data.personalMessage || '',
            inventoryId: data.inventoryId || '',
            organizationId: data.organizationId || '',
            sendScheduleTime: data.sendScheduleTime || '',
            expiresAt: data.expiresAt || '',
            giftCardUrl: data.giftCardUrl || '',
         };

         // Only include contact fields if they have actual values
         // Empty strings cause Boolean('') === false in webhook validation
         if (data.recipientEmail) metadata.recipientEmail = data.recipientEmail;
         if (data.recipientPhone) metadata.recipientPhone = data.recipientPhone;
         if (data.senderEmail) metadata.senderEmail = data.senderEmail;
         if (data.senderPhone) metadata.senderPhone = data.senderPhone;

         if (giftCardId) {
            metadata.giftCardId = giftCardId;
         }

         const session = await stripe.checkout.sessions.create({
            line_items: [
               {
                  price_data: {
                     currency: 'usd',
                     product_data: {
                        name: 'Digital Gift Card',
                        description: `Gift card for ${data.recipientName}`,
                        images: [], // Add gift card image URL if available
                     },
                     unit_amount: Math.round(data.amount * 100), // Convert to cents
                  },
                  quantity: 1,
               },
            ],
            mode: 'payment',
            success_url: successUrl,
            cancel_url: cancelUrl,
            metadata,
            customer_email: data.recipientEmail ? data.recipientEmail : undefined,
         });

         if (!session.id || !session.url) {
            throw new Error('Failed to create checkout session');
         }

         return {
            sessionId: session.id,
            url: session.url,
         };
      } catch (error) {
         console.error(
            'Error creating checkout session with gift card metadata:',
            error
         );
         throw new Error('Failed to create payment session');
      }
   }

   /**
    * Retrieves a checkout session by ID
    */
   static async getCheckoutSession(
      sessionId: string,
      organizationId?: string
   ): Promise<Stripe.Checkout.Session> {
      try {
         const stripe = await getStripeInstance(organizationId);
         return await stripe.checkout.sessions.retrieve(sessionId);
      } catch (error) {
         console.error('Error retrieving checkout session:', error);
         throw new Error('Failed to retrieve payment session');
      }
   }

   /**
    * Updates metadata on an existing Stripe Checkout session
    */
   static async updateCheckoutSessionMetadata(
      sessionId: string,
      metadata: Record<string, string | undefined | null>,
      organizationId?: string
   ): Promise<void> {
      try {
         const stripe = await getStripeInstance(organizationId);
         const sanitizedMetadata = Object.entries(metadata).reduce<
            Record<string, string>
         >((acc, [key, value]) => {
            if (value !== undefined && value !== null) {
               acc[key] = value;
            }
            return acc;
         }, {});

         if (Object.keys(sanitizedMetadata).length === 0) {
            return;
         }

         await stripe.checkout.sessions.update(sessionId, {
            metadata: sanitizedMetadata,
         });
      } catch (error) {
         console.error('Error updating checkout session metadata:', error);
         throw new Error('Failed to update checkout session metadata');
      }
   }

   /**
    * Verifies webhook signature and returns the event
    */
   static async verifyWebhookSignature(
      payload: string | Buffer,
      signature: string,
      secret: string,
      organizationId?: string
   ): Promise<Stripe.Event> {
      try {
         const stripe = await getStripeInstance(organizationId);
         return stripe.webhooks.constructEvent(payload, signature, secret);
      } catch (error) {
         console.error('Webhook signature verification failed:', error);
         throw new Error('Invalid webhook signature');
      }
   }

   /**
    * Retrieves a Stripe PaymentIntent by ID
    */
   static async getPaymentIntent(
      paymentIntentId: string,
      organizationId?: string
   ): Promise<Stripe.PaymentIntent> {
      try {
         const stripe = await getStripeInstance(organizationId);
         const paymentIntent = await stripe.paymentIntents.retrieve(
            paymentIntentId
         );
         return paymentIntent;
      } catch (error) {
         throw await ErrorHandler.handleError(error, {
            paymentIntentId,
            operation: 'getPaymentIntent',
         });
      }
   }

   /**
    * Creates or updates a transaction record in the database
    */
   static async createOrUpdateTransaction(
      giftCardId: string,
      stripePaymentIntentId: string,
      amount: number,
      currency: string = 'USD',
      status: string
   ): Promise<{
      id: string;
      giftCardId: string;
      stripePaymentIntentId: string;
      amount: number;
      currency: string;
      status: string;
      createdAt: Date;
   }> {
      console.log('--- PaymentService.createOrUpdateTransaction called ---');
      console.log('Input parameters:', {
         giftCardId,
         stripePaymentIntentId,
         amount,
         currency,
         status,
      });

      try {
         // Check if transaction already exists
         console.log(
            'Checking for existing transaction with payment_intent_id:',
            stripePaymentIntentId
         );
         const existingTransaction = await prisma.transaction.findFirst({
            where: {
               stripePaymentIntentId,
            },
         });

         if (existingTransaction) {
            console.log('Found existing transaction:', {
               id: existingTransaction.id,
               currentStatus: existingTransaction.status,
               newStatus: status,
            });

            // Update existing transaction
            console.log('Updating existing transaction...');
            const updatedTransaction = await prisma.transaction.update({
               where: { id: existingTransaction.id },
               data: {
                  status,
                  amount,
                  currency,
               },
            });

            console.log(
               '✓ Transaction updated successfully:',
               updatedTransaction.id
            );
            return {
               ...updatedTransaction,
               amount: Number(updatedTransaction.amount),
            };
         } else {
            console.log('No existing transaction found, creating new one...');

            // Create new transaction
            const newTransaction = await prisma.transaction.create({
               data: {
                  giftCardId,
                  stripePaymentIntentId,
                  amount,
                  currency,
                  status,
               },
            });

            console.log('✓✓✓ NEW TRANSACTION CREATED:', {
               id: newTransaction.id,
               giftCardId: newTransaction.giftCardId,
               stripePaymentIntentId: newTransaction.stripePaymentIntentId,
               amount: newTransaction.amount,
               currency: newTransaction.currency,
               status: newTransaction.status,
               createdAt: newTransaction.createdAt,
            });

            return {
               ...newTransaction,
               amount: Number(newTransaction.amount),
            };
         }
      } catch (error) {
         console.error('ERROR in createOrUpdateTransaction:', error);
         console.error('Error details:', {
            giftCardId,
            stripePaymentIntentId,
            amount,
            currency,
            status,
         });

         throw await ErrorHandler.handleError(error, {
            giftCardId,
            stripePaymentIntentId,
            amount,
            currency,
            status,
            operation: 'createOrUpdateTransaction',
         });
      }
   }

   /**
    * Processes a successful checkout session
    */
   static async processSuccessfulCheckout(
      session: Stripe.Checkout.Session
   ): Promise<void> {
      if (session.payment_status !== 'paid') {
         throw new Error('Payment not completed');
      }

      // Extract metadata
      const metadata = session.metadata;
      if (!metadata) {
         throw new Error('Missing session metadata');
      }

      // This will be handled by the webhook handler
      console.log('Processing successful checkout for session:', session.id);
   }
}
