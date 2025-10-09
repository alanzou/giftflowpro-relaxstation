'use client';

import { useState } from 'react';
import { CreditCard, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCheckout, CheckoutData } from '@/hooks/use-checkout';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useFormErrorHandler } from '@/lib/utils/form-error-handler';
import { ErrorBoundary, ErrorFallback } from '@/components/ui/error-boundary';

interface CheckoutButtonProps {
   data: CheckoutData;
   disabled?: boolean;
   className?: string;
}

export function CheckoutButton({
   data,
   disabled = false,
   className,
}: CheckoutButtonProps) {
   const { createCheckoutSession, isLoading, error, clearError } =
      useCheckout();
   const [hasAttempted, setHasAttempted] = useState(false);
   const { handleSubmission } = useFormErrorHandler();

   const handleCheckout = async () => {
      setHasAttempted(true);
      clearError();

      await handleSubmission(
         async () => {
            return await createCheckoutSession(data);
         },
         {
            loadingMessage: 'Creating secure checkout session...',
            onSuccess: () => {
               // Success is handled by the checkout hook (redirect)
            },
            onError: (errors) => {
               console.error('Checkout errors:', errors);
               // Errors are automatically displayed via toast
            },
         }
      );
   };

   const handleRetry = () => {
      handleCheckout();
   };

   return (
      <ErrorBoundary
         fallback={
            <ErrorFallback
               error={new Error('Checkout error')}
               resetError={() => window.location.reload()}
            />
         }
      >
         <div className='space-y-4'>
            {error && hasAttempted && (
               <Alert variant='destructive'>
                  <AlertCircle className='h-4 w-4' />
                  <AlertDescription className='flex items-center justify-between'>
                     <span>{error}</span>
                     <Button
                        variant='outline'
                        size='sm'
                        onClick={handleRetry}
                        disabled={isLoading}
                     >
                        Try Again
                     </Button>
                  </AlertDescription>
               </Alert>
            )}

            <Button
               onClick={handleCheckout}
               disabled={disabled || isLoading}
               className={className}
               size='lg'
            >
               {isLoading ? (
                  <>
                     <Loader2 className='w-4 h-4 animate-spin' />
                     Processing...
                  </>
               ) : (
                  <>
                     <CreditCard className='w-4 h-4' />
                     Complete Purchase
                  </>
               )}
            </Button>

            {isLoading && (
               <p className='text-sm text-muted-foreground text-center'>
                  Redirecting to secure payment...
               </p>
            )}
         </div>
      </ErrorBoundary>
   );
}
