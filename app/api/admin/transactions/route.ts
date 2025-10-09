import { NextRequest } from 'next/server';
import { PrismaClient } from '@/lib/generated/prisma';
import type { Prisma, DeliveryStatus } from '@/lib/generated/prisma';
import { withGET, createSuccessResponse } from '@/lib/utils/api-middleware';

const prisma = new PrismaClient();

async function handleGET(request: NextRequest) {
   try {
      const { searchParams } = new URL(request.url);
      const status = searchParams.get('status');
      const dateFrom = searchParams.get('dateFrom');
      const dateTo = searchParams.get('dateTo');
      const search = searchParams.get('search');
      const deliveryStatus = searchParams.get('deliveryStatus');

      // Build where clause for transactions
      const where: Prisma.TransactionWhereInput = {};

      if (status) {
         where.status = status;
      }

      if (dateFrom || dateTo) {
         const createdAtFilter: Prisma.DateTimeFilter<'Transaction'> = {};
         if (dateFrom) {
            createdAtFilter.gte = new Date(dateFrom);
         }
         if (dateTo) {
            createdAtFilter.lte = new Date(dateTo + 'T23:59:59.999Z');
         }
         where.createdAt = createdAtFilter;
      }

      // Build where clause for gift card search
      const giftCardWhere: Prisma.gift_cardWhereInput = {};

      if (search) {
         giftCardWhere.OR = [
            { code: { contains: search, mode: 'insensitive' } },
            { recipientName: { contains: search, mode: 'insensitive' } },
            { recipientEmail: { contains: search, mode: 'insensitive' } },
            { senderName: { contains: search, mode: 'insensitive' } },
         ];
      }

      if (deliveryStatus) {
         giftCardWhere.deliveryLogs = {
            some: {
               status: deliveryStatus as DeliveryStatus,
            },
         };
      }

      // Combine where clauses
      if (Object.keys(giftCardWhere).length > 0) {
         where.giftCard = giftCardWhere;
      }

      // Fetch transactions with related data
      const transactions = await prisma.transaction.findMany({
         where,
         include: {
            giftCard: {
               include: {
                  deliveryLogs: {
                     orderBy: {
                        createdAt: 'desc',
                     },
                  },
               },
            },
         },
         orderBy: {
            createdAt: 'desc',
         },
         take: 100, // Limit to 100 transactions for performance
      });

      // Calculate metrics
      const totalTransactions = await prisma.transaction.count();

      const totalSalesResult = await prisma.transaction.aggregate({
         where: { status: 'succeeded' },
         _sum: {
            amount: true,
         },
      });

      const deliveryMetrics = await prisma.deliveryLog.groupBy({
         by: ['status'],
         _count: {
            status: true,
         },
      });

      const successfulDeliveries = deliveryMetrics
         .filter((metric) => metric.status === 'sent')
         .reduce((sum, metric) => sum + metric._count.status, 0);

      const failedDeliveries = deliveryMetrics
         .filter((metric) => metric.status === 'failed')
         .reduce((sum, metric) => sum + metric._count.status, 0);

      const metrics = {
         totalSales: Number(totalSalesResult._sum.amount || 0),
         totalTransactions,
         successfulDeliveries,
         failedDeliveries,
      };

      // Transform transactions for frontend
      const transformedTransactions = transactions.map((transaction) => ({
         id: transaction.id,
         giftCardId: transaction.giftCardId,
         stripePaymentIntentId: transaction.stripePaymentIntentId,
         amount: Number(transaction.amount),
         currency: transaction.currency,
         status: transaction.status,
         createdAt: transaction.createdAt.toISOString(),
         giftCard: {
            id: transaction.giftCard.id,
            code: transaction.giftCard.code,
            recipientName: transaction.giftCard.recipientName,
            recipientEmail: transaction.giftCard.recipientEmail,
            recipientPhone: transaction.giftCard.recipientPhone,
            senderName: transaction.giftCard.senderName,
            status: transaction.giftCard.status,
            deliveryLogs: transaction.giftCard.deliveryLogs.map((log) => ({
               id: log.id,
               deliveryType: log.deliveryType,
               status: log.status,
               attemptCount: log.attemptCount,
               errorMessage: log.errorMessage,
               lastAttemptAt: log.lastAttemptAt.toISOString(),
            })),
         },
      }));

      return createSuccessResponse(
         {
            transactions: transformedTransactions,
            metrics,
         },
         'Transactions fetched successfully'
      );
   } catch (error) {
      console.error('Error fetching admin transactions:', error);
      throw error; // Let middleware handle the error
   } finally {
      await prisma.$disconnect();
   }
}

export const GET = withGET(handleGET, {
   rateLimit: {
      requests: 100,
      windowMs: 60000, // 100 requests per minute
   },
   timeout: 30000, // 30 seconds
});
