'use client';

import {
   Mail,
   MessageSquare,
   HelpCircle,
   ExternalLink,
   Clock,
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
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
   Tooltip,
   TooltipContent,
   TooltipProvider,
   TooltipTrigger,
} from '@/components/ui/tooltip';

export default function SupportPage() {
   return (
      <TooltipProvider>
         <div className='min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8'>
            <div className='container mx-auto px-4 max-w-4xl'>
               <div className='text-center mb-8'>
                  <h1 className='text-3xl font-bold text-gray-900 mb-2'>
                     Customer Support
                  </h1>
                  <p className='text-gray-600'>
                     We&apos;re here to help with your gift card questions and
                     concerns
                  </p>
               </div>

               {/* Contact Methods */}
               <div className='grid grid-cols-1 md:grid-cols-2 gap-6 mb-8'>
                  <Card>
                     <CardHeader>
                        <CardTitle className='flex items-center gap-2'>
                           <Mail className='w-5 h-5 text-blue-600' />
                           Email Support
                        </CardTitle>
                        <CardDescription>
                           Get detailed help via email
                        </CardDescription>
                     </CardHeader>
                     <CardContent className='space-y-4'>
                        <div className='flex items-center gap-2'>
                           <Badge
                              variant='secondary'
                              className='bg-green-100 text-green-800'
                           >
                              <Clock className='w-3 h-3 mr-1' />
                              24-48 hours
                           </Badge>
                           <span className='text-sm text-gray-600'>
                              Response time
                           </span>
                        </div>
                        <Tooltip>
                           <TooltipTrigger asChild>
                              <Button
                                 className='w-full'
                                 onClick={() =>
                                    (window.location.href =
                                       'mailto:help@spaxzs.com?subject=Gift Card Support Request')
                                 }
                              >
                                 <Mail className='w-4 h-4 mr-2' />
                                 Email Us
                              </Button>
                           </TooltipTrigger>
                           <TooltipContent>
                              <p>Opens your email client</p>
                           </TooltipContent>
                        </Tooltip>
                        <p className='text-xs text-gray-500'>
                           help@spaxzs.com
                        </p>
                     </CardContent>
                  </Card>

                  <Card>
                     <CardHeader>
                        <CardTitle className='flex items-center gap-2'>
                           <MessageSquare className='w-5 h-5 text-green-600' />
                           Live Chat
                        </CardTitle>
                        <CardDescription>
                           Get instant help through live chat
                        </CardDescription>
                     </CardHeader>
                     <CardContent className='space-y-4'>
                        <div className='flex items-center gap-2'>
                           <Badge
                              variant='secondary'
                              className='bg-blue-100 text-blue-800'
                           >
                              <Clock className='w-3 h-3 mr-1' />
                              Instant
                           </Badge>
                           <span className='text-sm text-gray-600'>
                              Response time
                           </span>
                        </div>
                        <Tooltip>
                           <TooltipTrigger asChild>
                              <Button
                                 className='w-full'
                                 variant='outline'
                                 onClick={() => {
                                    // This would typically open a chat widget
                                    alert('Live chat feature coming soon!');
                                 }}
                              >
                                 <MessageSquare className='w-4 h-4 mr-2' />
                                 Start Chat
                              </Button>
                           </TooltipTrigger>
                           <TooltipContent>
                              <p>Start a live chat session</p>
                           </TooltipContent>
                        </Tooltip>
                        <p className='text-xs text-gray-500'>
                           Available 9 AM - 6 PM EST
                        </p>
                     </CardContent>
                  </Card>
               </div>

               {/* Common Issues */}
               <Card className='mb-8'>
                  <CardHeader>
                     <CardTitle className='flex items-center gap-2'>
                        <HelpCircle className='w-5 h-5' />
                        Common Issues & Solutions
                     </CardTitle>
                     <CardDescription>
                        Quick answers to frequently asked questions
                     </CardDescription>
                  </CardHeader>
                  <CardContent className='space-y-6'>
                     <div className='space-y-4'>
                        <div className='border-l-4 border-blue-500 pl-4'>
                           <h3 className='font-semibold text-gray-900 mb-2'>
                              I haven&apos;t received my gift card email
                           </h3>
                           <div className='text-sm text-gray-600 space-y-1'>
                              <p>• Check your spam/junk folder</p>
                              <p>
                                 • Verify the email address was entered
                                 correctly
                              </p>
                              <p>• Allow up to 5 minutes for delivery</p>
                              <p>
                                 • Contact support if still not received after
                                 10 minutes
                              </p>
                           </div>
                        </div>

                        <div className='border-l-4 border-green-500 pl-4'>
                           <h3 className='font-semibold text-gray-900 mb-2'>
                              My payment was charged but I didn&apos;t receive a
                              gift card
                           </h3>
                           <div className='text-sm text-gray-600 space-y-1'>
                              <p>
                                 • Check your email confirmation for the order
                                 reference
                              </p>
                              <p>• Use our gift card status checker</p>
                              <p>
                                 • Contact support with your order reference
                                 number
                              </p>
                           </div>
                        </div>

                        <div className='border-l-4 border-orange-500 pl-4'>
                           <h3 className='font-semibold text-gray-900 mb-2'>
                              I need to change the recipient information
                           </h3>
                           <div className='text-sm text-gray-600 space-y-1'>
                              <p>
                                 • Contact support immediately with your order
                                 reference
                              </p>
                              <p>
                                 • Changes may be possible if the gift card
                                 hasn&apos;t been delivered yet
                              </p>
                              <p>
                                 • Include the correct recipient information in
                                 your message
                              </p>
                           </div>
                        </div>

                        <div className='border-l-4 border-red-500 pl-4'>
                           <h3 className='font-semibold text-gray-900 mb-2'>
                              I want to request a refund
                           </h3>
                           <div className='text-sm text-gray-600 space-y-1'>
                              <p>
                                 • Refunds are available within 30 days of
                                 purchase
                              </p>
                              <p>• Gift card must not have been redeemed</p>
                              <p>
                                 • Contact support with your order reference
                                 number
                              </p>
                              <p>
                                 • Refunds typically process within 3-5 business
                                 days
                              </p>
                           </div>
                        </div>
                     </div>
                  </CardContent>
               </Card>

               {/* Quick Actions */}
               <Card className='mb-8'>
                  <CardHeader>
                     <CardTitle>Quick Actions</CardTitle>
                     <CardDescription>
                        Common tasks you can do right now
                     </CardDescription>
                  </CardHeader>
                  <CardContent>
                     <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                        <Tooltip>
                           <TooltipTrigger asChild>
                              <Button
                                 variant='outline'
                                 className='h-auto p-4 flex flex-col items-center gap-2'
                                 onClick={() => (window.location.href = '/')}
                              >
                                 <ExternalLink className='w-6 h-6' />
                                 <div className='text-center'>
                                    <div className='font-medium'>
                                       Return to Home
                                    </div>
                                    <div className='text-xs text-gray-500'>
                                       Go back to main page
                                    </div>
                                 </div>
                              </Button>
                           </TooltipTrigger>
                           <TooltipContent>
                              <p>Return to the main page</p>
                           </TooltipContent>
                        </Tooltip>
                     </div>
                  </CardContent>
               </Card>

               {/* Contact Information */}
               <Alert>
                  <Mail className='h-4 w-4' />
                  <AlertDescription>
                     <div className='space-y-2'>
                        <p className='font-medium'>
                           When contacting support, please include:
                        </p>
                        <ul className='text-sm space-y-1 ml-4'>
                           <li>• Your order reference number (if available)</li>
                           <li>• The email address used for the purchase</li>
                           <li>• A detailed description of the issue</li>
                           <li>• Any error messages you received</li>
                        </ul>
                     </div>
                  </AlertDescription>
               </Alert>
            </div>
         </div>
      </TooltipProvider>
   );
}
