import 'dotenv/config';
import { PrismaClient } from '../lib/generated/prisma';
import { EmailService, GiftCardEmailData } from '../lib/services/email';

const prisma = new PrismaClient();

async function updateAndSend(giftCardId: string, targetEmail: string) {
  try {
    console.log(`🔄 Updating gift card ${giftCardId} recipient to ${targetEmail}...`);
    const updatedCard = await prisma.gift_card.update({
      where: { id: giftCardId },
      data: { recipientEmail: targetEmail }
    });

    const emailData: GiftCardEmailData = {
      id: updatedCard.id,
      code: updatedCard.code,
      amount: Number(updatedCard.amount),
      recipientName: updatedCard.recipientName,
      recipientEmail: targetEmail,
      senderName: updatedCard.senderName,
      personalMessage: updatedCard.personalMessage || undefined,
    };

    console.log(`📧 Sending notification...`);
    const result = await EmailService.sendEmailNotification(emailData);

    if (result.success) {
      console.log(`✅ Success! Message ID: ${result.messageId}`);
    } else {
      console.error(`❌ Failed: ${result.error}`);
    }
  } catch (error) {
    console.error('💥 Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateAndSend('cmoex5kg60001jp04u235u3th', 'alan.zou@gmail.com');
