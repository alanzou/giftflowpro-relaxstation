/**
 * Comprehensive error handling utilities for the gift card application
 * Provides centralized error handling, logging, and user-friendly error messages
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import Stripe from 'stripe';

// Error types for categorization
export enum ErrorType {
   VALIDATION = 'VALIDATION',
   PAYMENT = 'PAYMENT',
   NOTIFICATION = 'NOTIFICATION',
   DATABASE = 'DATABASE',
   EXTERNAL_SERVICE = 'EXTERNAL_SERVICE',
   AUTHENTICATION = 'AUTHENTICATION',
   AUTHORIZATION = 'AUTHORIZATION',
   NOT_FOUND = 'NOT_FOUND',
   RATE_LIMIT = 'RATE_LIMIT',
   INTERNAL = 'INTERNAL',
}

// Error severity levels
export enum ErrorSeverity {
   LOW = 'LOW',
   MEDIUM = 'MEDIUM',
   HIGH = 'HIGH',
   CRITICAL = 'CRITICAL',
}

// Custom error class with additional context
export class AppError extends Error {
   public readonly type: ErrorType;
   public readonly severity: ErrorSeverity;
   public readonly statusCode: number;
   public readonly isOperational: boolean;
   public readonly context?: Record<string, any>;
   public readonly timestamp: Date;

   constructor(
      message: string,
      type: ErrorType,
      severity: ErrorSeverity = ErrorSeverity.MEDIUM,
      statusCode: number = 500,
      isOperational: boolean = true,
      context?: Record<string, any>
   ) {
      super(message);
      this.name = 'AppError';
      this.type = type;
      this.severity = severity;
      this.statusCode = statusCode;
      this.isOperational = isOperational;
      this.context = context;
      this.timestamp = new Date();

      Error.captureStackTrace(this, this.constructor);
   }
}

// User-friendly error messages mapping
const USER_FRIENDLY_MESSAGES: Record<ErrorType, string> = {
   [ErrorType.VALIDATION]: 'Please check your input and try again.',
   [ErrorType.PAYMENT]:
      'There was an issue processing your payment. Please try again or use a different payment method.',
   [ErrorType.NOTIFICATION]:
      'Your gift card was created successfully, but there was an issue sending the notification. Please contact support.',
   [ErrorType.DATABASE]:
      "We're experiencing technical difficulties. Please try again in a few moments.",
   [ErrorType.EXTERNAL_SERVICE]:
      'One of our services is temporarily unavailable. Please try again later.',
   [ErrorType.AUTHENTICATION]: 'Please log in to continue.',
   [ErrorType.AUTHORIZATION]:
      "You don't have permission to perform this action.",
   [ErrorType.NOT_FOUND]: 'The requested resource was not found.',
   [ErrorType.RATE_LIMIT]:
      'Too many requests. Please wait a moment before trying again.',
   [ErrorType.INTERNAL]:
      'An unexpected error occurred. Our team has been notified.',
};

// Error logging interface
interface ErrorLogEntry {
   id: string;
   timestamp: Date;
   type: ErrorType;
   severity: ErrorSeverity;
   message: string;
   stack?: string;
   context?: Record<string, any>;
   userAgent?: string;
   ip?: string;
   userId?: string;
   requestId?: string;
}

export class ErrorHandler {
   /**
    * Centralized error processing and logging
    */
   static async handleError(
      error: unknown,
      context?: Record<string, any>
   ): Promise<AppError> {
      const errorId = this.generateErrorId();
      let appError: AppError;

      // Convert different error types to AppError
      if (error instanceof AppError) {
         appError = error;
      } else if (error instanceof ZodError) {
         appError = new AppError(
            'Validation failed',
            ErrorType.VALIDATION,
            ErrorSeverity.LOW,
            400,
            true,
            { validationErrors: error.issues, ...context }
         );
      } else if (this.isStripeError(error)) {
         appError = this.handleStripeError(error, context);
      } else if (error instanceof Error) {
         // Check if it's a known database error
         if (this.isDatabaseError(error)) {
            appError = new AppError(
               'Database operation failed',
               ErrorType.DATABASE,
               ErrorSeverity.HIGH,
               500,
               true,
               { originalMessage: error.message, ...context }
            );
         } else {
            appError = new AppError(
               error.message,
               ErrorType.INTERNAL,
               ErrorSeverity.MEDIUM,
               500,
               true,
               context
            );
         }
      } else {
         appError = new AppError(
            'Unknown error occurred',
            ErrorType.INTERNAL,
            ErrorSeverity.MEDIUM,
            500,
            false,
            { originalError: String(error), ...context }
         );
      }

      // Log the error
      await this.logError(appError, errorId, context);

      return appError;
   }

   /**
    * Create API error response
    */
   static createErrorResponse(
      error: AppError,
      includeStack: boolean = false
   ): NextResponse {
      const response: any = {
         success: false,
         error: {
            type: error.type,
            message: this.getUserFriendlyMessage(error),
            timestamp: error.timestamp.toISOString(),
         },
      };

      // Include validation details for validation errors
      if (
         error.type === ErrorType.VALIDATION &&
         error.context?.validationErrors
      ) {
         response.error.details = error.context.validationErrors.map(
            (err: any) => ({
               field: err.path?.join('.') || 'unknown',
               message: err.message,
            })
         );
      }

      // Include stack trace in development
      if (includeStack && process.env.NODE_ENV === 'development') {
         response.error.stack = error.stack;
         response.error.context = error.context;
      }

      return NextResponse.json(response, { status: error.statusCode });
   }

   /**
    * Handle Stripe-specific errors
    */
   private static handleStripeError(
      error: any,
      context?: Record<string, any>
   ): AppError {
      const stripeError = error as Stripe.errors.StripeError;

      switch (stripeError.type) {
         case 'StripeCardError':
            return new AppError(
               'Your card was declined. Please try a different payment method.',
               ErrorType.PAYMENT,
               ErrorSeverity.LOW,
               400,
               true,
               { stripeCode: stripeError.code, ...context }
            );

         case 'StripeRateLimitError':
            return new AppError(
               'Too many requests to payment processor',
               ErrorType.RATE_LIMIT,
               ErrorSeverity.MEDIUM,
               429,
               true,
               context
            );

         case 'StripeInvalidRequestError':
            return new AppError(
               'Invalid payment request',
               ErrorType.PAYMENT,
               ErrorSeverity.MEDIUM,
               400,
               true,
               { stripeMessage: stripeError.message, ...context }
            );

         case 'StripeAPIError':
         case 'StripeConnectionError':
         case 'StripeAuthenticationError':
            return new AppError(
               'Payment service temporarily unavailable',
               ErrorType.EXTERNAL_SERVICE,
               ErrorSeverity.HIGH,
               503,
               true,
               { stripeType: stripeError.type, ...context }
            );

         default:
            return new AppError(
               'Payment processing failed',
               ErrorType.PAYMENT,
               ErrorSeverity.MEDIUM,
               500,
               true,
               { stripeError: stripeError.message, ...context }
            );
      }
   }

   /**
    * Check if error is a Stripe error
    */
   private static isStripeError(error: unknown): boolean {
      return error instanceof Stripe.errors.StripeError;
   }

   /**
    * Check if error is a database error
    */
   private static isDatabaseError(error: Error): boolean {
      const dbErrorIndicators = [
         'PrismaClientKnownRequestError',
         'PrismaClientUnknownRequestError',
         'PrismaClientRustPanicError',
         'PrismaClientInitializationError',
         'PrismaClientValidationError',
         'connection',
         'timeout',
         'ECONNREFUSED',
         'ETIMEDOUT',
      ];

      return dbErrorIndicators.some(
         (indicator) =>
            error.name.includes(indicator) ||
            error.message.toLowerCase().includes(indicator.toLowerCase())
      );
   }

   /**
    * Get user-friendly error message
    */
   private static getUserFriendlyMessage(error: AppError): string {
      // For validation errors, provide specific message if available
      if (
         error.type === ErrorType.VALIDATION &&
         error.context?.validationErrors
      ) {
         return 'Please check the highlighted fields and try again.';
      }

      return (
         USER_FRIENDLY_MESSAGES[error.type] ||
         USER_FRIENDLY_MESSAGES[ErrorType.INTERNAL]
      );
   }

   /**
    * Log error with structured format
    */
   private static async logError(
      error: AppError,
      errorId: string,
      context?: Record<string, any>
   ): Promise<void> {
      const logEntry: ErrorLogEntry = {
         id: errorId,
         timestamp: error.timestamp,
         type: error.type,
         severity: error.severity,
         message: error.message,
         stack: error.stack,
         context: { ...error.context, ...context },
      };

      // Log to console with appropriate level
      const logMessage = `[${error.severity}] ${error.type}: ${error.message}`;

      switch (error.severity) {
         case ErrorSeverity.CRITICAL:
         case ErrorSeverity.HIGH:
            console.error(logMessage, logEntry);
            break;
         case ErrorSeverity.MEDIUM:
            console.warn(logMessage, logEntry);
            break;
         case ErrorSeverity.LOW:
            console.info(logMessage, logEntry);
            break;
      }

      // In production, you would send this to your logging service
      // Examples: DataDog, Sentry, CloudWatch, etc.
      if (process.env.NODE_ENV === 'production') {
         // await this.sendToLoggingService(logEntry);
      }
   }

   /**
    * Generate unique error ID for tracking
    */
   private static generateErrorId(): string {
      return `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
   }

   /**
    * Create validation error from Zod error
    */
   static createValidationError(
      zodError: ZodError,
      context?: Record<string, any>
   ): AppError {
      return new AppError(
         'Validation failed',
         ErrorType.VALIDATION,
         ErrorSeverity.LOW,
         400,
         true,
         { validationErrors: zodError.issues, ...context }
      );
   }

   /**
    * Create not found error
    */
   static createNotFoundError(
      resource: string,
      context?: Record<string, any>
   ): AppError {
      return new AppError(
         `${resource} not found`,
         ErrorType.NOT_FOUND,
         ErrorSeverity.LOW,
         404,
         true,
         context
      );
   }

   /**
    * Create external service error
    */
   static createExternalServiceError(
      service: string,
      originalError?: Error,
      context?: Record<string, any>
   ): AppError {
      return new AppError(
         `${service} service unavailable`,
         ErrorType.EXTERNAL_SERVICE,
         ErrorSeverity.HIGH,
         503,
         true,
         { service, originalError: originalError?.message, ...context }
      );
   }
}

/**
 * Graceful degradation utility for external services
 */
export class ServiceDegradation {
   private static serviceStatus = new Map<
      string,
      { isHealthy: boolean; lastCheck: Date }
   >();

   /**
    * Execute function with graceful degradation
    */
   static async withGracefulDegradation<T>(
      serviceName: string,
      primaryFunction: () => Promise<T>,
      fallbackFunction?: () => Promise<T>,
      options: {
         timeout?: number;
         retries?: number;
         fallbackOnError?: boolean;
      } = {}
   ): Promise<T> {
      const { timeout = 10000, retries = 2, fallbackOnError = true } = options;

      let lastError: Error | undefined;

      for (let attempt = 1; attempt <= retries; attempt++) {
         try {
            // Set timeout for the operation
            const result = await Promise.race([
               primaryFunction(),
               new Promise<never>((_, reject) =>
                  setTimeout(
                     () => reject(new Error('Operation timeout')),
                     timeout
                  )
               ),
            ]);

            // Mark service as healthy
            this.markServiceHealthy(serviceName);
            return result;
         } catch (error) {
            lastError =
               error instanceof Error ? error : new Error(String(error));

            // Mark service as unhealthy
            this.markServiceUnhealthy(serviceName);

            // Log the attempt
            console.warn(
               `${serviceName} attempt ${attempt}/${retries} failed:`,
               lastError.message
            );

            // If this is the last attempt or we don't want to retry, break
            if (attempt === retries) break;

            // Wait before retry with exponential backoff
            await new Promise((resolve) =>
               setTimeout(resolve, Math.pow(2, attempt) * 1000)
            );
         }
      }

      // If we have a fallback and should use it
      if (fallbackFunction && fallbackOnError) {
         try {
            console.info(`Using fallback for ${serviceName}`);
            return await fallbackFunction();
         } catch (fallbackError) {
            console.error(
               `Fallback for ${serviceName} also failed:`,
               fallbackError
            );
            throw ErrorHandler.createExternalServiceError(
               serviceName,
               lastError,
               {
                  fallbackError:
                     fallbackError instanceof Error
                        ? fallbackError.message
                        : String(fallbackError),
               }
            );
         }
      }

      // No fallback available or fallback disabled
      throw ErrorHandler.createExternalServiceError(serviceName, lastError);
   }

   /**
    * Check if service is healthy
    */
   static isServiceHealthy(serviceName: string): boolean {
      const status = this.serviceStatus.get(serviceName);
      if (!status) return true; // Assume healthy if never checked

      // Consider service unhealthy if last check was more than 5 minutes ago
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
      return status.isHealthy && status.lastCheck > fiveMinutesAgo;
   }

   /**
    * Mark service as healthy
    */
   private static markServiceHealthy(serviceName: string): void {
      this.serviceStatus.set(serviceName, {
         isHealthy: true,
         lastCheck: new Date(),
      });
   }

   /**
    * Mark service as unhealthy
    */
   private static markServiceUnhealthy(serviceName: string): void {
      this.serviceStatus.set(serviceName, {
         isHealthy: false,
         lastCheck: new Date(),
      });
   }

   /**
    * Get service health status
    */
   static getServiceHealth(): Record<
      string,
      { isHealthy: boolean; lastCheck: Date }
   > {
      return Object.fromEntries(this.serviceStatus);
   }
}
