import Stripe from 'stripe';
import { config } from 'dotenv';

config();

// Initialize Stripe with your secret key
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
   apiVersion: '2025-08-27.basil',
});

async function createWebhook() {
   try {
      // Get the webhook URL from command line args or use default
      const webhookUrl =
         process.argv[2] ||
         process.env.NEXT_PUBLIC_BASE_URL + '/api/webhooks/stripe';

      console.log(`Creating webhook endpoint for: ${webhookUrl}`);

      // Define the events you want to listen to
      const enabledEvents: Stripe.WebhookEndpointCreateParams.EnabledEvent[] = [
         'checkout.session.completed',
         'payment_intent.succeeded',
         'payment_intent.payment_failed',
         'charge.succeeded',
         'charge.failed',
         'customer.created',
         'customer.updated',
         'invoice.paid',
         'invoice.payment_failed',
      ];

      // Create the webhook endpoint
      const webhookEndpoint = await stripe.webhookEndpoints.create({
         url: webhookUrl,
         enabled_events: enabledEvents,
         description: 'Gift Flow Pro webhook endpoint',
      });

      console.log('\n✅ Webhook created successfully!');
      console.log('\nWebhook Details:');
      console.log('─────────────────────────────────────────');
      console.log(`ID: ${webhookEndpoint.id}`);
      console.log(`URL: ${webhookEndpoint.url}`);
      console.log(`Status: ${webhookEndpoint.status}`);
      console.log(`Secret: ${webhookEndpoint.secret}`);
      console.log('\nEnabled Events:');
      webhookEndpoint.enabled_events.forEach((event) => {
         console.log(`  - ${event}`);
      });
      console.log('\n⚠️  Important: Add this to your .env file:');
      console.log(`STRIPE_WEBHOOK_SECRET=${webhookEndpoint.secret}`);
   } catch (error) {
      if (error instanceof Stripe.errors.StripeError) {
         console.error('❌ Stripe Error:', error.message);
      } else {
         console.error('❌ Error creating webhook:', error);
      }
      process.exit(1);
   }
}

// Run the script
createWebhook();
