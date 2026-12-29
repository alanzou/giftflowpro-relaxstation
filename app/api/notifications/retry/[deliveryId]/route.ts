/**
 * Notification Retry API Route
 * POST /api/notifications/retry/[deliveryId] - Retry a failed notification delivery
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

import { NextRequest } from 'next/server';
import { NotificationService } from '@/lib/services/notification';
import { withPOST, createSuccessResponse } from '@/lib/utils/api-middleware';
import {
   ErrorHandler,
   ErrorType,
   ErrorSeverity,
   AppError,
} from '@/lib/utils/error-handler';

interface RouteParams {
   params: Promise<{
      deliveryId: string;
   }>;
}

async function handlePOST(
   request: NextRequest,
   context: any,
   { params }: RouteParams
) {
   const { deliveryId } = await params;

   // Validate delivery ID format
   if (
      !deliveryId ||
      typeof deliveryId !== 'string' ||
      deliveryId.length < 10
   ) {
      throw new AppError(
         'Invalid delivery ID format',
         ErrorType.VALIDATION,
         ErrorSeverity.LOW,
         400,
         true,
         { deliveryId }
      );
   }

   try {
      // Attempt to retry the failed delivery
      const retryResult = await NotificationService.retryFailedDelivery(
         deliveryId
      );

      if (!retryResult.success) {
         throw new AppError(
            retryResult.error || 'Retry failed',
            ErrorType.NOTIFICATION,
            ErrorSeverity.MEDIUM,
            400,
            true,
            { deliveryId, retryResult }
         );
      }

      return createSuccessResponse(
         {
            deliveryId,
            retryResult: {
               success: retryResult.success,
               messageId: retryResult.result?.messageId,
            },
         },
         'Delivery retry completed successfully'
      );
   } catch (error) {
      throw await ErrorHandler.handleError(error, {
         endpoint: '/api/notifications/retry',
         deliveryId,
         operation: 'retryDelivery',
      });
   }
}

export const POST = withPOST(handlePOST, {
   requireAuth: true,
   rateLimit: {
      requests: 5,
      windowMs: 60000, // 5 retries per minute per IP
   },
   timeout: 30000, // 30 seconds
});
