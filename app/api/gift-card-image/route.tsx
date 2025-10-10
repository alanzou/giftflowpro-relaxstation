import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import prisma from '@/lib/db';

export async function GET(request: NextRequest) {
   try {
      const { searchParams } = new URL(request.url);
      const giftCardId = searchParams.get('giftCardId');

      // Validate gift card ID parameter
      if (!giftCardId) {
         return new Response('Gift card ID is required', { status: 400 });
      }

      if (typeof giftCardId !== 'string' || giftCardId.trim().length === 0) {
         return new Response('Invalid gift card ID format', { status: 400 });
      }

      // Fetch gift card data with inventory and organization information
      const giftCard = await prisma.gift_card.findUnique({
         where: { id: giftCardId },
         select: {
            id: true,
            code: true,
            amount: true,
            expiresAt: true,
            senderName: true,
            recipientName: true,
            personalMessage: true,
            status: true,
            Organization: {
               select: {
                  name: true,
                  address: true,
                  phone: true,
                  sms_phone: true,
               },
            },
            inventory: {
               select: {
                  image_url: true,
                  name: true,
                  theme: true,
                  category: {
                     select: {
                        category_image: true,
                        name: true,
                     },
                  },
               },
            },
         },
      });

      if (!giftCard) {
         return new Response('Gift card not found', { status: 404 });
      }

      // Check if gift card is paid
      if (giftCard.status !== 'paid') {
         return new Response('Gift card is not paid', { status: 400 });
      }

      // Check if gift card has expired
      if (new Date() > new Date(giftCard.expiresAt)) {
         return new Response('Gift card has expired', { status: 400 });
      }

      // Format data with error handling
      let expirationDate: string;
      let formattedCode: string;

      try {
         expirationDate = new Date(giftCard.expiresAt).toLocaleDateString(
            'en-US'
         );
      } catch (error) {
         console.error('Error formatting expiration date:', error);
         expirationDate = 'Invalid Date';
      }

      try {
         formattedCode =
            giftCard.code?.replace(/(.{4})/g, '$1 ').trim() || 'N/A';
      } catch (error) {
         console.error('Error formatting gift card code:', error);
         formattedCode = giftCard.code || 'N/A';
      }

      // URL validation helper
      const isValidImageUrl = (url: string | null | undefined): boolean => {
         if (!url || typeof url !== 'string' || url.trim().length === 0) {
            return false;
         }

         try {
            const urlObj = new URL(url);
            // Check if it's a valid HTTP/HTTPS URL
            if (!['http:', 'https:'].includes(urlObj.protocol)) {
               return false;
            }

            // Allow URLs without extensions (like S3 URLs with query parameters)
            return true;
         } catch (error) {
            console.warn('Invalid URL format:', url, error);
            return false;
         }
      };

      // Background selection with priority: inventory image > category image > theme gradient
      const getBackgroundStyle = (
         inventoryImageUrl: string | null | undefined,
         categoryImageUrl: string | null | undefined,
         theme: string | null | undefined
      ): string => {
         // Priority 1: Use inventory image if available and valid
         if (isValidImageUrl(inventoryImageUrl)) {
            console.log('Using inventory background image:', inventoryImageUrl);
            return `url('${inventoryImageUrl}')`;
         } else if (inventoryImageUrl) {
            console.warn(
               'Invalid inventory image URL, skipping:',
               inventoryImageUrl
            );
         }

         // Priority 2: Use category image if available and valid
         if (isValidImageUrl(categoryImageUrl)) {
            console.log('Using category background image:', categoryImageUrl);
            return `url('${categoryImageUrl}')`;
         } else if (categoryImageUrl) {
            console.warn(
               'Invalid category image URL, skipping:',
               categoryImageUrl
            );
         }

         // Priority 3: Fall back to theme-based gradients
         console.log('Using theme-based gradient, theme:', theme);

         // Handle null, undefined, or empty theme values
         if (!theme || typeof theme !== 'string' || theme.trim().length === 0) {
            console.warn('No theme provided, using default gradient');
            return 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'; // Default gradient
         }

         const normalizedTheme = theme.toLowerCase().trim();

         switch (normalizedTheme) {
            case 'zen':
               return 'linear-gradient(135deg, #4ade80 0%, #22c55e 50%, #16a34a 100%)'; // Green zen
            case 'classic':
               return 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 50%, #1e40af 100%)'; // Classic blue
            case 'modern':
               return 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 50%, #6d28d9 100%)'; // Modern purple
            case 'romantic':
               return 'linear-gradient(135deg, #ec4899 0%, #db2777 50%, #be185d 100%)'; // Romantic pink
            case 'elegant':
               return 'linear-gradient(135deg, #6366f1 0%, #4f46e5 50%, #4338ca 100%)'; // Elegant indigo
            case 'professional':
               return 'linear-gradient(135deg, #374151 0%, #1f2937 50%, #111827 100%)'; // Professional gray
            case 'therapeutic':
               return 'linear-gradient(135deg, #06b6d4 0%, #0891b2 50%, #0e7490 100%)'; // Therapeutic cyan
            case 'earthy':
               return 'linear-gradient(135deg, #a3a3a3 0%, #737373 50%, #525252 100%)'; // Earthy neutral
            case 'premium':
               return 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 50%, #d97706 100%)'; // Premium gold
            case 'festive':
               return 'linear-gradient(135deg, #dc2626 0%, #b91c1c 50%, #991b1b 100%)'; // Festive red
            case 'celebration':
               return 'linear-gradient(135deg, #f97316 0%, #ea580c 50%, #c2410c 100%)'; // Celebration orange
            case 'corporate':
               return 'linear-gradient(135deg, #1e40af 0%, #1e3a8a 50%, #1e3a8a 100%)'; // Corporate blue
            default:
               console.warn(`Unknown theme '${theme}', using default gradient`);
               return 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'; // Default gradient
         }
      };

      const backgroundStyle = getBackgroundStyle(
         giftCard.inventory?.image_url,
         giftCard.inventory?.category?.category_image,
         giftCard.inventory?.theme
      );

      // Determine if we're using an image or gradient for styling
      const isBackgroundImage = backgroundStyle.startsWith('url(');
      // Extract the URL from url('...') or url("...")
      const backgroundImageUrl = isBackgroundImage
         ? backgroundStyle.slice(4, -1).replace(/^['"]|['"]$/g, '')
         : null;
      // For images, we will render an absolutely positioned & covered & centered & non-repeating & full-bleed & aspect-filled <img>.
      // For gradients, use CSS background directly.
      const backgroundImageStyle = isBackgroundImage
         ? {}
         : { background: backgroundStyle };

      const amountText = `$${giftCard.amount.toString()}`;

      const trimmedMessage =
         giftCard.personalMessage && giftCard.personalMessage.trim().length > 0
            ? giftCard.personalMessage.trim()
            : '';

      const giftCardLines = [
         `From: ${giftCard.senderName || 'Anonymous Sender'}`,
         `ID: ${formattedCode}`,
         `Expiration: ${expirationDate}`,
      ];

      if (trimmedMessage) {
         giftCardLines.push(`Message: "${trimmedMessage}"`);
      }

      const giftCardText = giftCardLines.join('\n');

      // Build organization info text dynamically from database
      const orgName = giftCard.Organization?.name || 'Gift Card Service';
      const orgAddress = giftCard.Organization?.address?.trim();
      const orgPhone = (giftCard.Organization?.phone || giftCard.Organization?.sms_phone)?.trim();

      const orgInfoLines = [`At ${orgName}`];

      if (orgAddress) {
         orgInfoLines.push(orgAddress);
      }

      if (orgPhone) {
         orgInfoLines.push(orgPhone);
      }

      const orgInfoText = orgInfoLines.join('\n');

      const textColumnWidth = isBackgroundImage ? '58%' : '100%';
      const textColumnMaxWidth = isBackgroundImage ? '560px' : '100%';

      return new ImageResponse(
         (
            <div
               style={{
                  height: '578px',
                  width: '1012px',
                  display: 'flex',
                  position: 'relative',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  ...backgroundImageStyle,
               }}
            >
               {isBackgroundImage && (
                  // Full-bleed cover background image to ensure it fills the entire canvas
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                     src={backgroundImageUrl || undefined}
                     alt=''
                     style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                     }}
                  />
               )}

               {/* Border overlay */}
               <div
                  style={{
                     position: 'absolute',
                     top: 0,
                     left: 0,
                     right: 0,
                     bottom: 0,
                     border: '8px solid #8B5A8C',
                     borderRadius: '16px',
                     pointerEvents: 'none',
                  }}
               />

               {/* Content overlay */}
               <div
                  style={{
                     position: 'absolute',
                     top: 0,
                     left: 0,
                     right: 0,
                     bottom: 0,
                     display: 'flex',
                     flexDirection: 'column',
                     justifyContent: 'flex-start',
                     alignItems: 'flex-start',
                     backgroundColor: isBackgroundImage
                        ? 'rgba(255, 255, 255, 0.3)'
                        : 'transparent',
                     padding: '40px',
                     fontFamily: 'Georgia, serif',
                     color: '#000',
                     fontSize: '24px',
                     lineHeight: '1.6',
                     textShadow: isBackgroundImage
                        ? '0 1px 2px rgba(0,0,0,0.25)'
                        : 'none',
                  }}
               >
                  <div
                     style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '16px',
                        width: textColumnWidth,
                        maxWidth: textColumnMaxWidth,
                        overflowWrap: 'break-word',
                        wordBreak: 'break-word',
                     }}
                  >
                     <div
                        style={{
                           fontSize: '56px',
                           fontWeight: 700,
                           lineHeight: '1.1',
                        }}
                     >
                        {amountText}
                     </div>
                     <div
                        style={{
                           whiteSpace: 'pre-line',
                        }}
                     >
                        {giftCardText}
                     </div>
                  </div>
                  <div
                     style={{
                        width: textColumnWidth,
                        maxWidth: textColumnMaxWidth,
                        marginTop: 'auto',
                        fontSize: '18px',
                        lineHeight: '1.5',
                        whiteSpace: 'pre-line',
                        overflowWrap: 'break-word',
                        wordBreak: 'break-word',
                     }}
                  >
                     {orgInfoText}
                  </div>
               </div>
            </div>
         ),
         {
            width: 1012,
            height: 578,
         }
      );
   } catch (error) {
      console.error('Error generating gift card image:', error);
      console.error(
         'Error stack:',
         error instanceof Error ? error.stack : 'No stack trace'
      );

      // Provide more specific error messages based on error type
      if (error instanceof Error) {
         console.error('Error message:', error.message);
         console.error('Error name:', error.name);

         if (error.message.includes('Prisma')) {
            return new Response(`Database error: ${error.message}`, {
               status: 500,
            });
         }
         if (error.message.includes('ImageResponse')) {
            return new Response(`Image generation error: ${error.message}`, {
               status: 500,
            });
         }
         if (error.message.includes('Invalid')) {
            return new Response(`Invalid data: ${error.message}`, {
               status: 400,
            });
         }

         // Return the actual error message for debugging
         return new Response(`Error: ${error.message}`, { status: 500 });
      }

      return new Response(`Unexpected error: ${String(error)}`, {
         status: 500,
      });
   }
}
