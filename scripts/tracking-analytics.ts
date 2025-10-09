/**
 * Analytics script for email and SMS tracking
 * Usage: npx tsx scripts/tracking-analytics.ts
 */

import prisma from '../lib/db';

async function getOverallStats() {
  console.log('📊 Overall Tracking Statistics\n');
  console.log('='.repeat(70));

  const totalCards = await prisma.gift_card.count();
  const emailOpenedCount = await prisma.gift_card.count({
    where: { emailOpenedAt: { not: null } },
  });
  const smsClickedCount = await prisma.gift_card.count({
    where: { smsClickedAt: { not: null } },
  });

  const emailOpenRate = totalCards > 0 ? (emailOpenedCount / totalCards) * 100 : 0;
  const smsClickRate = totalCards > 0 ? (smsClickedCount / totalCards) * 100 : 0;

  console.log(`Total Gift Cards: ${totalCards}`);
  console.log();
  console.log('📧 Email Stats:');
  console.log(`  - Emails Opened: ${emailOpenedCount} / ${totalCards} (${emailOpenRate.toFixed(2)}%)`);
  console.log(`  - Emails Not Opened: ${totalCards - emailOpenedCount}`);
  console.log();
  console.log('📱 SMS Stats:');
  console.log(`  - Links Clicked: ${smsClickedCount} / ${totalCards} (${smsClickRate.toFixed(2)}%)`);
  console.log(`  - Links Not Clicked: ${totalCards - smsClickedCount}`);
  console.log('='.repeat(70));
  console.log();
}

async function getRecentActivity(days: number = 7) {
  console.log(`🕐 Activity in Last ${days} Days\n`);
  console.log('='.repeat(70));

  const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const recentCards = await prisma.gift_card.findMany({
    where: {
      createdAt: { gte: cutoffDate },
    },
    select: {
      code: true,
      recipientName: true,
      recipientEmail: true,
      recipientPhone: true,
      createdAt: true,
      emailOpenedAt: true,
      emailOpenCount: true,
      smsClickedAt: true,
      smsClickCount: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  if (recentCards.length === 0) {
    console.log(`No gift cards created in the last ${days} days.`);
  } else {
    console.log(`Total cards sent: ${recentCards.length}\n`);
    
    recentCards.forEach((card, index) => {
      console.log(`${index + 1}. ${card.code} - ${card.recipientName}`);
      console.log(`   Created: ${card.createdAt.toISOString()}`);
      console.log(`   Email: ${card.recipientEmail}`);
      console.log(`   📧 Email: ${card.emailOpenedAt ? `✅ Opened ${card.emailOpenCount}x on ${card.emailOpenedAt.toISOString()}` : '❌ Not opened'}`);
      if (card.recipientPhone) {
        console.log(`   📱 SMS: ${card.smsClickedAt ? `✅ Clicked ${card.smsClickCount}x on ${card.smsClickedAt.toISOString()}` : '❌ Not clicked'}`);
      }
      console.log();
    });
  }
  
  console.log('='.repeat(70));
  console.log();
}

async function getTopEngaged(limit: number = 10) {
  console.log(`🏆 Top ${limit} Most Engaged Recipients\n`);
  console.log('='.repeat(70));

  const engaged = await prisma.gift_card.findMany({
    where: {
      OR: [
        { emailOpenCount: { gt: 0 } },
        { smsClickCount: { gt: 0 } },
      ],
    },
    select: {
      code: true,
      recipientName: true,
      recipientEmail: true,
      emailOpenCount: true,
      smsClickCount: true,
      emailOpenedAt: true,
      smsClickedAt: true,
    },
    orderBy: [
      { emailOpenCount: 'desc' },
      { smsClickCount: 'desc' },
    ],
    take: limit,
  });

  if (engaged.length === 0) {
    console.log('No engagement data available yet.');
  } else {
    engaged.forEach((card, index) => {
      const totalEngagement = card.emailOpenCount + card.smsClickCount;
      console.log(`${index + 1}. ${card.recipientName} (${card.code})`);
      console.log(`   Email: ${card.recipientEmail}`);
      console.log(`   📧 Email Opens: ${card.emailOpenCount}`);
      console.log(`   📱 SMS Clicks: ${card.smsClickCount}`);
      console.log(`   🎯 Total Engagement: ${totalEngagement}`);
      console.log();
    });
  }
  
  console.log('='.repeat(70));
  console.log();
}

async function getUnengaged() {
  console.log('😴 Unengaged Recipients (Never opened email or clicked SMS)\n');
  console.log('='.repeat(70));

  const unengaged = await prisma.gift_card.findMany({
    where: {
      AND: [
        { emailOpenedAt: null },
        { smsClickedAt: null },
      ],
    },
    select: {
      code: true,
      recipientName: true,
      recipientEmail: true,
      recipientPhone: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  if (unengaged.length === 0) {
    console.log('Great! All recipients have engaged with their gift cards. 🎉');
  } else {
    console.log(`Total unengaged: ${unengaged.length}\n`);
    
    unengaged.forEach((card, index) => {
      const daysSince = Math.floor((Date.now() - card.createdAt.getTime()) / (1000 * 60 * 60 * 24));
      console.log(`${index + 1}. ${card.recipientName} (${card.code})`);
      console.log(`   Email: ${card.recipientEmail}`);
      if (card.recipientPhone) {
        console.log(`   Phone: ${card.recipientPhone}`);
      }
      console.log(`   Sent: ${daysSince} day(s) ago (${card.createdAt.toLocaleDateString()})`);
      console.log();
    });
  }
  
  console.log('='.repeat(70));
  console.log();
}

async function getEngagementTimeline() {
  console.log('⏱️  Average Engagement Timeline\n');
  console.log('='.repeat(70));

  const openedCards = await prisma.gift_card.findMany({
    where: {
      emailOpenedAt: { not: null },
    },
    select: {
      createdAt: true,
      emailOpenedAt: true,
    },
  });

  const clickedCards = await prisma.gift_card.findMany({
    where: {
      smsClickedAt: { not: null },
    },
    select: {
      createdAt: true,
      smsClickedAt: true,
    },
  });

  if (openedCards.length > 0) {
    const avgEmailTime = openedCards.reduce((sum, card) => {
      const diff = card.emailOpenedAt!.getTime() - card.createdAt.getTime();
      return sum + diff;
    }, 0) / openedCards.length;

    const hours = Math.floor(avgEmailTime / (1000 * 60 * 60));
    const minutes = Math.floor((avgEmailTime % (1000 * 60 * 60)) / (1000 * 60));

    console.log(`📧 Average time to first email open: ${hours}h ${minutes}m`);
  } else {
    console.log('📧 No email opens recorded yet');
  }

  if (clickedCards.length > 0) {
    const avgSmsTime = clickedCards.reduce((sum, card) => {
      const diff = card.smsClickedAt!.getTime() - card.createdAt.getTime();
      return sum + diff;
    }, 0) / clickedCards.length;

    const hours = Math.floor(avgSmsTime / (1000 * 60 * 60));
    const minutes = Math.floor((avgSmsTime % (1000 * 60 * 60)) / (1000 * 60));

    console.log(`📱 Average time to first SMS click: ${hours}h ${minutes}m`);
  } else {
    console.log('📱 No SMS clicks recorded yet');
  }

  console.log('='.repeat(70));
  console.log();
}

async function main() {
  try {
    console.log('\n🎯 Gift Card Tracking Analytics\n');
    console.log('Generated at:', new Date().toLocaleString());
    console.log('\n');

    await getOverallStats();
    await getRecentActivity(7);
    await getEngagementTimeline();
    await getTopEngaged(5);
    await getUnengaged();

    console.log('✅ Analytics complete!\n');
  } catch (error) {
    console.error('❌ Error generating analytics:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(async (error) => {
  console.error('Unhandled error:', error);
  await prisma.$disconnect();
  process.exit(1);
});
