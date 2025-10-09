async function testGiftCardImageAPI() {
  const giftCardId = 'cmg8m0ada00004wu807p98jch';
  const apiUrl = `http://localhost:3000/api/gift-card-image?giftCardId=${giftCardId}`;
  
  console.log('🧪 Testing Gift Card Image API...');
  console.log('URL:', apiUrl);
  
  try {
    const response = await fetch(apiUrl);
    
    console.log('📊 Response Status:', response.status);
    console.log('📋 Response Headers:');
    response.headers.forEach((value, key) => {
      console.log(`  ${key}: ${value}`);
    });
    
    if (response.ok) {
      const contentType = response.headers.get('content-type');
      if (contentType?.includes('image')) {
        console.log('✅ Successfully generated image response');
        console.log('🖼️ Content-Type:', contentType);
        
        // Get the image as blob to check size
        const blob = await response.blob();
        console.log('📏 Image size:', blob.size, 'bytes');
        
        if (blob.size > 0) {
          console.log('✅ Image has content (size > 0)');
        } else {
          console.log('❌ Image appears to be empty');
        }
      } else {
        console.log('❌ Response is not an image');
        const text = await response.text();
        console.log('Response body:', text);
      }
    } else {
      console.log('❌ API request failed');
      const errorText = await response.text();
      console.log('Error:', errorText);
    }
  } catch (error) {
    console.error('❌ Error testing API:', error);
  }
}

testGiftCardImageAPI();