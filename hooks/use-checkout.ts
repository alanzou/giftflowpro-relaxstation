import { useState } from 'react';
import { apiRequest } from '@/lib/utils/form-error-handler';

export interface CheckoutData {
   amount: number;
   recipientName: string;
   recipientEmail?: string;
   recipientPhone?: string;
   senderName: string;
   senderEmail?: string;
   senderPhone?: string;
   sendCopyToSender?: boolean;
   personalMessage?: string;
   inventoryId?: string;
   sendScheduleTime?: string;
}

export interface CheckoutResult {
   success: boolean;
   sessionId?: string;
   url?: string;
   error?: string;
}

interface CheckoutApiResponse {
   success: boolean;
   data: {
      sessionId: string;
      url: string;
   };
   message?: string;
}

export function useCheckout() {
   const [isLoading, setIsLoading] = useState(false);
   const [error, setError] = useState<string | null>(null);

   const createCheckoutSession = async (
      data: CheckoutData
   ): Promise<CheckoutResult> => {
      setIsLoading(true);
      setError(null);

      try {
         console.log('Sending checkout request with data:', data);
         
         // Use the enhanced API request utility with automatic error handling
         const result = await apiRequest<CheckoutApiResponse>('/api/checkout', {
            method: 'POST',
            body: JSON.stringify(data),
         });

         console.log('Checkout API response:', result);

         if (result.success && result.data.url) {
            // Redirect to Stripe Checkout
            window.location.href = result.data.url;
            return {
               success: true,
               sessionId: result.data.sessionId,
               url: result.data.url,
            };
         } else {
            console.error('Invalid response from checkout API:', result);
            throw new Error('Invalid response from checkout API');
         }
      } catch (err) {
         console.error('Checkout error caught in hook:');
         console.error('Error type:', typeof err);
         console.error('Error constructor:', err?.constructor?.name);
         
         // Better error logging for complex objects
         if (err && typeof err === 'object') {
            try {
               console.error('Error object (stringified):', JSON.stringify(err, null, 2));
            } catch (stringifyError) {
               console.error('Error object (could not stringify):', err);
               console.error('Stringify error:', stringifyError);
            }
            
            // Log specific properties if available
            if ('message' in err) {
               console.error('Error message:', err.message);
            }
            if ('error' in err) {
               console.error('Error.error:', err.error);
            }
            if ('success' in err) {
               console.error('Error.success:', err.success);
            }
         } else {
            console.error('Error value:', err);
         }
         
         // Extract meaningful error message
         let errorMessage = 'An unexpected error occurred';
         
         if (err instanceof Error) {
            errorMessage = err.message;
         } else if (err && typeof err === 'object') {
            if ('error' in err && typeof err.error === 'object' && err.error && 'message' in err.error) {
               errorMessage = err.error.message as string;
            } else if ('message' in err && typeof err.message === 'string') {
               errorMessage = err.message;
            }
         }
         
         setError(errorMessage);

         // Re-throw for the form error handler to process
         throw err;
      } finally {
         setIsLoading(false);
      }
   };

   const retryCheckout = (data: CheckoutData) => {
      return createCheckoutSession(data);
   };

   return {
      createCheckoutSession,
      retryCheckout,
      isLoading,
      error,
      clearError: () => setError(null),
   };
}
