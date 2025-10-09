/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */

/**
 * Form error handling utilities for consistent error display and user experience
 */

import { toast } from 'sonner';

// Error types that can occur in forms
export interface FormError {
   field?: string;
   message: string;
   type?: 'validation' | 'network' | 'server' | 'payment';
}

export interface ApiErrorResponse {
   success: false;
   error: {
      type: string;
      message: string;
      details?: Array<{
         field: string;
         message: string;
      }>;
   };
}

// User-friendly error messages for different error types
const ERROR_MESSAGES = {
   VALIDATION: 'Please check your input and try again.',
   PAYMENT:
      'There was an issue processing your payment. Please try again or use a different payment method.',
   NOTIFICATION:
      'Your gift card was created successfully, but there was an issue sending the notification. Please contact support.',
   DATABASE:
      "We're experiencing technical difficulties. Please try again in a few moments.",
   EXTERNAL_SERVICE:
      'One of our services is temporarily unavailable. Please try again later.',
   AUTHENTICATION: 'Please log in to continue.',
   AUTHORIZATION: "You don't have permission to perform this action.",
   NOT_FOUND: 'The requested resource was not found.',
   RATE_LIMIT: 'Too many requests. Please wait a moment before trying again.',
   INTERNAL: 'An unexpected error occurred. Our team has been notified.',
   NETWORK: 'Network error. Please check your connection and try again.',
   TIMEOUT: 'The request took too long. Please try again.',
};

export class FormErrorHandler {
   /**
    * Handle API response errors and convert to form-friendly format
    */
   static handleApiError(error: unknown): FormError[] {
      // Network/fetch errors
      if (error instanceof TypeError && error.message.includes('fetch')) {
         return [
            {
               message: ERROR_MESSAGES.NETWORK,
               type: 'network',
            },
         ];
      }

      // Response parsing errors
      if (error instanceof SyntaxError) {
         return [
            {
               message: ERROR_MESSAGES.INTERNAL,
               type: 'server',
            },
         ];
      }

      // API error response
      if (this.isApiErrorResponse(error)) {
         const apiError = error as ApiErrorResponse;

         // Handle validation errors with field details
         if (apiError.error.type === 'VALIDATION' && apiError.error.details) {
            return apiError.error.details.map((detail) => ({
               field: detail.field,
               message: detail.message,
               type: 'validation' as const,
            }));
         }

         // Handle other API errors
         const errorType = apiError.error.type as keyof typeof ERROR_MESSAGES;
         return [
            {
               message:
                  ERROR_MESSAGES[errorType] ||
                  apiError.error.message ||
                  ERROR_MESSAGES.INTERNAL,
               type: this.mapErrorTypeToFormType(errorType),
            },
         ];
      }

      // Generic error
      if (error instanceof Error) {
         return [
            {
               message: error.message || ERROR_MESSAGES.INTERNAL,
               type: 'server',
            },
         ];
      }

      // Unknown error
      return [
         {
            message: ERROR_MESSAGES.INTERNAL,
            type: 'server',
         },
      ];
   }

   /**
    * Display form errors using toast notifications
    */
   static displayErrors(errors: FormError[]): void {
      errors.forEach((error) => {
         const message = error.field
            ? `${error.field}: ${error.message}`
            : error.message;

         switch (error.type) {
            case 'validation':
               toast.error(message, {
                  description: 'Please correct the highlighted fields.',
               });
               break;
            case 'payment':
               toast.error('Payment Error', {
                  description: message,
                  action: {
                     label: 'Try Again',
                     onClick: () => window.location.reload(),
                  },
               });
               break;
            case 'network':
               toast.error('Connection Error', {
                  description: message,
                  action: {
                     label: 'Retry',
                     onClick: () => window.location.reload(),
                  },
               });
               break;
            default:
               toast.error('Error', {
                  description: message,
               });
         }
      });
   }

   /**
    * Get field-specific errors for form validation display
    */
   static getFieldErrors(errors: FormError[]): Record<string, string> {
      const fieldErrors: Record<string, string> = {};

      errors.forEach((error) => {
         if (error.field) {
            fieldErrors[error.field] = error.message;
         }
      });

      return fieldErrors;
   }

   /**
    * Get general (non-field-specific) errors
    */
   static getGeneralErrors(errors: FormError[]): FormError[] {
      return errors.filter((error) => !error.field);
   }

   /**
    * Create a validation error for a specific field
    */
   static createFieldError(field: string, message: string): FormError {
      return {
         field,
         message,
         type: 'validation',
      };
   }

   /**
    * Create a general error
    */
   static createGeneralError(
      message: string,
      type: FormError['type'] = 'server'
   ): FormError {
      return {
         message,
         type,
      };
   }

   /**
    * Handle form submission with error handling
    */
   static async handleFormSubmission<T>(
      submitFunction: () => Promise<T>,
      options: {
         onSuccess?: (result: T) => void;
         onError?: (errors: FormError[]) => void;
         showToast?: boolean;
         loadingMessage?: string;
      } = {}
   ): Promise<{ success: boolean; result?: T; errors?: FormError[] }> {
      const { onSuccess, onError, showToast = true, loadingMessage } = options;

      try {
         if (loadingMessage && showToast) {
            toast.loading(loadingMessage);
         }

         const result = await submitFunction();

         if (showToast) {
            toast.dismiss();
            toast.success('Success!');
         }

         if (onSuccess) {
            onSuccess(result);
         }

         return { success: true, result };
      } catch (error) {
         if (showToast) {
            toast.dismiss();
         }

         const errors = this.handleApiError(error);

         if (showToast) {
            this.displayErrors(errors);
         }

         if (onError) {
            onError(errors);
         }

         return { success: false, errors };
      }
   }

   /**
    * Check if error is an API error response
    */
   private static isApiErrorResponse(error: unknown): boolean {
      return (
         typeof error === 'object' &&
         error !== null &&
         'success' in error &&
         (error as any).success === false &&
         'error' in error &&
         typeof (error as any).error === 'object'
      );
   }

   /**
    * Map API error types to form error types
    */
   private static mapErrorTypeToFormType(errorType: string): FormError['type'] {
      switch (errorType) {
         case 'VALIDATION':
            return 'validation';
         case 'PAYMENT':
            return 'payment';
         case 'NETWORK':
         case 'EXTERNAL_SERVICE':
            return 'network';
         default:
            return 'server';
      }
   }
}

/**
 * React hook for form error handling
 */
export function useFormErrorHandler() {
   const handleSubmission = FormErrorHandler.handleFormSubmission.bind(FormErrorHandler);
   const handleApiError = FormErrorHandler.handleApiError.bind(FormErrorHandler);
   const displayErrors = FormErrorHandler.displayErrors.bind(FormErrorHandler);
   const getFieldErrors = FormErrorHandler.getFieldErrors.bind(FormErrorHandler);
   const getGeneralErrors = FormErrorHandler.getGeneralErrors.bind(FormErrorHandler);

   return {
      handleSubmission,
      handleApiError,
      displayErrors,
      getFieldErrors,
      getGeneralErrors,
      createFieldError: FormErrorHandler.createFieldError.bind(FormErrorHandler),
      createGeneralError: FormErrorHandler.createGeneralError.bind(FormErrorHandler),
   };
}

/**
 * Utility to safely parse JSON responses with error handling
 */
export async function safeJsonParse<T>(response: Response): Promise<T> {
   if (!response.ok) {
      let errorData;
      try {
         errorData = await response.json();
      } catch {
         throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      throw errorData;
   }

   try {
      return await response.json();
   } catch (error) {
      throw new Error('Invalid JSON response from server');
   }
}

/**
 * Fetch wrapper with automatic error handling
 */
export async function apiRequest<T>(
   url: string,
   options: RequestInit = {}
): Promise<T> {
   const defaultOptions: RequestInit = {
      headers: {
         'Content-Type': 'application/json',
         ...options.headers,
      },
      ...options,
   };

   try {
      const response = await fetch(url, defaultOptions);
      return await safeJsonParse<T>(response);
   } catch (error) {
      // Re-throw for handling by FormErrorHandler
      throw error;
   }
}
