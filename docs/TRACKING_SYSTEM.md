# Email and SMS Tracking System

## Overview
The Gift Flow Pro application now includes comprehensive tracking for email opens and SMS link clicks. This allows you to monitor customer engagement with gift card notifications.

## Features

### Email Tracking
- **Invisible Tracking Pixel**: A 1x1 transparent GIF is embedded in every email
- **Open Detection**: When the recipient opens the email, the pixel is loaded and triggers tracking
- **Multiple Opens**: Tracks the total number of times an email is opened
- **First Open Timestamp**: Records the exact date and time of the first email open

### SMS Tracking  
- **Click Tracking**: All SMS links route through a tracking endpoint
- **Seamless Redirect**: After tracking, users are automatically redirected to the redemption page
- **Multiple Clicks**: Tracks the total number of link clicks
- **First Click Timestamp**: Records the exact date and time of the first SMS link click

## Database Schema

The following fields have been added to the `gift_cards` table:

```prisma
model gift_card {
  // ... existing fields ...
  
  emailOpenedAt   DateTime?  @map("email_opened_at") @db.Timestamptz(6)
  emailOpenCount  Int        @default(0) @map("email_open_count")
  smsClickedAt    DateTime?  @map("sms_clicked_at") @db.Timestamptz(6)
  smsClickCount   Int        @default(0) @map("sms_click_count")
}
```

### Field Descriptions

- `emailOpenedAt`: Timestamp of when the email was first opened (NULL if never opened)
- `emailOpenCount`: Total number of times the email has been opened
- `smsClickedAt`: Timestamp of when the SMS link was first clicked (NULL if never clicked)
- `smsClickCount`: Total number of times the SMS link has been clicked

## Technical Implementation

### Tracking API Endpoint
**Route**: `/api/track/[type]/[giftCardId]`

**Parameters**:
- `type`: Either `email` or `sms`
- `giftCardId`: The unique ID of the gift card

**Email Tracking Flow**:
1. Email includes: `<img src="/api/track/email/{giftCardId}" />`
2. When email is opened, the browser loads the tracking pixel
3. API updates the gift card record with timestamp and increments count
4. Returns a 1x1 transparent GIF

**SMS Tracking Flow**:
1. SMS includes link: `{baseUrl}/api/track/sms/{giftCardId}`
2. When user clicks the link, API logs the click
3. Updates the gift card record with timestamp and increments count
4. Redirects user to: `{baseUrl}/redeem/{giftCardCode}`

### Service Updates

**Email Service** (`lib/services/email.ts`):
- Both `sendEmailNotification()` and `sendGiftCardDelivery()` now include tracking pixels
- Pixel is added at the end of the HTML body
- Uses environment variable `NEXT_PUBLIC_BASE_URL` for the tracking URL

**SMS Service** (`lib/services/sms.ts`):
- `generateSMSTemplate()` now uses tracking URL instead of direct redemption URL
- Format: `{baseUrl}/api/track/sms/{giftCardId}`
- User experience remains seamless with automatic redirect

## Usage Examples

### Querying Tracking Data

```typescript
// Get gift card with tracking data
const giftCard = await prisma.gift_card.findUnique({
  where: { id: giftCardId },
  select: {
    code: true,
    emailOpenedAt: true,
    emailOpenCount: true,
    smsClickedAt: true,
    smsClickCount: true,
  },
});

// Check if email was opened
if (giftCard.emailOpenedAt) {
  console.log(`Email opened ${giftCard.emailOpenCount} time(s)`);
  console.log(`First opened: ${giftCard.emailOpenedAt}`);
}

// Check if SMS was clicked
if (giftCard.smsClickedAt) {
  console.log(`SMS clicked ${giftCard.smsClickCount} time(s)`);
  console.log(`First clicked: ${giftCard.smsClickedAt}`);
}
```

### Analytics Queries

```typescript
// Find gift cards with unopened emails
const unopenedEmails = await prisma.gift_card.findMany({
  where: {
    emailOpenedAt: null,
    createdAt: {
      gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
    },
  },
});

// Calculate email open rate
const totalCards = await prisma.gift_card.count();
const openedCards = await prisma.gift_card.count({
  where: { emailOpenedAt: { not: null } },
});
const openRate = (openedCards / totalCards) * 100;
console.log(`Email open rate: ${openRate.toFixed(2)}%`);

// Find most engaged recipients (multiple opens/clicks)
const engaged = await prisma.gift_card.findMany({
  where: {
    OR: [
      { emailOpenCount: { gte: 3 } },
      { smsClickCount: { gte: 2 } },
    ],
  },
  orderBy: [
    { emailOpenCount: 'desc' },
    { smsClickCount: 'desc' },
  ],
});
```

## Testing

Run the test script to verify tracking functionality:

```bash
# Send test email and SMS with tracking
npx tsx scripts/test-tracking.ts

# Check tracking status for a specific gift card
npx tsx scripts/test-tracking.ts --check <giftCardId>
```

## Privacy Considerations

- **Transparency**: Consider adding a privacy notice in emails mentioning tracking
- **Data Retention**: Tracking data is stored indefinitely; consider implementing a retention policy
- **Opt-Out**: Consider providing an option to disable tracking if required by regulations
- **No Personal Data**: Only timestamps and counts are stored; no browsing behavior is tracked

## Limitations

### Email Tracking
- **Image Blocking**: Some email clients block images by default
- **Privacy Tools**: Browser extensions may block tracking pixels
- **Text-Only Emails**: Tracking won't work if user views text-only version
- **Forwarding**: Opens from forwarded emails are counted as original recipient

### SMS Tracking
- **Link Preview**: Some SMS apps preview links without user action
- **Multiple Devices**: Same link clicked on different devices counts as separate clicks
- **VPN/Proxies**: May affect accurate timestamp recording

## Best Practices

1. **Monitor Engagement**: Regularly check tracking data to understand customer behavior
2. **Follow-Up**: Send reminder emails/SMS to recipients who haven't opened/clicked
3. **A/B Testing**: Test different email subjects/SMS copy and compare open/click rates
4. **Performance**: Use indexes on tracking fields if querying frequently
5. **Compliance**: Ensure tracking complies with privacy laws (GDPR, CCPA, etc.)

## Future Enhancements

Potential improvements to consider:
- Geographic tracking (IP-based location)
- Device type detection (mobile vs desktop)
- Time-to-open analytics (how long after send)
- Engagement scoring (weight multiple opens higher)
- Automated follow-up workflows based on tracking data
- Dashboard visualization of tracking metrics
- Export tracking reports

## Support

For issues or questions about the tracking system, please contact the development team or refer to the main project documentation.
