/**
 * Script: Publish a gift card payload to the AWS SQS queue
 * Usage:
 *   pnpm dlx tsx scripts/send-gift-card-to-queue.ts <gift-card-id>
 */

import 'dotenv/config';
import { PrismaClient } from '../lib/generated/prisma';
import { AwsQueueService } from '../lib/services/aws-queue';

const prisma = new PrismaClient();

async function publishGiftCard(giftCardId: string) {
  const giftCard = await prisma.gift_card.findUnique({
    where: { id: giftCardId },
  });

  if (!giftCard) {
    throw new Error(`Gift card ${giftCardId} not found`);
  }

  const storeId =
    process.env.SPAXZS_STORE_ID !== undefined
      ? Number(process.env.SPAXZS_STORE_ID)
      : null;

  console.log('?? Preparing gift card payload');
  console.table({
    id: giftCard.id,
    code: giftCard.code,
    amount: Number(giftCard.amount),
    status: giftCard.status,
  });

  const result = await AwsQueueService.sendGiftCardInfo({
    id: giftCard.id,
    code: giftCard.code,
    storeId: Number.isNaN(storeId) ? null : storeId,
    amount: Number(giftCard.amount),
    recipientName: giftCard.recipientName,
    recipientEmail: giftCard.recipientEmail,
    recipientPhone: giftCard.recipientPhone,
    senderName: giftCard.senderName,
    senderEmail: giftCard.senderEmail,
    senderPhone: giftCard.senderPhone,
    personalMessage: giftCard.personalMessage,
    paymentIntentId: giftCard.paymentIntentId,
    createdAt: giftCard.createdAt,
    organizationId: giftCard.organizationId,
    giftCardUrl: giftCard.giftCardUrl,
  });

  if (result.success) {
    console.log('? Gift card payload published to SQS');
    console.log('   Message ID:', result.messageId ?? '(not provided)');
  } else {
    console.error('? Failed to publish gift card payload');
    console.error('   Reason:', result.error ?? 'Unknown error');
  }
}

async function main() {
  const [, , giftCardId] = process.argv;

  if (!giftCardId) {
    console.error('Usage: tsx scripts/send-gift-card-to-queue.ts <gift-card-id>');
    process.exit(1);
  }

  try {
    console.log(`?? Publishing gift card ${giftCardId} to AWS SQS...`);
    await publishGiftCard(giftCardId);
  } catch (error) {
    console.error('? Error publishing gift card to queue');
    console.error(error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

main();
