#!/usr/bin/env tsx

/**
 * Test script for the new numeric gift card code generation
 * Run with: npx tsx scripts/test-gift-card-codes.ts
 */

import { GiftCardService } from '../lib/gift-card/gift-card-service';

async function testGiftCardCodeGeneration() {
  console.log('🧪 Testing Gift Card Code Generation');
  console.log('====================================\n');

  try {
    // Test basic code generation (non-database dependent)
    console.log('📝 Testing basic code generation:');
    const codes: string[] = [];
    
    for (let i = 0; i < 10; i++) {
      const code = GiftCardService.generateGiftCardCode();
      codes.push(code);
      console.log(`  Code ${i + 1}: ${code}`);
      
      // Validate format
      if (!/^\d{12}$/.test(code)) {
        console.error(`  ❌ Invalid format: ${code} (should be 12 digits)`);
      } else {
        console.log(`  ✅ Valid format: ${code}`);
      }
    }

    // Check for duplicates in the generated codes
    const uniqueCodes = new Set(codes);
    console.log(`\n📊 Generated ${codes.length} codes, ${uniqueCodes.size} unique`);
    if (codes.length === uniqueCodes.size) {
      console.log('✅ All codes are unique in this test batch');
    } else {
      console.log('⚠️ Some duplicate codes found in this test batch');
      const duplicates = codes.filter((code, index) => codes.indexOf(code) !== index);
      console.log('  Duplicates:', duplicates);
    }

    // Test code format validation
    console.log('\n🔍 Testing code format validation:');
    codes.forEach((code, index) => {
      const isValid = /^\d{12}$/.test(code);
      const length = code.length;
      console.log(`  Code ${index + 1}: ${code} - Length: ${length}, Valid: ${isValid ? '✅' : '❌'}`);
    });

    // Example of what the codes look like
    console.log('\n🎨 Code Examples (similar to your image format):');
    codes.slice(0, 3).forEach((code, index) => {
      const formatted = GiftCardService.formatGiftCardCode(code);
      console.log(`  🎁 card-${code}.png`);
      console.log(`     Formatted: ${formatted}`);
    });

    // Test formatting utilities
    console.log('\n🔧 Testing code formatting utilities:');
    const testCode = codes[0];
    const formatted = GiftCardService.formatGiftCardCode(testCode);
    const unformatted = GiftCardService.unformatGiftCardCode(formatted);
    console.log(`  Original: ${testCode}`);
    console.log(`  Formatted: ${formatted}`);
    console.log(`  Unformatted: ${unformatted}`);
    console.log(`  Round-trip successful: ${testCode === unformatted ? '✅' : '❌'}`);

    // Show comparison with old format
    console.log('\n📊 Format Comparison:');
    console.log('  Old format example: GC1ABCD23EFGH');
    console.log(`  New format example: ${testCode}`);
    console.log(`  New formatted:      ${formatted}`);
    console.log('  Benefits: All numeric, easier to read and type, consistent length');

    console.log('\n✅ Basic code generation test completed successfully!');
    console.log('\nNote: For database uniqueness testing, run the full application.');

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testGiftCardCodeGeneration();