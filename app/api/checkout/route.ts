import { NextRequest } from 'next/server';
import {
   PaymentService,
   CheckoutSessionData,
} from '@/lib/payment/payment-service';
import { z } from 'zod';
import { withPOST, createSuccessResponse } from '@/lib/utils/api-middleware';
import { ServiceDegradation } from '@/lib/utils/error-handler';
import prisma from '@/lib/db';
import { GiftCardService } from '@/lib/gift-card/gift-card-service';
import { Prisma } from '@/lib/generated/prisma';

const checkoutSchema = z
   .object({
      amount: z.number().min(10).max(500),
      recipientName: z.string().min(1).max(255),
      recipientEmail: z.string().email().max(255).optional(),
      recipientPhone: z.string().optional(),
      senderName: z.string().min(1).max(255),
      senderEmail: z.string().email().optional(),
      senderPhone: z.string().optional(),
      sendCopyToSender: z.boolean().optional().default(false),
      personalMessage: z.string().max(500).optional(),
      inventoryId: z.string().optional(),
      sendScheduleTime: z.string().datetime().optional(),
   })
   .refine(
      (data) => Boolean(data.recipientEmail) || Boolean(data.recipientPhone),
      {
         message: 'At least one contact method (email or phone) is required',
         path: ['recipientEmail'],
      }
   );

async function handlePOST(request: NextRequest) {
   const body = await request.json();

   // Validate request data
   const validatedData = checkoutSchema.parse(body);

   console.log('[CheckoutRoute] Validated checkout payload:', {
      hasSenderEmail: Boolean(validatedData.senderEmail),
      hasSenderPhone: Boolean(validatedData.senderPhone),
      keys: Object.keys(validatedData),
   });

   // Generate a unique gift card code for this transaction
   const giftCardCode = GiftCardService.generateGiftCardCode();

   // Build success/cancel URLs from request context
   const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL ||
      `${request.nextUrl.protocol}//${request.nextUrl.host}`;

   const successUrl = `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`;
   const cancelUrl = `${baseUrl}/checkout/cancel`;

   // Prepare metadata for the checkout session (gift card persisted later)
   const checkoutSessionData: CheckoutSessionData = {
      ...validatedData,
      giftCardCode,
      organizationId: process.env.ORGANIZATION_ID || '',
      status: 'pending',
      sendScheduleTime: validatedData.sendScheduleTime ?? '',
      expiresAt: '',
      giftCardUrl: '',
   };

   const sessionResult = await ServiceDegradation.withGracefulDegradation(
      'Stripe',
      async () => {
         return await PaymentService.createCheckoutSessionWithGiftCard(
            checkoutSessionData,
            successUrl,
            cancelUrl
         );
      },
      undefined, // No fallback for payment processing
      {
         timeout: 10000,
         retries: 2,
         fallbackOnError: false,
      }
   );

   console.log('[CheckoutRoute] Stripe checkout session created:', {
      sessionId: sessionResult.sessionId,
      urlCreated: Boolean(sessionResult.url),
   });

   let createdGiftCard: Awaited<ReturnType<typeof prisma.gift_card.create>> | null = null;

   try {
      const giftCardDbData: Prisma.gift_cardCreateInput = {
         code: giftCardCode,
         amount: validatedData.amount,
         balance: validatedData.amount,
         recipientName: validatedData.recipientName,
         senderName: validatedData.senderName,
         paymentIntentId: sessionResult.sessionId,
         status: 'pending',
      };

      // Only include optional fields if provided
      if (validatedData.recipientEmail) {
         giftCardDbData.recipientEmail = validatedData.recipientEmail;
      }
      if (validatedData.recipientPhone) {
         giftCardDbData.recipientPhone = validatedData.recipientPhone;
      }
      if (validatedData.senderEmail) {
         giftCardDbData.senderEmail = validatedData.senderEmail;
      }
      if (validatedData.senderPhone) {
         giftCardDbData.senderPhone = validatedData.senderPhone;
      }
      if (validatedData.sendCopyToSender !== undefined) {
         giftCardDbData.sendCopyToSender = validatedData.sendCopyToSender;
      }
      if (validatedData.personalMessage) {
         giftCardDbData.personalMessage = validatedData.personalMessage;
      }
      if (validatedData.sendScheduleTime) {
         giftCardDbData.sendScheduleTime = new Date(validatedData.sendScheduleTime);
      }
      if (validatedData.inventoryId) {
         giftCardDbData.inventory = {
            connect: { id: validatedData.inventoryId },
         };
      }
      if (process.env.ORGANIZATION_ID) {
         giftCardDbData.Organization = {
            connect: { id: process.env.ORGANIZATION_ID },
         };
      }

      console.log('[CheckoutRoute] Persisting gift card after checkout session:', {
         hasSenderEmail: Boolean(giftCardDbData.senderEmail),
         hasSenderPhone: Boolean(giftCardDbData.senderPhone),
      });

      createdGiftCard = await prisma.gift_card.create({
         data: giftCardDbData,
      });

      console.log('[CheckoutRoute] Gift card persisted:', {
         giftCardId: createdGiftCard.id,
         code: createdGiftCard.code,
         status: createdGiftCard.status,
      });

      await PaymentService.updateCheckoutSessionMetadata(sessionResult.sessionId, {
         giftCardId: createdGiftCard.id,
         giftCardCode: createdGiftCard.code,
         status: createdGiftCard.status,
         organizationId: createdGiftCard.organizationId || undefined,
         expiresAt: createdGiftCard.expiresAt.toISOString(),
         sendScheduleTime: createdGiftCard.sendScheduleTime
            ? createdGiftCard.sendScheduleTime.toISOString()
            : undefined,
         giftCardUrl: createdGiftCard.giftCardUrl || undefined,
      });

      console.log('[CheckoutRoute] Checkout session metadata updated with gift card linkage');

      return createSuccessResponse(
         {
            sessionId: sessionResult.sessionId,
            url: sessionResult.url,
            giftCardId: createdGiftCard.id,
         },
         'Checkout session created successfully'
      );
   } catch (error) {
      if (createdGiftCard) {
         await prisma.gift_card
            .delete({ where: { id: createdGiftCard.id } })
            .catch((cleanupError) => {
               console.error('[CheckoutRoute] Failed to clean up gift card after error:', {
                  giftCardId: createdGiftCard?.id,
                  cleanupError,
               });
            });
      }

      throw error;
   }
}

export const POST = withPOST(handlePOST, {
   rateLimit: {
      requests: 20,
      windowMs: 60000, // 20 requests per minute
   },
   timeout: 15000, // 15 seconds
});
