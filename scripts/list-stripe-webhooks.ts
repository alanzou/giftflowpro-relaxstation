import Stripe from 'stripe';
import { config } from 'dotenv';

config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
   apiVersion: '2025-08-27.basil',
});

async function listWebhooks() {
   try {
      console.log('Fetching webhook endpoints...\n');

      const webhooks = await stripe.webhookEndpoints.list({ limit: 100 });

      if (webhooks.data.length === 0) {
         console.log('No webhook endpoints found.');
         return;
      }

      console.log(`Found ${webhooks.data.length} webhook endpoint(s):\n`);

      webhooks.data.forEach((webhook, index) => {
         console.log(`${index + 1}. Webhook Endpoint`);
         console.log('─────────────────────────────────────────');
         console.log(`   ID: ${webhook.id}`);
         console.log(`   URL: ${webhook.url}`);
         console.log(`   Status: ${webhook.status}`);
         console.log(
            `   Created: ${new Date(webhook.created * 1000).toLocaleString()}`
         );
         console.log(`   Events: ${webhook.enabled_events.join(', ')}`);
         console.log('');
      });
   } catch (error) {
      if (error instanceof Stripe.errors.StripeError) {
         console.error('❌ Stripe Error:', error.message);
      } else {
         console.error('❌ Error listing webhooks:', error);
      }
      process.exit(1);
   }
}

listWebhooks();
