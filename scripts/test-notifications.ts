/**
 * Script to test gift card notifications for existing paid gift cards
 * Usage: npx tsx scripts/test-notifications.ts
 */

import { PrismaClient } from '../lib/generated/prisma';
import { NotificationService } from '../lib/services/notification';

const prisma = new PrismaClient();

async function testNotifications() {
  try {
    console.log('🧪 Testing gift card notifications...\n');

    // Get the most recent paid gift card
    const paidGiftCard = await prisma.gift_card.findFirst({
      where: { status: 'paid' },
      orderBy: { createdAt: 'desc' },
      include: {
        deliveryLogs: true
      }
    });

    if (!paidGiftCard) {
      console.log('❌ No paid gift cards found to test');
      return;
    }

    console.log(`🎁 Testing notifications for gift card: ${paidGiftCard.code}`);
    console.log(`   ID: ${paidGiftCard.id}`);
    console.log(`   Recipient: ${paidGiftCard.recipientEmail}`);
    console.log(`   Status: ${paidGiftCard.status}`);
    console.log(`   Existing delivery logs: ${paidGiftCard.deliveryLogs.length}\n`);

    // Test sending notifications
    console.log('📧 Sending test notifications...');
    const result = await NotificationService.sendGiftCardNotifications(paidGiftCard.id);

    console.log('\n📊 Notification Results:');
    console.log(`   Overall Success: ${result.success}`);
    console.log(`   Email Success: ${result.emailResult?.success}`);
    console.log(`   SMS Success: ${result.smsResult?.success}`);
    console.log(`   Errors: ${result.errors.length}`);

    if (result.errors.length > 0) {
      console.log('\n❌ Errors:');
      result.errors.forEach((error, index) => {
        console.log(`   ${index + 1}. ${error}`);
      });
    }

    // Check delivery logs after sending
    const updatedGiftCard = await prisma.gift_card.findUnique({
      where: { id: paidGiftCard.id },
      include: {
        deliveryLogs: {
          orderBy: { lastAttemptAt: 'desc' }
        }
      }
    });

    console.log(`\n📋 Updated delivery logs: ${updatedGiftCard?.deliveryLogs.length || 0}`);
    updatedGiftCard?.deliveryLogs.forEach((log, index) => {
      console.log(`   ${index + 1}. ${log.deliveryType}: ${log.status} (attempt ${log.attemptCount})`);
    });

    console.log('\n✅ Test completed!');

  } catch (error) {
    console.error('💥 Test failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testNotifications();