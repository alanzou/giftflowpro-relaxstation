import { NotificationService } from '../lib/services/notification';
import prisma from '../lib/db';

async function sendGiftCardSMS(giftCardId: string, phoneNumber: string) {
   try {
      console.log(`\n🔍 Looking up gift card: ${giftCardId}`);
      
      // Fetch the gift card
      const giftCard = await prisma.gift_card.findUnique({
         where: { id: giftCardId },
         include: {
            Organization: {
               select: {
                  id: true,
                  name: true,
                  sms_phone: true,
               }
            }
         }
      });

      if (!giftCard) {
         console.error(`❌ Gift card not found: ${giftCardId}`);
         process.exit(1);
      }

      console.log(`\n✅ Gift card found:`);
      console.log(`   Code: ${giftCard.code}`);
      console.log(`   Amount: $${giftCard.amount}`);
      console.log(`   Recipient: ${giftCard.recipientName}`);
      console.log(`   Stored Phone: ${giftCard.recipientPhone || 'None'}`);
      console.log(`   Sending to: ${phoneNumber}`);

      // Send SMS notification directly without updating the database
      console.log(`\n� Sending SMS to ${phoneNumber}...`);
      
      // Import SMSService to send directly
      const { SMSService } = await import('../lib/services/sms');
      
      const smsData = {
         id: giftCard.id,
         code: giftCard.code,
         amount: Number(giftCard.amount),
         recipientName: giftCard.recipientName,
         recipientPhone: phoneNumber, // Use the provided phone number
         senderName: giftCard.senderName,
         organizationSmsPhone: giftCard.Organization?.sms_phone || undefined,
      };
      
      const result = await SMSService.sendSMSNotification(smsData);

      if (result.success) {
         console.log(`\n✅ SMS sent successfully!`);
         console.log(`   Message ID: ${result.messageId}`);
      } else {
         console.error(`\n❌ SMS failed to send`);
         console.error(`   Error: ${result.error || 'Unknown error'}`);
         process.exit(1);
      }

   } catch (error) {
      console.error(`\n❌ Error:`, error);
      process.exit(1);
   } finally {
      await prisma.$disconnect();
   }
}

// Get command line arguments
const giftCardId = process.argv[2];
const phoneNumber = process.argv[3];

if (!giftCardId || !phoneNumber) {
   console.error('Usage: npx tsx scripts/send-gift-card-sms.ts <giftCardId> <phoneNumber>');
   console.error('Example: npx tsx scripts/send-gift-card-sms.ts cmlb5dli00000l204uh419a0n +12027686948');
   process.exit(1);
}

sendGiftCardSMS(giftCardId, phoneNumber);
