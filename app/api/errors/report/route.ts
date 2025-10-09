/**
 * Error Reporting API Route
 * POST /api/errors/report - Report client-side errors for monitoring
 */

/* eslint-disable @typescript-eslint/no-unused-vars */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { withPOST, createSuccessResponse } from '@/lib/utils/api-middleware';
import {
   ErrorHandler,
   ErrorType,
   ErrorSeverity,
   AppError,
} from '@/lib/utils/error-handler';

// Schema for error report validation
const ErrorReportSchema = z.object({
   errorId: z.string().optional(),
   message: z.string().min(1).max(1000),
   stack: z.string().optional(),
   componentStack: z.string().optional(),
   timestamp: z.string(),
   userAgent: z.string().optional(),
   url: z.string().url().optional(),
   userId: z.string().optional(),
   sessionId: z.string().optional(),
   additionalContext: z.record(z.string(), z.unknown()).optional(),
});

type ErrorReport = z.infer<typeof ErrorReportSchema>;

async function handlePOST(request: NextRequest) {
   const body = await request.json();

   // Validate error report data
   const validationResult = ErrorReportSchema.safeParse(body);

   if (!validationResult.success) {
      throw ErrorHandler.createValidationError(validationResult.error, {
         endpoint: '/api/errors/report',
      });
   }

   const errorReport: ErrorReport = validationResult.data;

   try {
      // Log the client-side error
      await logClientError(errorReport, request);

      // In production, you would send this to your monitoring service
      if (process.env.NODE_ENV === 'production') {
         await sendToMonitoringService(errorReport);
      }

      return createSuccessResponse(
         {
            reported: true,
            errorId: errorReport.errorId || generateErrorId(),
         },
         'Error report received successfully'
      );
   } catch (error) {
      throw await ErrorHandler.handleError(error, {
         endpoint: '/api/errors/report',
         originalError: errorReport,
      });
   }
}

/**
 * Log client-side error with structured format
 */
async function logClientError(
   errorReport: ErrorReport,
   request: NextRequest
): Promise<void> {
   const clientIP = getClientIP(request);

   const logEntry = {
      type: 'CLIENT_ERROR',
      severity: 'MEDIUM',
      timestamp: errorReport.timestamp,
      message: errorReport.message,
      stack: errorReport.stack,
      componentStack: errorReport.componentStack,
      context: {
         userAgent: errorReport.userAgent,
         url: errorReport.url,
         clientIP,
         userId: errorReport.userId,
         sessionId: errorReport.sessionId,
         ...errorReport.additionalContext,
      },
      errorId: errorReport.errorId,
   };

   // Log to console with appropriate level
   console.error('[CLIENT_ERROR]', logEntry);

   // In a production environment, you might want to:
   // 1. Store in database for analysis
   // 2. Send to logging service (DataDog, CloudWatch, etc.)
   // 3. Alert on critical errors
   // 4. Aggregate for error reporting dashboard
}

/**
 * Send error to external monitoring service
 */
async function sendToMonitoringService(
   errorReport: ErrorReport
): Promise<void> {
   // Example integrations:

   // Sentry
   // await Sentry.captureException(new Error(errorReport.message), {
   //   tags: { source: 'client' },
   //   extra: errorReport,
   // });

   // DataDog
   // await datadogClient.increment('client.errors', 1, {
   //   error_type: 'javascript',
   //   url: errorReport.url,
   // });

   // Custom webhook
   // await fetch(process.env.ERROR_WEBHOOK_URL, {
   //   method: 'POST',
   //   headers: { 'Content-Type': 'application/json' },
   //   body: JSON.stringify(errorReport),
   // });

   console.info(
      'Error report would be sent to monitoring service in production'
   );
}

/**
 * Get client IP address
 */
function getClientIP(request: NextRequest): string {
   const forwarded = request.headers.get('x-forwarded-for');
   const realIP = request.headers.get('x-real-ip');
   const cfConnectingIP = request.headers.get('cf-connecting-ip');

   if (forwarded) {
      return forwarded.split(',')[0].trim();
   }
   if (realIP) {
      return realIP;
   }
   if (cfConnectingIP) {
      return cfConnectingIP;
   }

   return 'unknown';
}

/**
 * Generate unique error ID
 */
function generateErrorId(): string {
   return `client_err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export const POST = withPOST(handlePOST, {
   validation: {
      body: ErrorReportSchema,
   },
   rateLimit: {
      requests: 50,
      windowMs: 60000, // 50 error reports per minute per IP
   },
   timeout: 10000, // 10 seconds
});
