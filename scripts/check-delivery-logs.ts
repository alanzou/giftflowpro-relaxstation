/**
 * Script to check delivery logs and verify single email delivery
 * Usage: npx tsx scripts/check-delivery-logs.ts
 */

import { PrismaClient } from '../lib/generated/prisma';

const prisma = new PrismaClient();

async function checkDeliveryLogs() {
  try {
    console.log('🔍 Checking recent delivery logs...\n');

    // Get recent gift cards with their delivery logs
    const recentGiftCards = await prisma.gift_card.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        deliveryLogs: {
          orderBy: { lastAttemptAt: 'desc' }
        }
      }
    });

    console.log(`Found ${recentGiftCards.length} recent gift cards:\n`);

    for (const giftCard of recentGiftCards) {
      console.log(`🎁 Gift Card: ${giftCard.code} (${giftCard.id})`);
      console.log(`   Status: ${giftCard.status}`);
      console.log(`   Created: ${giftCard.createdAt.toISOString()}`);
      console.log(`   Recipient: ${giftCard.recipientEmail}`);
      
      const emailLogs = giftCard.deliveryLogs.filter(log => log.deliveryType === 'email');
      const smsLogs = giftCard.deliveryLogs.filter(log => log.deliveryType === 'sms');
      
      console.log(`   📧 Email Delivery Logs: ${emailLogs.length}`);
      emailLogs.forEach((log, index) => {
        console.log(`      ${index + 1}. Status: ${log.status}, Attempt: ${log.attemptCount}, Time: ${log.lastAttemptAt.toISOString()}`);
      });
      
      console.log(`   📱 SMS Delivery Logs: ${smsLogs.length}`);
      smsLogs.forEach((log, index) => {
        console.log(`      ${index + 1}. Status: ${log.status}, Attempt: ${log.attemptCount}, Time: ${log.lastAttemptAt.toISOString()}`);
      });
      
      // Check for duplicates
      if (emailLogs.length > 1) {
        console.log(`   ⚠️  WARNING: Multiple email delivery attempts detected!`);
      } else if (emailLogs.length === 1) {
        console.log(`   ✅ Single email delivery as expected`);
      } else {
        console.log(`   ❓ No email delivery logs found`);
      }
      
      console.log('');
    }

    // Summary statistics
    const totalEmailLogs = await prisma.deliveryLog.count({
      where: { deliveryType: 'email' }
    });
    
    const totalGiftCards = await prisma.gift_card.count();
    
    console.log('📊 Summary Statistics:');
    console.log(`   Total Gift Cards: ${totalGiftCards}`);
    console.log(`   Total Email Delivery Logs: ${totalEmailLogs}`);
    console.log(`   Average Email Logs per Gift Card: ${(totalEmailLogs / totalGiftCards).toFixed(2)}`);
    
    if (totalEmailLogs / totalGiftCards > 1.1) {
      console.log('   ⚠️  WARNING: Average suggests duplicate emails may be occurring');
    } else {
      console.log('   ✅ Email delivery ratio looks healthy');
    }

  } catch (error) {
    console.error('❌ Error checking delivery logs:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the check
checkDeliveryLogs().catch((error) => {
  console.error('Unhandled error:', error);
  process.exit(1);
});