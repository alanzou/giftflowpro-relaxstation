import prisma from '@/lib/db';

/**
 * Stripe configuration and validation
 */

export const stripeConfig = {
   apiVersion: '2025-08-27.basil' as const,
};

export interface StripeKeys {
   secretKey: string;
   publishableKey: string;
   webhookSecret: string;
}

/**
 * Fetches Stripe keys from the organization table
 */
export async function getStripeKeys(
   organizationId?: string
): Promise<StripeKeys> {
   const orgId = organizationId || process.env.ORGANIZATION_ID;

   if (!orgId) {
      throw new Error('Organization ID not configured');
   }

   const organization = await prisma.organization.findUnique({
      where: { id: orgId },
      select: {
         stripe_secret_key: true,
         stripe_publishable_key: true,
         stripe_webhook_secret: true,
      },
   });

   if (!organization) {
      throw new Error(`Organization not found: ${orgId}`);
   }

   const missing = [];

   if (!organization.stripe_secret_key) {
      missing.push('stripe_secret_key');
   }

   if (!organization.stripe_publishable_key) {
      missing.push('stripe_publishable_key');
   }

   if (!organization.stripe_webhook_secret) {
      missing.push('stripe_webhook_secret');
   }

   if (missing.length > 0) {
      throw new Error(
         `Missing required Stripe keys in organization table: ${missing.join(
            ', '
         )}`
      );
   }

   return {
      secretKey: organization.stripe_secret_key!,
      publishableKey: organization.stripe_publishable_key!,
      webhookSecret: organization.stripe_webhook_secret!,
   };
}

/**
 * Legacy function for backward compatibility
 * @deprecated Use getStripeKeys() instead
 */
export function validateStripeConfig() {
   // This is now a no-op since validation happens in getStripeKeys
   console.warn(
      'validateStripeConfig is deprecated. Use getStripeKeys() instead.'
   );
}
