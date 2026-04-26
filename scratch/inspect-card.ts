import 'dotenv/config';
import { PrismaClient } from '../lib/generated/prisma';

const prisma = new PrismaClient();

async function inspect(giftCardId: string) {
  try {
    const giftCard = await prisma.gift_card.findUnique({
      where: { id: giftCardId },
    });
    console.log(JSON.stringify(giftCard, null, 2));
  } catch (error) {
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

inspect('cmoex5kg60001jp04u235u3th');
