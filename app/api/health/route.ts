/**
 * Health Check API Route
 * GET /api/health - Check application health status
 */

import { createHealthCheckHandler } from '@/lib/utils/api-middleware';
import prisma from '@/lib/db';

// Health check functions
const healthChecks = [
   // Database connectivity check
   async (): Promise<boolean> => {
      try {
         await prisma.$queryRaw`SELECT 1`;
         return true;
      } catch (error) {
         console.error('Database health check failed:', error);
         return false;
      }
   },

   // Environment variables check
   async (): Promise<boolean> => {
      const requiredEnvVars = [
         'DATABASE_URL',
         'ORGANIZATION_ID',
         'SENDGRID_API_KEY',
         'SENDGRID_FROM_EMAIL',
         'TWILIO_ACCOUNT_SID',
         'TWILIO_AUTH_TOKEN',
         'TWILIO_PHONE_NUMBER',
      ];

      const missingVars = requiredEnvVars.filter(
         (varName) => !process.env[varName]
      );

      if (missingVars.length > 0) {
         console.error('Missing environment variables:', missingVars);
         return false;
      }

      return true;
   },

   // Stripe configuration check (from organization table)
   async (): Promise<boolean> => {
      try {
         const organizationId = process.env.ORGANIZATION_ID;
         if (!organizationId) {
            console.error('ORGANIZATION_ID not configured');
            return false;
         }

         const organization = await prisma.organization.findUnique({
            where: { id: organizationId },
            select: {
               stripe_secret_key: true,
               stripe_publishable_key: true,
               stripe_webhook_secret: true,
            },
         });

         if (!organization) {
            console.error('Organization not found:', organizationId);
            return false;
         }

         const missingKeys = [];
         if (!organization.stripe_secret_key)
            missingKeys.push('stripe_secret_key');
         if (!organization.stripe_publishable_key)
            missingKeys.push('stripe_publishable_key');
         if (!organization.stripe_webhook_secret)
            missingKeys.push('stripe_webhook_secret');

         if (missingKeys.length > 0) {
            console.error('Missing Stripe keys in organization:', missingKeys);
            return false;
         }

         return true;
      } catch (error) {
         console.error('Stripe configuration check failed:', error);
         return false;
      }
   },

   // Memory usage check
   async (): Promise<boolean> => {
      const memUsage = process.memoryUsage();
      const maxHeapSize = 1024 * 1024 * 1024; // 1GB

      if (memUsage.heapUsed > maxHeapSize) {
         console.warn('High memory usage detected:', {
            heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) + 'MB',
            heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024) + 'MB',
         });
         return false;
      }

      return true;
   },
];

export const GET = createHealthCheckHandler('Gift Card Service', healthChecks);
