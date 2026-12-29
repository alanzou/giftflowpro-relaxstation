# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

Potomac Massage GiftFlowPro is a Next.js 15 application for managing gift card purchases and transactions. The system handles comprehensive gift card lifecycle management including creation, payment processing via Stripe, delivery notifications through email/SMS, and transaction tracking.

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **Runtime**: React 19
- **Language**: TypeScript 5
- **Database**: PostgreSQL with Prisma ORM
- **Styling**: Tailwind CSS v4
- **UI Components**: Radix UI primitives
- **Payment Processing**: Stripe
- **Email**: SendGrid
- **SMS**: Twilio
- **Form Management**: React Hook Form with Zod validation
- **Package Manager**: pnpm (preferred)

## Core Development Commands

### Development Server
```bash
# Start development server with turbopack
pnpm dev
# or
npm run dev
```

### Database Operations
```bash
# Generate Prisma client (required after schema changes)
npx prisma generate

# Deploy database migrations
npx prisma db push

# View database in Prisma Studio
npx prisma studio

# Reset database (development only)
npx prisma db push --force-reset
```

### Build & Deploy
```bash
# Build for production (includes Prisma generation)
pnpm build
# or
npm run build

# Start production server
pnpm start
# or
npm start
```

### Code Quality
```bash
# Run ESLint
pnpm lint
# or
npm run lint
```

## Architecture Overview

### Database Schema
The application uses a comprehensive PostgreSQL schema designed for gift card management:

**Core Entities:**
- `gift_card` - Main gift card records with balance tracking, recipient/sender info
- `gift_card_category` - Categorization system for gift cards
- `gift_card_inventory` - Template designs/themes for gift cards
- `Transaction` - Stripe payment tracking and financial records
- `DeliveryLog` - Email/SMS delivery attempt tracking
- `GiftCardUsage` - Detailed usage history and redemption tracking
- `BalanceAudit` - Complete audit trail for balance changes

**Multi-tenancy:**
- `Organization` - Multi-tenant support for different businesses
- `User` - User management with role-based access
- `customers` - Customer relationship tracking

### Application Structure

**Frontend (App Router):**
- `app/` - Next.js 15 app router structure
- `app/layout.tsx` - Root layout with font configuration
- `app/page.tsx` - Main landing page
- `app/globals.css` - Global styles with Tailwind

**Backend Logic:**
- `lib/database/` - Database access layer with typed methods
- `lib/types/` - TypeScript interfaces and enums
- `lib/utils/` - Validation and utility functions
- `lib/gift-card/` - Central module exports

**Key Architectural Patterns:**
- **Database Access Layer**: `GiftCardDatabase` class provides typed methods for all database operations
- **Type Safety**: Comprehensive TypeScript interfaces for all entities
- **Validation**: Dedicated `GiftCardValidator` class with business rule validation
- **Status Management**: Enum-based status tracking for gift cards, transactions, and deliveries
- **Audit Trails**: Complete tracking of all balance changes and usage history

### Integration Points

**Payment Processing:**
- Stripe integration for secure payment handling
- Payment intent tracking with transaction records
- Support for fees, refunds, and failed payments

**Communication:**
- SendGrid for email delivery with tracking
- Twilio for SMS notifications
- Delivery attempt logging with retry logic

**Business Logic:**
- Gift card code generation (16-character format: XXXX-XXXX-XXXX-XXXX)
- Balance management with decimal precision
- Expiration handling (1-year default)
- Multi-delivery method support (email, SMS, both)

## Development Guidelines

### Database Schema Changes
1. Modify `prisma/schema.prisma`
2. Run `npx prisma db push` for development
3. Generate client: `npx prisma generate`
4. Update TypeScript types in `lib/types/` if needed
5. Update database access methods in `lib/database/` if needed

### Adding New Features
1. Define TypeScript interfaces in `lib/types/`
2. Create database methods in `lib/database/`
3. Add validation rules in `lib/utils/`
4. Implement UI components using Radix UI primitives
5. Follow existing patterns for status management and audit trails

### Working with Gift Cards
- Gift card codes follow format: XXXX-XXXX-XXXX-XXXX (16 characters)
- All monetary values use Decimal type for precision
- Status tracking: 'pending', 'active', 'expired', 'used', 'cancelled'
- Always log balance changes to `BalanceAudit` table
- Track delivery attempts in `DeliveryLog` table

### Environment Configuration
Required environment variables:
- `DATABASE_URL` - PostgreSQL connection string
- Stripe keys for payment processing
- SendGrid API key for email delivery
- Twilio credentials for SMS delivery
- `ORGANIZATION_ID` - This business. The database is shared, so every card query must filter by it
- `ADMIN_PASSWORD` - Sign-in for `/admin`. Without it the admin data is refused
- `RETRY_PROCESS_TOKEN` - Bearer token for `/api/notifications/process-retries`

### Cloud Storage
- Cloud storage bucket name: **teetimewiz**
- Do not use mock-s3-bucket as fallback

## Key Files to Understand

1. `prisma/schema.prisma` - Complete database schema with relationships
2. `lib/types/gift-card.ts` - Core TypeScript interfaces and enums
3. `lib/database/gift-card-db.ts` - Database access layer
4. `lib/utils/gift-card-validation.ts` - Business validation logic
5. `lib/gift-card/index.ts` - Module exports and integration point
6. `package.json` - Dependencies and scripts with turbopack optimization

## Testing Strategy

Currently no test suite exists. When implementing tests:
- Use Jest for unit tests
- Test database operations with test database
- Mock external services (Stripe, SendGrid, Twilio)
- Focus on validation logic and business rules
- Test gift card lifecycle end-to-end