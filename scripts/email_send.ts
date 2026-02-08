import 'dotenv/config';
import { PrismaClient } from '../lib/generated/prisma';
import { EmailService, GiftCardEmailData } from '../lib/services/email';

const prisma = new PrismaClient();

async function sendEmailByGiftCardId(giftCardId: string, overrideEmail: string) {
  const giftCard = await prisma.gift_card.findUnique({
    where: { id: giftCardId },
  });

  if (!giftCard) {
    throw new Error(`Gift card ${giftCardId} not found`);
  }

  const emailData: GiftCardEmailData = {
    id: giftCard.id,
    code: giftCard.code,
    amount: Number(giftCard.amount),
    recipientName: giftCard.recipientName,
    recipientEmail: overrideEmail,
    senderName: giftCard.senderName,
    personalMessage: giftCard.personalMessage || undefined,
  };

  const result = await EmailService.sendEmailNotification(emailData);
  return { result, giftCard };
}

async function main() {
  const [, , giftCardId, targetEmail] = process.argv;

  if (!giftCardId || !targetEmail) {
    console.error('Usage: tsx scripts/email_send.ts <gift-card-id> <recipient-email>');
    process.exit(1);
  }

  try {
    console.log(`Sending email for gift card: ${giftCardId}`);
    console.log(`Using override recipient email: ${targetEmail}`);
    const { result, giftCard } = await sendEmailByGiftCardId(giftCardId, targetEmail);

    console.table({
      id: giftCard.id,
      code: giftCard.code,
      amount: `$${Number(giftCard.amount)}`,
      recipientEmail: targetEmail,
      senderName: giftCard.senderName,
    });

    if (result.success) {
      console.log('Email Delivery: ✅');
      if (result.messageId) {
        console.log(`Email Message ID: ${result.messageId}`);
      }
    } else {
      console.log('Email Delivery: ❌');
      if (result.error) {
        console.log(`Email Error: ${result.error}`);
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
