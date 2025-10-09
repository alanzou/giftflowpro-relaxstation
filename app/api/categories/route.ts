import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { ErrorHandler } from '@/lib/utils/error-handler';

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

      // Fetch active categories with their inventory count
      const categories = await prisma.gift_card_category.findMany({
         where: {
            is_active: true,
         },
         include: {
            inventory: {
               where: {
                  gift_cards: {
                     some: {
                        organizationId: organizationId,
                     },
                  },
               },
               select: {
                  id: true,
               },
            },
            _count: {
               select: {
                  inventory: true,
               },
            },
         },
         orderBy: {
            sort_order: 'asc',
         },
      });

      // Transform the data to include inventory count
      const categoriesWithCount = categories.map(category => ({
         id: category.id,
         name: category.name,
         category_image: category.category_image,
         sort_order: category.sort_order,
         inventory_count: category._count.inventory,
         created_at: category.created_at,
         updated_at: category.updated_at,
      }));

      return NextResponse.json({
         success: true,
         data: categoriesWithCount,
      });
   } catch (error) {
      console.error('Error fetching categories:', error);
      const appError = await ErrorHandler.handleError(error, {
         operation: 'fetch_categories',
         organizationId: process.env.ORGANIZATION_ID,
      });
      return ErrorHandler.createErrorResponse(appError);
   }
}