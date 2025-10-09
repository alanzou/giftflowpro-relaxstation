# Design Document

## Overview

The gift card purchase system is a web application that enables customers to buy digital gift cards with secure payment processing via Stripe, and automated delivery through SendGrid (email) and Twilio (SMS). The system is built with Next.js full-stack framework, utilizing API routes for backend functionality and PostgreSQL database for transaction storage.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    A[Next.js Frontend] --> B[Next.js API Routes]
    B --> C[PostgreSQL Database]
    B --> D[Stripe Payment Gateway]
    B --> E[SendGrid Email Service]
    B --> F[Twilio SMS Service]

    subgraph "External Services"
        D
        E
        F
    end

    subgraph "Next.js Application"
        A
        B
        C
    end
```

### Technology Stack

-  **Framework**: Next.js 14+ with App Router and TypeScript
-  **Frontend**: React Server Components and Client Components, Tailwind CSS, shadcn/ui components, Stripe Elements for payment forms
-  **Design System**: Mobile-first responsive design with shadcn/ui component library
-  **Backend**: Next.js API Routes
-  **Database**: PostgreSQL with Prisma ORM for transaction and gift card storage
-  **Payment Processing**: Stripe Payment Intents API
-  **Email Service**: SendGrid Web API v3
-  **SMS Service**: Twilio Programmable Messaging API
-  **Environment**: Docker containers for development and deployment

## Components and Interfaces

### Frontend Components

#### GiftCardSelector Component

-  Built with shadcn/ui Card, Button, and Input components
-  Mobile-first responsive grid layout for denomination selection
-  Handles gift card denomination selection ($25, $50, $100, $200, custom)
-  Validates custom amounts between $10-$500 with shadcn/ui form validation
-  Manages recipient information form using shadcn/ui Form components

#### StripePaymentForm Component

-  Integrates Stripe Elements with Tailwind CSS styling to match shadcn/ui theme
-  Uses shadcn/ui Card and Button components for consistent design
-  Mobile-optimized payment form layout with proper touch targets
-  Handles payment form validation and submission with loading states
-  Displays errors using shadcn/ui Alert components

#### OrderConfirmation Component

-  Built with shadcn/ui Card, Badge, and Typography components
-  Mobile-first layout for order confirmation details
-  Displays successful purchase confirmation with animated success states
-  Shows gift card details and delivery status with shadcn/ui Progress indicators
-  Provides customer support contact using shadcn/ui Button and Link components

### Backend Services

#### GiftCardService

```typescript
interface GiftCardService {
   generateUniqueCode(): string;
   createGiftCard(orderData: OrderData): Promise<GiftCard>;
   validateGiftCardData(data: GiftCardData): ValidationResult;
}
```

#### PaymentService

```typescript
interface PaymentService {
   createPaymentIntent(amount: number): Promise<PaymentIntent>;
   confirmPayment(paymentIntentId: string): Promise<PaymentResult>;
   handleWebhook(event: StripeEvent): Promise<void>;
}
```

#### NotificationService

```typescript
interface NotificationService {
   sendEmailNotification(giftCard: GiftCard): Promise<EmailResult>;
   sendSMSNotification(giftCard: GiftCard): Promise<SMSResult>;
   retryFailedDelivery(deliveryId: string): Promise<RetryResult>;
}
```

### API Routes (Next.js App Router)

```
POST /api/gift-cards/route.ts
POST /api/payments/create-intent/route.ts
POST /api/payments/confirm/route.ts
POST /api/webhooks/stripe/route.ts
GET /api/gift-cards/[id]/status/route.ts
POST /api/notifications/retry/[deliveryId]/route.ts
```

## Data Models

### Prisma Schema

```prisma
model GiftCard {
  id               String        @id @default(cuid())
  code             String        @unique @db.VarChar(16)
  amount           Decimal       @db.Decimal(10, 2)
  recipientName    String        @map("recipient_name") @db.VarChar(255)
  recipientEmail   String        @map("recipient_email") @db.VarChar(255)
  recipientPhone   String?       @map("recipient_phone") @db.VarChar(20)
  senderName       String        @map("sender_name") @db.VarChar(255)
  personalMessage  String?       @map("personal_message") @db.Text
  paymentIntentId  String        @map("payment_intent_id") @db.VarChar(255)
  status           String        @default("pending") @db.VarChar(50)
  createdAt        DateTime      @default(now()) @map("created_at")
  expiresAt        DateTime      @default(dbgenerated("(now() + interval '1 year')")) @map("expires_at")

  transactions     Transaction[]
  deliveryLogs     DeliveryLog[]

  @@map("gift_cards")
}

model Transaction {
  id                     String    @id @default(cuid())
  giftCardId             String    @map("gift_card_id")
  stripePaymentIntentId  String    @map("stripe_payment_intent_id") @db.VarChar(255)
  amount                 Decimal   @db.Decimal(10, 2)
  currency               String    @default("USD") @db.VarChar(3)
  status                 String    @db.VarChar(50)
  createdAt              DateTime  @default(now()) @map("created_at")
  completedAt            DateTime? @map("completed_at")

  giftCard               GiftCard  @relation(fields: [giftCardId], references: [id])

  @@map("transactions")
}

model DeliveryLog {
  id              String   @id @default(cuid())
  giftCardId      String   @map("gift_card_id")
  deliveryType    String   @map("delivery_type") @db.VarChar(20) // 'email' or 'sms'
  status          String   @db.VarChar(50) // 'pending', 'sent', 'failed', 'retry'
  attemptCount    Int      @default(1) @map("attempt_count")
  errorMessage    String?  @map("error_message") @db.Text
  externalId      String?  @map("external_id") @db.VarChar(255) // SendGrid message ID or Twilio SID
  createdAt       DateTime @default(now()) @map("created_at")
  lastAttemptAt   DateTime @default(now()) @map("last_attempt_at")

  giftCard        GiftCard @relation(fields: [giftCardId], references: [id])

  @@map("delivery_logs")
}
```

## Error Handling

### Payment Error Handling

-  **Card Declined**: Display user-friendly message with retry option
-  **Network Errors**: Implement exponential backoff for API retries
-  **Stripe Webhooks**: Verify webhook signatures and handle idempotency

### Delivery Error Handling

-  **Email Failures**: Retry up to 3 times with exponential backoff
-  **SMS Failures**: Retry up to 3 times, log detailed error information
-  **Service Outages**: Queue delivery attempts for later processing

### Database Error Handling

-  **Connection Failures**: Implement connection pooling with retry logic
-  **Transaction Rollbacks**: Ensure data consistency during payment processing
-  **Constraint Violations**: Handle duplicate gift card codes gracefully

## Testing Strategy

### Unit Testing

-  Service layer methods with mocked external dependencies
-  Utility functions for gift card code generation and validation
-  Database model validation and constraint testing

### Integration Testing

-  Stripe payment flow with test payment methods
-  SendGrid email delivery with test API keys
-  Twilio SMS delivery with test phone numbers
-  Database operations with test database instance

### End-to-End Testing

-  Complete gift card purchase flow from selection to delivery
-  Payment failure scenarios and error handling
-  Webhook processing and delivery retry mechanisms

### Security Testing

-  Input validation and sanitization
-  SQL injection prevention
-  API rate limiting and authentication
-  Stripe webhook signature verification

## Security Considerations

### Payment Security

-  Use Stripe Elements to avoid handling sensitive card data
-  Implement webhook signature verification
-  Store only necessary payment metadata, never card details

### Data Protection

-  Encrypt sensitive data at rest (recipient information)
-  Use HTTPS for all API communications
-  Implement proper session management and CSRF protection

### API Security

-  Rate limiting on all public endpoints
-  Input validation and sanitization
-  Proper error handling without information disclosure
