import { NextRequest, NextResponse } from 'next/server';
import { PaymentService } from '@/lib/payment/payment-service';

export async function GET(
   request: NextRequest,
   { params }: { params: Promise<{ sessionId: string }> }
) {
   try {
      const { sessionId } = await params;

      if (!sessionId) {
         return NextResponse.json(
            { error: 'Session ID is required' },
            { status: 400 }
         );
      }

      // Retrieve session from Stripe
      const session = await PaymentService.getCheckoutSession(sessionId);

      if (!session) {
         return NextResponse.json(
            { error: 'Session not found' },
            { status: 404 }
         );
      }

      // Return relevant session information
      return NextResponse.json({
         id: session.id,
         payment_status: session.payment_status,
         customer_email: session.customer_email,
         amount_total: session.amount_total,
         currency: session.currency,
         metadata: session.metadata,
         created: session.created,
      });
   } catch (error) {
      console.error('Error retrieving session:', error);
      return NextResponse.json(
         { error: 'Failed to retrieve session' },
         { status: 500 }
      );
   }
}
