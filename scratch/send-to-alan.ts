import 'dotenv/config';
import { PrismaClient } from '../lib/generated/prisma';
import { EmailService, GiftCardEmailData } from '../lib/services/email';

const prisma = new PrismaClient();

async function sendSpecificGiftCard(giftCardId: string, targetEmail: string) {
  try {
    const giftCard = await prisma.gift_card.findUnique({
      where: { id: giftCardId },
    });

    if (!giftCard) {
      console.error(`❌ Gift card ${giftCardId} not found`);
      return;
    }

    const emailData: GiftCardEmailData = {
      id: giftCard.id,
      code: giftCard.code,
      amount: Number(giftCard.amount),
      recipientName: giftCard.recipientName,
      recipientEmail: targetEmail,
      senderName: giftCard.senderName,
      personalMessage: giftCard.personalMessage || undefined,
    };

    console.log(`📧 Sending gift card ${giftCardId} to ${targetEmail}...`);
    const result = await EmailService.sendEmailNotification(emailData);

    if (result.success) {
      console.log(`✅ Email sent successfully! Message ID: ${result.messageId}`);
    } else {
      console.error(`❌ Failed to send email: ${result.error}`);
    }
  } catch (error) {
    console.error('💥 Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

const giftCardId = 'cmoex5kg60001jp04u235u3th';
const targetEmail = 'alan.zou@gmail.com';

sendSpecificGiftCard(giftCardId, targetEmail);
