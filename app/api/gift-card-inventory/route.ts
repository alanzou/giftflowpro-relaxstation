import { NextRequest } from 'next/server';
import prisma from '@/lib/db';
import { createSuccessResponse, withGET } from '@/lib/utils/api-middleware';

async function handleGET(request: NextRequest) {
   const { searchParams } = new URL(request.url);
   const categoryId = searchParams.get('categoryId');

   try {
      const whereClause = categoryId ? { category_id: categoryId } : {};
      
      const inventoryItems = await prisma.gift_card_inventory.findMany({
         where: whereClause,
         include: {
            category: {
               select: {
                  id: true,
                  name: true,
               },
            },
         },
         orderBy: {
            sort_order: 'asc',
         },
      });

      return createSuccessResponse(
         inventoryItems,
         'Gift card inventory retrieved successfully'
      );
   } catch (error) {
      console.error('Error fetching gift card inventory:', error);
      throw new Error('Failed to fetch gift card inventory');
   }
}

export const GET = withGET(handleGET, {
   rateLimit: {
      requests: 100,
      windowMs: 60000, // 100 requests per minute
   },
   timeout: 5000,
});