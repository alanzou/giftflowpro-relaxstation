'use client';

import {
   CreditCard,
   AlertTriangle,
   ArrowLeft,
   HelpCircle,
   ExternalLink,
   Mail,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
   Card,
   CardContent,
   CardDescription,
   CardHeader,
   CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
   Tooltip,
   TooltipContent,
   TooltipProvider,
   TooltipTrigger,
} from '@/components/ui/tooltip';

interface CheckoutErrorProps {
   searchParams: {
      error?: string;
      message?: string;
      session_id?: string;
   };
}

export default function CheckoutErrorPage({
   searchParams,
}: CheckoutErrorProps) {
   const error = searchParams.error || 'payment_failed';
   const message =
      searchParams.message || 'Your payment could not be processed';
   const sessionId = searchParams.session_id;

   const getErrorDetails = (errorType: string) => {
      switch (errorType) {
         case 'card_declined':
            return {
               title: 'Card Declined',
               description: 'Your payment method was declined',
               suggestions: [
                  'Check that your card details are correct',
                  'Ensure your card has sufficient funds',
                  'Contact your bank to authorize the transaction',
                  'Try a different payment method',
               ],
            };
         case 'expired_card':
            return {
               title: 'Card Expired',
               description: 'The payment method has expired',
               suggestions: [
                  'Check the expiration date on your card',
                  'Use a different payment method',
                  'Contact your bank for a replacement card',
               ],
            };
         case 'insufficient_funds':
            return {
               title: 'Insufficient Funds',
               description: 'Your account does not have enough funds',
               suggestions: [
                  'Check your account balance',
                  'Add funds to your account',
                  'Try a different payment method',
                  'Contact your bank for assistance',
               ],
            };
         case 'processing_error':
            return {
               title: 'Processing Error',
               description: 'There was an error processing your payment',
               suggestions: [
                  'Wait a moment and try again',
                  'Check your internet connection',
                  'Try a different payment method',
                  'Contact support if the issue persists',
               ],
            };
         default:
            return {
               title: 'Payment Failed',
               description: 'Your payment could not be processed',
               suggestions: [
                  'Check that your payment details are correct',
                  'Ensure your card is valid and not expired',
                  'Try a different payment method',
                  'Contact your bank or our support team',
               ],
            };
      }
   };

   const errorDetails = getErrorDetails(error);

   return (
      <TooltipProvider>
         <div className='min-h-screen bg-gradient-to-br from-red-50 to-rose-100 flex items-center justify-center p-4'>
            <Card className='w-full max-w-2xl'>
               <CardHeader className='text-center'>
                  <div className='mx-auto mb-4 w-16 h-16 bg-red-100 rounded-full flex items-center justify-center'>
                     <CreditCard className='w-8 h-8 text-red-600' />
                  </div>
                  <CardTitle className='text-2xl text-red-800'>
                     {errorDetails.title}
                  </CardTitle>
                  <CardDescription className='text-lg'>
                     {errorDetails.description}
                  </CardDescription>
               </CardHeader>

               <CardContent className='space-y-6'>
                  {/* Status Badge */}
                  <div className='flex justify-center'>
                     <Badge variant='destructive'>
                        <AlertTriangle className='w-3 h-3 mr-1' />
                        Payment Failed
                     </Badge>
                  </div>

                  {/* Error Message */}
                  <Alert>
                     <AlertTriangle className='h-4 w-4' />
                     <AlertDescription>
                        <div className='space-y-2'>
                           <p className='font-medium'>Error Details:</p>
                           <p className='text-sm'>{message}</p>
                           {sessionId && (
                              <div className='flex items-center gap-2'>
                                 <span className='text-xs text-gray-500'>
                                    Session ID:
                                 </span>
                                 <code className='bg-gray-100 px-2 py-1 rounded text-xs font-mono'>
                                    {sessionId}
                                 </code>
                              </div>
                           )}
                        </div>
                     </AlertDescription>
                  </Alert>

                  {/* Suggestions */}
                  <div className='bg-red-50 border border-red-200 rounded-lg p-4'>
                     <h3 className='font-semibold text-red-800 mb-3'>
                        What you can try:
                     </h3>
                     <ul className='space-y-1 text-sm text-red-700'>
                        {errorDetails.suggestions.map((suggestion, index) => (
                           <li key={index} className='flex items-start gap-2'>
                              <span className='text-xs mt-1'>•</span>
                              <span>{suggestion}</span>
                           </li>
                        ))}
                     </ul>
                  </div>

                  <Separator />

                  {/* Action Buttons */}
                  <div className='text-center space-y-4'>
                     <h3 className='font-semibold text-gray-800'>
                        Ready to try again?
                     </h3>
                     <p className='text-sm text-gray-600'>
                        Your gift card selection is still available. No charges
                        were made to your account.
                     </p>

                     <div className='flex flex-col sm:flex-row gap-3 justify-center'>
                        <Tooltip>
                           <TooltipTrigger asChild>
                              <Button
                                 className='flex items-center gap-2'
                                 onClick={() => (window.location.href = '/')}
                              >
                                 <CreditCard className='w-4 h-4' />
                                 Try Payment Again
                              </Button>
                           </TooltipTrigger>
                           <TooltipContent>
                              <p>Return to complete your purchase</p>
                           </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                           <TooltipTrigger asChild>
                              <Button
                                 variant='outline'
                                 className='flex items-center gap-2'
                                 onClick={() => window.history.back()}
                              >
                                 <ArrowLeft className='w-4 h-4' />
                                 Go Back
                              </Button>
                           </TooltipTrigger>
                           <TooltipContent>
                              <p>Return to the previous page</p>
                           </TooltipContent>
                        </Tooltip>
                     </div>
                  </div>

                  <Separator />

                  {/* Support Information */}
                  <div className='bg-blue-50 border border-blue-200 rounded-lg p-4'>
                     <h3 className='font-semibold text-blue-800 mb-3 flex items-center gap-2'>
                        <HelpCircle className='w-4 h-4' />
                        Still Having Issues?
                     </h3>
                     <div className='space-y-3 text-sm text-blue-700'>
                        <p>If you continue to experience payment problems:</p>
                        <div className='flex flex-col sm:flex-row gap-2'>
                           <Tooltip>
                              <TooltipTrigger asChild>
                                 <Button
                                    variant='outline'
                                    size='sm'
                                    onClick={() =>
                                       (window.location.href = '/support')
                                    }
                                    className='text-blue-700 border-blue-300 hover:bg-blue-100'
                                 >
                                    <ExternalLink className='w-3 h-3 mr-1' />
                                    Contact Support
                                 </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                 <p>Get help from our support team</p>
                              </TooltipContent>
                           </Tooltip>
                           <Tooltip>
                              <TooltipTrigger asChild>
                                 <Button
                                    variant='outline'
                                    size='sm'
                                    onClick={() => {
                                       const subject =
                                          'Payment Error - Need Assistance';
                                       const body = `I encountered a payment error:\n\nError: ${error}\nMessage: ${message}\nSession ID: ${
                                          sessionId || 'N/A'
                                       }\nTime: ${new Date().toLocaleString()}\n\nPlease help me complete my gift card purchase.`;
                                       window.location.href = `mailto:help@spaxzs.com?subject=${encodeURIComponent(
                                          subject
                                       )}&body=${encodeURIComponent(body)}`;
                                    }}
                                    className='text-blue-700 border-blue-300 hover:bg-blue-100'
                                 >
                                    <Mail className='w-3 h-3 mr-1' />
                                    Email Support
                                 </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                 <p>
                                    Send us an email about this payment issue
                                 </p>
                              </TooltipContent>
                           </Tooltip>
                        </div>
                        <div className='text-xs text-blue-600 mt-2'>
                           <p>
                              <strong>Common causes:</strong> Card declined,
                              expired card, insufficient funds, or temporary
                              bank restrictions.
                           </p>
                        </div>
                     </div>
                  </div>
               </CardContent>
            </Card>
         </div>
      </TooltipProvider>
   );
}
