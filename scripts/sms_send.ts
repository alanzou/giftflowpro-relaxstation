import 'dotenv/config';
import { PrismaClient } from '../lib/generated/prisma';
import { SMSService, GiftCardSMSData } from '../lib/services/sms';

const prisma = new PrismaClient();

async function sendSMSByGiftCardId(giftCardId: string, overridePhone?: string) {
  const giftCard = await prisma.gift_card.findUnique({
    where: { id: giftCardId },
    include: {
      Organization: {
        select: {
          id: true,
          name: true,
          sms_phone: true,
        },
      },
      deliveryLogs: {
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
    },
  });

  if (!giftCard) {
    throw new Error(`Gift card ${giftCardId} not found`);
  }

  const targetPhone = overridePhone || giftCard.recipientPhone;
  if (!targetPhone) {
    throw new Error(`Gift card ${giftCardId} has no recipient phone`);
  }

  const smsData: GiftCardSMSData = {
    id: giftCard.id,
    code: giftCard.code,
    amount: Number(giftCard.amount),
    recipientName: giftCard.recipientName,
    recipientPhone: targetPhone,
    senderName: giftCard.senderName,
    organizationSmsPhone: giftCard.Organization?.sms_phone || undefined,
  };

  const result = await SMSService.sendSMSNotification(smsData);
  return { result, giftCard, targetPhone };
}

async function main() {
  const [, , giftCardId, targetPhone] = process.argv;

  if (!giftCardId) {
    console.error('Usage: tsx scripts/sms_send.ts <gift-card-id> [recipient-phone]');
    process.exit(1);
  }

  try {
    console.log(`Sending SMS for gift card: ${giftCardId}`);
    if (targetPhone) {
      console.log(`Using override recipient phone: ${targetPhone}`);
    }
    const { result, giftCard, targetPhone: phoneUsed } = await sendSMSByGiftCardId(giftCardId, targetPhone);

    console.table({
      id: giftCard.id,
      code: giftCard.code,
      amount: `$${Number(giftCard.amount)}`,
      recipientPhone: phoneUsed,
      senderName: giftCard.senderName,
      organization: giftCard.Organization?.name || 'N/A',
    });

    if (result.success) {
      console.log('SMS Delivery: ✅');
      if (result.messageId) {
        console.log(`SMS Message ID: ${result.messageId}`);
      }
    } else {
      console.log('SMS Delivery: ❌');
      if (result.error) {
        console.log(`SMS Error: ${result.error}`);
      }
    }
  } catch (error) {
    console.error('Error:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

main();
