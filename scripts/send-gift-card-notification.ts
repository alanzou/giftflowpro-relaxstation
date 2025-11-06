/**
 * Script: Send gift card notifications (email and SMS) by gift card ID
 * Usage:
 *   npx tsx scripts/send-gift-card-notification.ts <gift-card-id>
 *   pnpm dlx tsx scripts/send-gift-card-notification.ts <gift-card-id>
 */

import 'dotenv/config';
import { PrismaClient } from '../lib/generated/prisma';
import { NotificationService } from '../lib/services/notification';

const prisma = new PrismaClient();

async function sendGiftCardNotification(giftCardId: string) {
  try {
    // First, verify the gift card exists and get its details
    const giftCard = await prisma.gift_card.findUnique({
      where: { id: giftCardId },
      include: {
        Organization: {
          select: {
            id: true,
            name: true,
            sms_phone: true,
          }
        },
        deliveryLogs: {
          orderBy: { createdAt: 'desc' },
          take: 5
        }
      }
    });

    if (!giftCard) {
      throw new Error(`Gift card ${giftCardId} not found`);
    }

    console.log('🎁 Gift Card Details:');
    console.table({
      id: giftCard.id,
      code: giftCard.code,
      amount: `$${Number(giftCard.amount)}`,
      status: giftCard.status,
      recipientEmail: giftCard.recipientEmail,
      recipientPhone: giftCard.recipientPhone || 'N/A',
      senderName: giftCard.senderName,
      organization: giftCard.Organization?.name || 'N/A'
    });

    // Show existing delivery logs if any
    if (giftCard.deliveryLogs.length > 0) {
      console.log('\n📋 Recent Delivery Logs:');
      giftCard.deliveryLogs.forEach((log, index) => {
        console.log(`   ${index + 1}. ${log.deliveryType.toUpperCase()} - ${log.status} (${log.createdAt.toISOString()})`);
        if (log.errorMessage) {
          console.log(`      Error: ${log.errorMessage}`);
        }
      });
      console.log('');
    }

    // Send notifications
    console.log('📧 Sending gift card notifications...');
    const result = await NotificationService.sendGiftCardNotifications(giftCardId);

    // Display results
    console.log('\n📊 Notification Results:');
    console.log(`   Overall Success: ${result.success ? '✅' : '❌'}`);
    
    if (result.emailResult) {
      console.log(`   Email Delivery: ${result.emailResult.success ? '✅' : '❌'}`);
      if (result.emailResult.messageId) {
        console.log(`   Email Message ID: ${result.emailResult.messageId}`);
      }
      if (!result.emailResult.success && result.emailResult.error) {
        console.log(`   Email Error: ${result.emailResult.error}`);
      }
    }

    if (result.smsResult) {
      console.log(`   SMS Delivery: ${result.smsResult.success ? '✅' : '❌'}`);
      if (result.smsResult.messageId) {
        console.log(`   SMS Message ID: ${result.smsResult.messageId}`);
      }
      if (!result.smsResult.success && result.smsResult.error) {
        console.log(`   SMS Error: ${result.smsResult.error}`);
      }
    } else if (giftCard.recipientPhone) {
      console.log('   SMS Delivery: ⚠️  Not attempted (check SMS service configuration)');
    } else {
      console.log('   SMS Delivery: ⏭️  Skipped (no phone number provided)');
    }

    // Display any errors
    if (result.errors.length > 0) {
      console.log('\n❌ Errors Encountered:');
      result.errors.forEach((error, index) => {
        console.log(`   ${index + 1}. ${error}`);
      });
    }

    // Success summary
    if (result.success) {
      console.log('\n✅ Gift card notifications sent successfully!');
    } else {
      console.log('\n⚠️  Some notifications failed. Check the errors above.');
      process.exitCode = 1;
    }

  } catch (error) {
    console.error('❌ Error sending gift card notification:');
    console.error(error);
    process.exitCode = 1;
  }
}

async function main() {
  const [, , giftCardId] = process.argv;

  if (!giftCardId) {
    console.error('❌ Usage: tsx scripts/send-gift-card-notification.ts <gift-card-id>');
    console.error('');
    console.error('Example:');
    console.error('  npx tsx scripts/send-gift-card-notification.ts cmgjtjcas0000i604m28ozdao');
    process.exit(1);
  }

  try {
    console.log(`🚀 Sending notifications for gift card: ${giftCardId}\n`);
    await sendGiftCardNotification(giftCardId);
  } catch (error) {
    console.error('💥 Fatal error occurred:');
    console.error(error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

main();