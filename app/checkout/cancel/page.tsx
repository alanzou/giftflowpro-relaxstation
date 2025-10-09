'use client';

import {
   XCircle,
   ArrowLeft,
   CreditCard,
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

export default function CheckoutCancelPage() {
   return (
      <TooltipProvider>
         <div className='min-h-screen bg-gradient-to-br from-orange-50 to-amber-100 flex items-center justify-center p-4'>
            <Card className='w-full max-w-2xl'>
               <CardHeader className='text-center'>
                  <div className='mx-auto mb-4 w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center'>
                     <XCircle className='w-8 h-8 text-orange-600' />
                  </div>
                  <CardTitle className='text-2xl text-orange-800'>
                     Payment Cancelled
                  </CardTitle>
                  <CardDescription className='text-lg'>
                     Your payment was cancelled and no charges were made.
                  </CardDescription>
               </CardHeader>

               <CardContent className='space-y-6'>
                  {/* Status Badge */}
                  <div className='flex justify-center'>
                     <Badge
                        variant='outline'
                        className='border-orange-200 text-orange-700 bg-orange-50'
                     >
                        <XCircle className='w-3 h-3 mr-1' />
                        Payment Cancelled
                     </Badge>
                  </div>

                  {/* Information Alert */}
                  <Alert>
                     <AlertDescription>
                        <div className='space-y-2'>
                           <h3 className='font-semibold text-orange-800'>
                              What happened?
                           </h3>
                           <p className='text-sm text-orange-700'>
                              You cancelled the payment process or closed the
                              payment window. No charges were made to your
                              payment method.
                           </p>
                        </div>
                     </AlertDescription>
                  </Alert>

                  <Separator />

                  {/* Action Section */}
                  <div className='text-center space-y-4'>
                     <h3 className='font-semibold text-gray-800'>
                        Ready to try again?
                     </h3>
                     <p className='text-sm text-gray-600'>
                        You can return to complete your purchase whenever you&apos;re ready.
                     </p>

                     <div className='flex flex-col sm:flex-row gap-3 justify-center'>
                        <Button
                           className='flex items-center gap-2'
                           onClick={() => (window.location.href = '/')}
                        >
                           <CreditCard className='w-4 h-4' />
                           Complete Purchase
                        </Button>
                        <Button
                           variant='outline'
                           className='flex items-center gap-2'
                           onClick={() => window.history.back()}
                        >
                           <ArrowLeft className='w-4 h-4' />
                           Go Back
                        </Button>
                     </div>
                  </div>

                  <Separator />

                  {/* Support Information */}
                  <div className='bg-blue-50 border border-blue-200 rounded-lg p-4'>
                     <h3 className='font-semibold text-blue-800 mb-3 flex items-center gap-2'>
                        <HelpCircle className='w-4 h-4' />
                        Need Help?
                     </h3>
                     <div className='space-y-3 text-sm text-blue-700'>
                        <p>
                           If you&apos;re experiencing issues with payment or
                           have questions:
                        </p>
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
                                    onClick={() =>
                                       (window.location.href =
                                          'mailto:help@spaxzs.com')
                                    }
                                    className='text-blue-700 border-blue-300 hover:bg-blue-100'
                                 >
                                    <Mail className='w-3 h-3 mr-1' />
                                    Email Us
                                 </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                 <p>
                                    Send us an email at help@spaxzs.com
                                 </p>
                              </TooltipContent>
                           </Tooltip>
                        </div>
                        <div className='text-xs text-blue-600 mt-2'>
                           <p>
                              Common issues: Card declined, expired card,
                              insufficient funds, or browser issues.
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
