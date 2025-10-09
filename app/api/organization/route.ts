import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { ErrorHandler } from '@/lib/utils/error-handler';

// GET /api/organization
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const organizationId = searchParams.get('organizationId') || process.env.ORGANIZATION_ID;

    if (!organizationId) {
      return NextResponse.json(
        { error: 'Organization ID is required' },
        { status: 400 }
      );
    }

    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: {
        id: true,
        name: true,
        email: true,
        address: true,
        logo_url: true,
        phone: true,
        sms_phone: true,
      },
    });

    if (!organization) {
      return NextResponse.json(
        { success: false, error: 'Organization not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: organization });
  } catch (error) {
    console.error('Error fetching organization:', error);
    const appError = await ErrorHandler.handleError(error, {
      operation: 'fetch_organization',
      organizationId: process.env.ORGANIZATION_ID,
    });
    return ErrorHandler.createErrorResponse(appError);
  }
}