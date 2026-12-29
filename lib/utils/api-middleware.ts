/**
 * API middleware utilities for consistent error handling and request processing
 */

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */

import { createHash, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
   ErrorHandler,
   AppError,
   ErrorType,
   ErrorSeverity,
} from './error-handler';
import { z } from 'zod';

// Request context interface
export interface RequestContext {
   requestId: string;
   timestamp: Date;
   userAgent?: string;
   ip?: string;
   method: string;
   url: string;
}

// API handler function type
export type ApiHandler = (
   request: NextRequest,
   context: RequestContext,
   params?: any
) => Promise<NextResponse>;

// Middleware options
export interface MiddlewareOptions {
   /** Requires HTTP Basic sign-in with ADMIN_PASSWORD. Any username works. */
   requireAuth?: boolean;
   rateLimit?: {
      requests: number;
      windowMs: number;
   };
   validation?: {
      body?: z.ZodSchema;
      query?: z.ZodSchema;
   };
   timeout?: number;
}

// Rate limiting store (in production, use Redis or similar)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

/**
 * Main API middleware wrapper
 */
export function withApiMiddleware(
   handler: ApiHandler,
   options: MiddlewareOptions = {}
) {
   return async (request: NextRequest, params?: any): Promise<NextResponse> => {
      const requestId = generateRequestId();
      const context: RequestContext = {
         requestId,
         timestamp: new Date(),
         userAgent: request.headers.get('user-agent') || undefined,
         ip: getClientIP(request),
         method: request.method,
         url: request.url,
      };

      try {
         // Log incoming request
         console.info(
            `[${context.requestId}] ${context.method} ${context.url}`,
            {
               userAgent: context.userAgent,
               ip: context.ip,
            }
         );

         // Apply rate limiting if configured
         if (options.rateLimit) {
            await applyRateLimit(context, options.rateLimit);
         }

         if (options.requireAuth && !isAdmin(request)) {
            return new NextResponse('Sign in required', {
               status: 401,
               headers: { 'WWW-Authenticate': 'Basic realm="Gift card admin", charset="UTF-8"' },
            });
         }

         // Apply request validation if configured
         if (options.validation) {
            await validateRequest(request, options.validation);
         }

         // Set timeout if configured
         const timeoutMs = options.timeout || 30000; // Default 30 seconds
         const timeoutPromise = new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('Request timeout')), timeoutMs)
         );

         // Execute handler with timeout
         const result = await Promise.race([
            handler(request, context, params),
            timeoutPromise,
         ]);

         // Log successful response
         console.info(`[${context.requestId}] Response sent successfully`);

         return result;
      } catch (error) {
         // Handle and log error
         const appError = await ErrorHandler.handleError(error, {
            requestId: context.requestId,
            method: context.method,
            url: context.url,
            userAgent: context.userAgent,
            ip: context.ip,
         });

         // Create error response
         const includeStack = process.env.NODE_ENV === 'development';
         return ErrorHandler.createErrorResponse(appError, includeStack);
      }
   };
}

/**
 * Specific middleware for different HTTP methods
 */
export const withGET = (handler: ApiHandler, options?: MiddlewareOptions) =>
   withApiMiddleware(handler, { ...options });

export const withPOST = (handler: ApiHandler, options?: MiddlewareOptions) =>
   withApiMiddleware(handler, { ...options });

export const withPUT = (handler: ApiHandler, options?: MiddlewareOptions) =>
   withApiMiddleware(handler, { ...options });

export const withDELETE = (handler: ApiHandler, options?: MiddlewareOptions) =>
   withApiMiddleware(handler, { ...options });

function isAdmin(request: NextRequest): boolean {
   const password = process.env.ADMIN_PASSWORD;
   if (!password) {
      console.error('ADMIN_PASSWORD is not configured, so admin access is refused');
      return false;
   }
   const [scheme, encoded] = (request.headers.get('authorization') ?? '').split(' ');
   if (scheme.toLowerCase() !== 'basic' || !encoded) return false;
   const credentials = Buffer.from(encoded, 'base64').toString('utf8');
   const separator = credentials.indexOf(':');
   if (separator < 0) return false;
   const digest = (value: string) => createHash('sha256').update(value).digest();
   return timingSafeEqual(digest(credentials.slice(separator + 1)), digest(password));
}

/**
 * Apply rate limiting
 */
async function applyRateLimit(
   context: RequestContext,
   rateLimit: { requests: number; windowMs: number }
): Promise<void> {
   const key = context.ip || 'unknown';
   const now = Date.now();
   const windowStart = now - rateLimit.windowMs;

   // Clean up old entries
   for (const [k, v] of rateLimitStore.entries()) {
      if (v.resetTime < now) {
         rateLimitStore.delete(k);
      }
   }

   // Get or create rate limit entry
   let entry = rateLimitStore.get(key);
   if (!entry || entry.resetTime < now) {
      entry = { count: 0, resetTime: now + rateLimit.windowMs };
      rateLimitStore.set(key, entry);
   }

   // Check if limit exceeded
   if (entry.count >= rateLimit.requests) {
      throw new AppError(
         'Rate limit exceeded',
         ErrorType.RATE_LIMIT,
         ErrorSeverity.LOW,
         429,
         true,
         {
            limit: rateLimit.requests,
            windowMs: rateLimit.windowMs,
            resetTime: entry.resetTime,
         }
      );
   }

   // Increment counter
   entry.count++;
}

/**
 * Validate request data
 */
async function validateRequest(
   request: NextRequest,
   validation: { body?: z.ZodSchema; query?: z.ZodSchema }
): Promise<void> {
   // Validate request body
   if (
      validation.body &&
      (request.method === 'POST' || request.method === 'PUT')
   ) {
      try {
         const body = await request.json();
         validation.body.parse(body);
      } catch (error) {
         if (error instanceof z.ZodError) {
            throw ErrorHandler.createValidationError(error, { source: 'body' });
         }
         throw new AppError(
            'Invalid request body format',
            ErrorType.VALIDATION,
            ErrorSeverity.LOW,
            400,
            true,
            { source: 'body' }
         );
      }
   }

   // Validate query parameters
   if (validation.query) {
      try {
         const url = new URL(request.url);
         const queryParams = Object.fromEntries(url.searchParams.entries());
         validation.query.parse(queryParams);
      } catch (error) {
         if (error instanceof z.ZodError) {
            throw ErrorHandler.createValidationError(error, {
               source: 'query',
            });
         }
         throw new AppError(
            'Invalid query parameters',
            ErrorType.VALIDATION,
            ErrorSeverity.LOW,
            400,
            true,
            { source: 'query' }
         );
      }
   }
}

/**
 * Get client IP address
 */
function getClientIP(request: NextRequest): string {
   // Check various headers for the real IP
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
 * Generate unique request ID
 */
function generateRequestId(): string {
   return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Success response helper
 */
export function createSuccessResponse<T>(
   data: T,
   message?: string,
   statusCode: number = 200
): NextResponse {
   return NextResponse.json(
      {
         success: true,
         data,
         message,
         timestamp: new Date().toISOString(),
      },
      { status: statusCode }
   );
}

/**
 * Paginated response helper
 */
export function createPaginatedResponse<T>(
   data: T[],
   pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
   },
   message?: string
): NextResponse {
   return NextResponse.json(
      {
         success: true,
         data,
         pagination,
         message,
         timestamp: new Date().toISOString(),
      },
      { status: 200 }
   );
}

/**
 * Health check middleware
 */
export function createHealthCheckHandler(
   serviceName: string,
   healthChecks: Array<() => Promise<boolean>> = []
) {
   return withGET(async (request, context) => {
      const results: Record<string, boolean> = {};
      let allHealthy = true;

      // Run health checks
      for (let i = 0; i < healthChecks.length; i++) {
         try {
            results[`check_${i + 1}`] = await healthChecks[i]();
         } catch (error) {
            results[`check_${i + 1}`] = false;
            allHealthy = false;
         }
      }

      const response = {
         service: serviceName,
         status: allHealthy ? 'healthy' : 'unhealthy',
         timestamp: new Date().toISOString(),
         checks: results,
      };

      return NextResponse.json(response, {
         status: allHealthy ? 200 : 503,
      });
   });
}
