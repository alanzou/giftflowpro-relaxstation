import Stripe from 'stripe';
import { config } from 'dotenv';

config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
   apiVersion: '2025-08-27.basil',
});

async function deleteWebhook() {
   try {
      const webhookId = process.argv[2];

      if (!webhookId) {
         console.error('❌ Please provide a webhook ID');
         console.log(
            'Usage: pnpm tsx scripts/delete-stripe-webhook.ts <webhook_id>'
         );
         process.exit(1);
      }

      console.log(`Deleting webhook: ${webhookId}...`);

      await stripe.webhookEndpoints.del(webhookId);

      console.log('✅ Webhook deleted successfully!');
   } catch (error) {
      if (error instanceof Stripe.errors.StripeError) {
         console.error('❌ Stripe Error:', error.message);
      } else {
         console.error('❌ Error deleting webhook:', error);
      }
      process.exit(1);
   }
}

deleteWebhook();
