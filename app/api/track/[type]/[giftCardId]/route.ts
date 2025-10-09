import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';

// 1x1 transparent pixel GIF
const TRACKING_PIXEL = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  'base64'
);

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ type: string; giftCardId: string }> }
) {
  try {
    const { type, giftCardId } = await params;

    // Validate tracking type
    if (type !== 'email' && type !== 'sms') {
      return NextResponse.json(
        { error: 'Invalid tracking type' },
        { status: 400 }
      );
    }

    // Update gift card tracking data
    if (type === 'email') {
      await prisma.gift_card.update({
        where: { id: giftCardId },
        data: {
          emailOpenedAt: new Date(),
          emailOpenCount: {
            increment: 1,
          },
        },
      });

      console.log(`📧 Email opened for gift card: ${giftCardId}`);

      // Return a 1x1 transparent pixel for email tracking
      return new NextResponse(TRACKING_PIXEL, {
        status: 200,
        headers: {
          'Content-Type': 'image/gif',
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
      });
    } else if (type === 'sms') {
      await prisma.gift_card.update({
        where: { id: giftCardId },
        data: {
          smsClickedAt: new Date(),
          smsClickCount: {
            increment: 1,
          },
        },
      });

      console.log(`📱 SMS link clicked for gift card: ${giftCardId}`);

      // Get the gift card to redirect to the appropriate page
      const giftCard = await prisma.gift_card.findUnique({
        where: { id: giftCardId },
        select: { code: true },
      });

      // Redirect to the gift card redemption page
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || process.env.VERCEL_URL || 'https://giftflowpro.com';
      const redirectUrl = giftCard 
        ? `${baseUrl}/redeem/${giftCard.code}`
        : baseUrl;

      return NextResponse.redirect(redirectUrl);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Tracking error:', error);
    
    try {
      const { type } = await params;
      
      // For email tracking, still return the pixel even if there's an error
      if (type === 'email') {
        return new NextResponse(TRACKING_PIXEL, {
          status: 200,
          headers: {
            'Content-Type': 'image/gif',
            'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          },
        });
      }
    } catch (paramError) {
      console.error('Error accessing params in error handler:', paramError);
    }

    // For SMS, redirect to homepage on error
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || process.env.VERCEL_URL || 'https://giftflowpro.com';
    return NextResponse.redirect(baseUrl);
  }
}
