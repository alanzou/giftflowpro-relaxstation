import { PrismaClient } from '../lib/generated/prisma';

const prisma = new PrismaClient();

async function testBackgroundFallbacks() {
  console.log('🧪 Testing Background Image Fallback Logic...\n');

  try {
    // Test 1: Valid gift card with inventory image (should use inventory image)
    console.log('Test 1: Gift card with valid inventory image');
    const testUrl1 = 'http://localhost:3000/api/gift-card-image?giftCardId=cmg8m0ada00004wu807p98jch';
    await testAPI(testUrl1, 'Should use inventory background image');

    // Test 2: Create a test gift card with invalid inventory URL but valid category image
    console.log('\nTest 2: Creating test gift card with invalid inventory URL...');
    
    // First, find any category (all have category_image as it's required)
    const categoryWithImage = await prisma.gift_card_category.findFirst();

    if (categoryWithImage) {
      // Create inventory with invalid image URL
      const testInventory = await prisma.gift_card_inventory.create({
        data: {
          category_id: categoryWithImage.id,
          name: 'Test Invalid URL',
          image_url: 'invalid-url-format',
          theme: 'test_theme'
        }
      });

      // Create test gift card
      const testGiftCard = await prisma.gift_card.create({
        data: {
          code: 'TESTFB001',
          amount: 50.00,
          balance: 50.00,
          recipientName: 'Test User',
          recipientEmail: 'test@example.com',
          senderName: 'Test Sender',
          senderEmail: 'sender@example.com',
          paymentIntentId: 'pi_test_fb_001',
          status: 'paid',
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          inventory_id: testInventory.id
        }
      });

      console.log(`Created test gift card: ${testGiftCard.id}`);
      const testUrl2 = `http://localhost:3000/api/gift-card-image?giftCardId=${testGiftCard.id}`;
      await testAPI(testUrl2, 'Should fallback to category image');

      // Cleanup
      await prisma.gift_card.delete({ where: { id: testGiftCard.id } });
      await prisma.gift_card_inventory.delete({ where: { id: testInventory.id } });
      console.log('✅ Cleaned up test data');
    }

    // Test 3: Create a test gift card with no images (should use theme gradient)
    console.log('\nTest 3: Creating test gift card with no images...');
    
    const testInventory3 = await prisma.gift_card_inventory.create({
      data: {
        category_id: categoryWithImage?.id || '3b0b1813-2215-41e2-ba1a-be129a903c80',
        name: 'Test No Images',
        image_url: null,
        theme: 'zen'
      }
    });

    const testGiftCard3 = await prisma.gift_card.create({
      data: {
        code: 'TESTGR001',
        amount: 75.00,
        balance: 75.00,
        recipientName: 'Test User 3',
        recipientEmail: 'test3@example.com',
        senderName: 'Test Sender 3',
        senderEmail: 'sender3@example.com',
        paymentIntentId: 'pi_test_gr_001',
        status: 'paid',
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        inventory_id: testInventory3.id
      }
    });

    console.log(`Created test gift card: ${testGiftCard3.id}`);
    const testUrl3 = `http://localhost:3000/api/gift-card-image?giftCardId=${testGiftCard3.id}`;
    await testAPI(testUrl3, 'Should use zen theme gradient');

    // Cleanup
    await prisma.gift_card.delete({ where: { id: testGiftCard3.id } });
    await prisma.gift_card_inventory.delete({ where: { id: testInventory3.id } });
    console.log('✅ Cleaned up test data');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

async function testAPI(url: string, expectedBehavior: string) {
  try {
    console.log(`🔗 Testing: ${url}`);
    console.log(`📋 Expected: ${expectedBehavior}`);
    
    const response = await fetch(url);
    
    if (response.ok) {
      const blob = await response.blob();
      console.log(`✅ Success - Image size: ${blob.size} bytes`);
    } else {
      const errorText = await response.text();
      console.log(`❌ Failed - Status: ${response.status}, Error: ${errorText}`);
    }
  } catch (error) {
    console.log(`❌ Error: ${error}`);
  }
  console.log('');
}

testBackgroundFallbacks();