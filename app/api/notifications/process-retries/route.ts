import { NextRequest, NextResponse } from 'next/server';
import { NotificationService } from '../../../../lib/services/notification';

function isAuthorized(request: NextRequest): boolean {
   const token = process.env.RETRY_PROCESS_TOKEN;
   return Boolean(token) && request.headers.get('authorization') === `Bearer ${token}`;
}

export async function POST(request: NextRequest) {
   try {
      if (!isAuthorized(request)) {
         return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      await NotificationService.processAutomaticRetries();

      return NextResponse.json({
         success: true,
         message: 'Automatic retries processed successfully',
      });
   } catch (error: unknown) {
      console.error('Process retries API error:', error);
      return NextResponse.json(
         { error: 'Internal server error' },
         { status: 500 }
      );
   }
}

export async function GET(request: NextRequest) {
   try {
      if (!isAuthorized(request)) {
         return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      // Get failed deliveries that need retry
      const failedDeliveries = await NotificationService.getFailedDeliveries(
         20
      );

      return NextResponse.json({
         count: failedDeliveries.length,
         deliveries: failedDeliveries.map((delivery) => ({
            id: delivery.id,
            giftCardId: delivery.giftCardId,
            deliveryType: delivery.deliveryType,
            status: delivery.status,
            attemptCount: delivery.attemptCount,
            errorMessage: delivery.errorMessage,
            lastAttemptAt: delivery.lastAttemptAt,
            giftCard: {
               code: delivery.giftCard.code,
               amount: delivery.giftCard.amount,
               recipientName: delivery.giftCard.recipientName,
               recipientEmail: delivery.giftCard.recipientEmail,
               recipientPhone: delivery.giftCard.recipientPhone,
            },
         })),
      });
   } catch (error: unknown) {
      console.error('Get failed deliveries API error:', error);
      return NextResponse.json(
         { error: 'Internal server error' },
         { status: 500 }
      );
   }
}
