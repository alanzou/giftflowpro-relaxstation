import 'dotenv/config';
import { PrismaClient } from '../lib/generated/prisma';

const prisma = new PrismaClient();

async function updateAndVerify(giftCardId: string, targetEmail: string) {
  try {
    console.log(`🔄 Updating gift card ${giftCardId} recipient to ${targetEmail}...`);
    const updatedCard = await prisma.gift_card.update({
      where: { id: giftCardId },
      data: { recipientEmail: targetEmail }
    });
    console.log(`✅ Updated in DB: ${updatedCard.recipientEmail}`);

    const verifiedCard = await prisma.gift_card.findUnique({
      where: { id: giftCardId },
    });
    console.log(`🔍 Verified from DB: ${verifiedCard?.recipientEmail}`);
  } catch (error) {
    console.error('💥 Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateAndVerify('cmoex5kg60001jp04u235u3th', 'alan.zou@gmail.com');
