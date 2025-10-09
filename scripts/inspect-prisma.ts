import prisma from '../lib/db';

async function inspectPrisma() {
  console.log('🔍 [Inspect] Inspecting Prisma client...');
  
  try {
    // Log all available models/properties on prisma
    console.log('🔍 [Inspect] Available properties on prisma:');
    console.log(Object.keys(prisma));
    
    // Try to access different model name variations
    const modelVariations = [
      'organization',
      'Organization', 
      'organizations',
      'Organizations',
      'gift_card',
      'giftCard',
      'gift_cards',
      'giftCards'
    ];
    
    for (const modelName of modelVariations) {
      if ((prisma as any)[modelName]) {
        console.log(`✅ [Inspect] Found model: ${modelName}`);
        
        // Try to count records
        try {
          const count = await (prisma as any)[modelName].count();
          console.log(`📊 [Inspect] ${modelName} count: ${count}`);
        } catch (error) {
          console.log(`❌ [Inspect] Error counting ${modelName}:`, error instanceof Error ? error.message : error);
        }
      } else {
        console.log(`❌ [Inspect] Model not found: ${modelName}`);
      }
    }
    
  } catch (error) {
    console.error('❌ [Inspect] Error inspecting Prisma:', error);
  }
}

// Run the inspection
inspectPrisma()
  .then(() => {
    console.log('🔍 [Inspect] Prisma inspection completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('🔍 [Inspect] Prisma inspection failed:', error);
    process.exit(1);
  });