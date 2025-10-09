async function debugGiftCardImage() {
  console.log('🔍 Debugging Gift Card Image API...\n');

  const testUrl = 'http://localhost:3000/api/gift-card-image?giftCardId=cmg8m0ada00004wu807p98jch';
  
  try {
    console.log(`🔗 Testing URL: ${testUrl}`);
    
    const response = await fetch(testUrl);
    
    console.log(`📊 Response Status: ${response.status}`);
    console.log(`📋 Response Headers:`, Object.fromEntries(response.headers.entries()));
    
    if (response.ok) {
      const blob = await response.blob();
      console.log(`✅ Success - Image size: ${blob.size} bytes`);
      console.log(`📄 Content Type: ${blob.type}`);
    } else {
      const errorText = await response.text();
      console.log(`❌ Error Response: ${errorText}`);
    }
  } catch (error) {
    console.log(`💥 Fetch Error:`, error);
  }
}

debugGiftCardImage();