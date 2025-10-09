import { PrismaClient } from '../lib/generated/prisma';

const prisma = new PrismaClient();

async function checkGiftCardImage() {
  try {
    const giftCardId = 'cmg8m0ada00004wu807p98jch';
    
    console.log('🔍 Checking gift card data for ID:', giftCardId);
    
    const giftCard = await prisma.gift_card.findUnique({
      where: { id: giftCardId },
      select: {
        id: true,
        code: true,
        amount: true,
        status: true,
        expiresAt: true,
        senderName: true,
        recipientName: true,
        inventory_id: true,
        inventory: {
          select: {
            id: true,
            name: true,
            image_url: true,
            theme: true,
            category_id: true,
            category: {
              select: {
                id: true,
                name: true,
                category_image: true
              }
            }
          }
        }
      }
    });

    if (!giftCard) {
      console.log('❌ Gift card not found');
      return;
    }

    console.log('✅ Gift card found:');
    console.log('📋 Basic Info:', {
      id: giftCard.id,
      code: giftCard.code,
      amount: giftCard.amount.toString(),
      status: giftCard.status,
      expiresAt: giftCard.expiresAt,
      senderName: giftCard.senderName,
      recipientName: giftCard.recipientName,
      inventory_id: giftCard.inventory_id
    });

    if (giftCard.inventory) {
      console.log('🎨 Inventory Info:', {
        id: giftCard.inventory.id,
        name: giftCard.inventory.name,
        image_url: giftCard.inventory.image_url,
        theme: giftCard.inventory.theme,
        category_id: giftCard.inventory.category_id
      });

      if (giftCard.inventory.category) {
        console.log('📂 Category Info:', {
          id: giftCard.inventory.category.id,
          name: giftCard.inventory.category.name,
          category_image: giftCard.inventory.category.category_image
        });
      }

      console.log('\n🖼️ Background Image Analysis:');
      console.log('- Inventory image_url:', giftCard.inventory.image_url || 'NULL');
      console.log('- Theme:', giftCard.inventory.theme || 'NULL');
      console.log('- Category image:', giftCard.inventory.category?.category_image || 'NULL');
      
      if (giftCard.inventory.image_url) {
        console.log('✅ Background image available from inventory.image_url');
      } else if (giftCard.inventory.category?.category_image) {
        console.log('⚠️ No inventory image, but category image available');
      } else {
        console.log('❌ No background images available');
      }
    } else {
      console.log('❌ No inventory data found');
    }

    // Test the API endpoint
    console.log('\n🌐 Testing API endpoint...');
    const apiUrl = `http://localhost:3000/api/gift-card-image?giftCardId=${giftCardId}`;
    console.log('URL:', apiUrl);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkGiftCardImage();