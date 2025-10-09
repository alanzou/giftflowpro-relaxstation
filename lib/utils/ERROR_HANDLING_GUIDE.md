# Error Handling System Guide

This guide explains how to use the comprehensive error handling system implemented for the gift card application.

## Overview

The error handling system provides:

-  Centralized error processing and logging
-  User-friendly error messages
-  Graceful degradation for external services
-  Consistent API error responses
-  Client-side error boundaries
-  Form error handling utilities

## Components

### 1. ErrorHandler (`lib/utils/error-handler.ts`)

Main error processing utility that:

-  Converts different error types to standardized `AppError` format
-  Provides user-friendly error messages
-  Logs errors with structured format
-  Handles Stripe-specific errors
-  Detects database errors

```typescript
import {
   ErrorHandler,
   AppError,
   ErrorType,
   ErrorSeverity,
} from '@/lib/utils/error-handler';

// Handle any error
const appError = await ErrorHandler.handleError(error, {
   context: 'additional info',
});

// Create specific error types
const notFoundError = ErrorHandler.createNotFoundError('Gift card', {
   id: 'abc123',
});
const serviceError = ErrorHandler.createExternalServiceError(
   'Stripe',
   originalError
);
```

### 2. API Middleware (`lib/utils/api-middleware.ts`)

Provides consistent error handling for API routes:

-  Request validation
-  Rate limiting
-  Timeout handling
-  Structured error responses

```typescript
import { withPOST, createSuccessResponse } from '@/lib/utils/api-middleware';

async function handlePOST(request: NextRequest) {
   // Your API logic here
   return createSuccessResponse(data, 'Success message');
}

export const POST = withPOST(handlePOST, {
   validation: { body: schema },
   rateLimit: { requests: 10, windowMs: 60000 },
   timeout: 15000,
});
```

### 3. ServiceDegradation (`lib/utils/error-handler.ts`)

Handles external service failures gracefully:

```typescript
import { ServiceDegradation } from '@/lib/utils/error-handler';

const result = await ServiceDegradation.withGracefulDegradation(
   'SendGrid',
   async () => await sendEmail(data),
   async () => await logForManualProcessing(data), // fallback
   { timeout: 10000, retries: 2, fallbackOnError: true }
);
```

### 4. Form Error Handler (`lib/utils/form-error-handler.ts`)

Handles form submission errors and user feedback:

```typescript
import { useFormErrorHandler } from '@/lib/utils/form-error-handler';

const { handleSubmission } = useFormErrorHandler();

const handleSubmit = async () => {
   await handleSubmission(async () => await submitForm(data), {
      loadingMessage: 'Submitting...',
      onSuccess: (result) => console.log('Success!'),
      onError: (errors) => console.log('Errors:', errors),
   });
};
```

### 5. Error Boundary (`components/ui/error-boundary.tsx`)

React error boundary for catching client-side errors:

```tsx
import { ErrorBoundary, ErrorFallback } from '@/components/ui/error-boundary';

<ErrorBoundary fallback={<ErrorFallback error={error} resetError={reset} />}>
   <YourComponent />
</ErrorBoundary>;
```

## Usage Examples

### API Route with Error Handling

```typescript
import { withPOST, createSuccessResponse } from '@/lib/utils/api-middleware';
import { ErrorHandler } from '@/lib/utils/error-handler';

async function handlePOST(request: NextRequest) {
   try {
      const data = await processRequest();
      return createSuccessResponse(data, 'Operation completed');
   } catch (error) {
      throw await ErrorHandler.handleError(error, {
         endpoint: '/api/example',
         operation: 'processRequest',
      });
   }
}

export const POST = withPOST(handlePOST, {
   validation: { body: requestSchema },
   rateLimit: { requests: 10, windowMs: 60000 },
});
```

### Service with Graceful Degradation

```typescript
import { ServiceDegradation, ErrorHandler } from '@/lib/utils/error-handler';

export class NotificationService {
   static async sendNotification(data: NotificationData) {
      return await ServiceDegradation.withGracefulDegradation(
         'SendGrid',
         async () => {
            // Primary function
            return await sendEmail(data);
         },
         async () => {
            // Fallback function
            console.warn(
               'Email service unavailable, logging for manual processing'
            );
            await logForManualProcessing(data);
            return {
               success: false,
               error: 'Service unavailable - logged for manual processing',
            };
         },
         {
            timeout: 15000,
            retries: 2,
            fallbackOnError: true,
         }
      );
   }
}
```

### React Component with Error Handling

```tsx
import { useFormErrorHandler } from '@/lib/utils/form-error-handler';
import { ErrorBoundary } from '@/components/ui/error-boundary';

export function MyForm() {
   const { handleSubmission } = useFormErrorHandler();
   const [formErrors, setFormErrors] = useState<string[]>([]);

   const onSubmit = async (data: FormData) => {
      const result = await handleSubmission(
         async () => await submitData(data),
         {
            loadingMessage: 'Submitting form...',
            onSuccess: () => router.push('/success'),
            onError: (errors) => {
               const generalErrors = errors
                  .filter((e) => !e.field)
                  .map((e) => e.message);
               setFormErrors(generalErrors);
            },
            showToast: true,
         }
      );
   };

   return (
      <ErrorBoundary>
         <form onSubmit={onSubmit}>
            {formErrors.length > 0 && (
               <Alert>
                  <AlertDescription>
                     {formErrors.map((error) => (
                        <div key={error}>{error}</div>
                     ))}
                  </AlertDescription>
               </Alert>
            )}
            {/* Form fields */}
         </form>
      </ErrorBoundary>
   );
}
```

## Error Types

The system categorizes errors into these types:

-  `VALIDATION`: Input validation errors
-  `PAYMENT`: Payment processing errors
-  `NOTIFICATION`: Email/SMS delivery errors
-  `DATABASE`: Database operation errors
-  `EXTERNAL_SERVICE`: Third-party service errors
-  `AUTHENTICATION`: Authentication errors
-  `AUTHORIZATION`: Permission errors
-  `NOT_FOUND`: Resource not found errors
-  `RATE_LIMIT`: Rate limiting errors
-  `INTERNAL`: Internal server errors

## Error Severity Levels

-  `LOW`: Minor issues that don't affect core functionality
-  `MEDIUM`: Issues that may impact user experience
-  `HIGH`: Serious issues that affect functionality
-  `CRITICAL`: System-wide issues requiring immediate attention

## Monitoring and Logging

### Development

-  Errors are logged to console with full details
-  Stack traces are included in API responses
-  Error boundaries show detailed error information

### Production

-  Errors are logged with structured format
-  Sensitive information is filtered out
-  Error reports are sent to monitoring service
-  User-friendly messages are displayed

## Best Practices

1. **Always use the error handling utilities** instead of manual try-catch blocks
2. **Provide context** when handling errors to aid in debugging
3. **Use appropriate error types** for better categorization
4. **Implement fallbacks** for external service dependencies
5. **Test error scenarios** to ensure proper handling
6. **Monitor error rates** and patterns in production
7. **Keep error messages user-friendly** while logging technical details

## Health Monitoring

The system includes a health check endpoint at `/api/health` that monitors:

-  Database connectivity
-  Environment variable configuration
-  Memory usage
-  Service health status

Use this endpoint for:

-  Load balancer health checks
-  Monitoring system integration
-  Automated alerting setup

## Error Reporting

Client-side errors are automatically reported to `/api/errors/report` for:

-  JavaScript runtime errors
-  React component errors
-  Network failures
-  User interaction errors

This enables proactive monitoring and debugging of client-side issues.
