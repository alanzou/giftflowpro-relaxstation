'use client';

import {
   AlertTriangle,
   RefreshCw,
   Home,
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
   Dialog,
   DialogContent,
   DialogDescription,
   DialogHeader,
   DialogTitle,
   DialogTrigger,
} from '@/components/ui/dialog';
import {
   Tooltip,
   TooltipContent,
   TooltipProvider,
   TooltipTrigger,
} from '@/components/ui/tooltip';

export const dynamic = 'force-dynamic';

interface ErrorPageProps {
   searchParams: {
      type?: string;
      message?: string;
      code?: string;
   };
}

export default function ErrorPage({ searchParams }: ErrorPageProps) {
   const errorType = searchParams.type || 'general';
   const errorMessage = searchParams.message || 'An unexpected error occurred';
   const errorCode = searchParams.code;

   const getErrorConfig = (type: string) => {
      switch (type) {
         case 'payment':
            return {
               title: 'Payment Error',
               description: 'There was an issue processing your payment',
               icon: AlertTriangle,
               color: 'red',
               suggestions: [
                  'Check that your card details are correct',
                  'Ensure your card has sufficient funds',
                  'Try a different payment method',
                  'Contact your bank if the issue persists',
               ],
            };
         case 'network':
            return {
               title: 'Connection Error',
               description: 'Unable to connect to our servers',
               icon: RefreshCw,
               color: 'orange',
               suggestions: [
                  'Check your internet connection',
                  'Try refreshing the page',
                  'Wait a moment and try again',
                  'Contact support if the problem continues',
               ],
            };
         case 'validation':
            return {
               title: 'Validation Error',
               description: 'The information provided is invalid',
               icon: AlertTriangle,
               color: 'yellow',
               suggestions: [
                  'Check all required fields are filled',
                  'Verify email address format',
                  'Ensure phone number is valid',
                  'Review gift card amount limits',
               ],
            };
         default:
            return {
               title: 'System Error',
               description: 'An unexpected error occurred',
               icon: AlertTriangle,
               color: 'red',
               suggestions: [
                  'Try refreshing the page',
                  'Clear your browser cache',
                  'Try again in a few minutes',
                  'Contact support if the issue persists',
               ],
            };
      }
   };

   const config = getErrorConfig(errorType);
   const IconComponent = config.icon;

   return (
      <TooltipProvider>
         <div className='min-h-screen bg-gradient-to-br from-red-50 to-rose-100 flex items-center justify-center p-4'>
            <Card className='w-full max-w-2xl'>
               <CardHeader className='text-center'>
                  <div
                     className={`mx-auto mb-4 w-16 h-16 bg-${config.color}-100 rounded-full flex items-center justify-center`}
                  >
                     <IconComponent
                        className={`w-8 h-8 text-${config.color}-600`}
                     />
                  </div>
                  <CardTitle className={`text-2xl text-${config.color}-800`}>
                     {config.title}
                  </CardTitle>
                  <CardDescription className='text-lg'>
                     {config.description}
                  </CardDescription>
               </CardHeader>

               <CardContent className='space-y-6'>
                  {/* Error Details */}
                  <Alert>
                     <AlertTriangle className='h-4 w-4' />
                     <AlertDescription>
                        <div className='space-y-2'>
                           <p className='font-medium'>Error Details:</p>
                           <p className='text-sm'>{errorMessage}</p>
                           {errorCode && (
                              <div className='flex items-center gap-2'>
                                 <span className='text-xs text-gray-500'>
                                    Error Code:
                                 </span>
                                 <Badge variant='outline' className='text-xs'>
                                    {errorCode}
                                 </Badge>
                              </div>
                           )}
                        </div>
                     </AlertDescription>
                  </Alert>

                  {/* Suggestions */}
                  <div
                     className={`bg-${config.color}-50 border border-${config.color}-200 rounded-lg p-4`}
                  >
                     <h3
                        className={`font-semibold text-${config.color}-800 mb-3`}
                     >
                        What you can try:
                     </h3>
                     <ul
                        className={`space-y-1 text-sm text-${config.color}-700`}
                     >
                        {config.suggestions.map((suggestion, index) => (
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
                     <div className='flex flex-col sm:flex-row gap-3 justify-center'>
                        <Tooltip>
                           <TooltipTrigger asChild>
                              <Button
                                 onClick={() => window.location.reload()}
                                 className='flex items-center gap-2'
                              >
                                 <RefreshCw className='w-4 h-4' />
                                 Try Again
                              </Button>
                           </TooltipTrigger>
                           <TooltipContent>
                              <p>Refresh the page and try again</p>
                           </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                           <TooltipTrigger asChild>
                              <Button
                                 variant='outline'
                                 onClick={() => (window.location.href = '/')}
                                 className='flex items-center gap-2'
                              >
                                 <Home className='w-4 h-4' />
                                 Go Home
                              </Button>
                           </TooltipTrigger>
                           <TooltipContent>
                              <p>Return to the home page</p>
                           </TooltipContent>
                        </Tooltip>
                     </div>
                  </div>

                  {/* Support Information */}
                  <div className='bg-blue-50 border border-blue-200 rounded-lg p-4'>
                     <h3 className='font-semibold text-blue-800 mb-3 flex items-center gap-2'>
                        <HelpCircle className='w-4 h-4' />
                        Still Need Help?
                     </h3>
                     <div className='space-y-3 text-sm text-blue-700'>
                        <p>
                           If the problem persists, our support team is here to
                           help:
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
                           <Dialog>
                              <DialogTrigger asChild>
                                 <Button
                                    variant='outline'
                                    size='sm'
                                    className='text-blue-700 border-blue-300 hover:bg-blue-100'
                                 >
                                    <Mail className='w-3 h-3 mr-1' />
                                    Report Error
                                 </Button>
                              </DialogTrigger>
                              <DialogContent>
                                 <DialogHeader>
                                    <DialogTitle>Report This Error</DialogTitle>
                                    <DialogDescription>
                                       Help us improve by reporting this error
                                    </DialogDescription>
                                 </DialogHeader>
                                 <div className='space-y-4'>
                                    <Alert>
                                       <AlertDescription>
                                          <div className='space-y-2'>
                                             <p className='font-medium'>
                                                Error Information:
                                             </p>
                                             <div className='text-sm space-y-1'>
                                                <p>
                                                   <strong>Type:</strong>{' '}
                                                   {errorType}
                                                </p>
                                                <p>
                                                   <strong>Message:</strong>{' '}
                                                   {errorMessage}
                                                </p>
                                                {errorCode && (
                                                   <p>
                                                      <strong>Code:</strong>{' '}
                                                      {errorCode}
                                                   </p>
                                                )}
                                                <p>
                                                   <strong>Time:</strong>{' '}
                                                   {new Date().toLocaleString()}
                                                </p>
                                                <p>
                                                   <strong>Page:</strong>{' '}
                                                   {typeof window !== 'undefined' ? window.location.href : ''}
                                                </p>
                                             </div>
                                          </div>
                                       </AlertDescription>
                                    </Alert>
                                    <Button
                                       onClick={() => {
                                          const subject = `Error Report: ${config.title}`;
                                          const body = `Error Type: ${errorType}\nMessage: ${errorMessage}\nCode: ${
                                             errorCode || 'N/A'
                                          }\nTime: ${new Date().toLocaleString()}\nPage: ${
                                             window.location.href
                                          }`;
                                          window.location.href = `mailto:help@spaxzs.com?subject=${encodeURIComponent(
                                             subject
                                          )}&body=${encodeURIComponent(body)}`;
                                       }}
                                       className='w-full'
                                    >
                                       <Mail className='w-4 h-4 mr-2' />
                                       Send Error Report
                                    </Button>
                                 </div>
                              </DialogContent>
                           </Dialog>
                        </div>
                     </div>
                  </div>
               </CardContent>
            </Card>
         </div>
      </TooltipProvider>
   );
}
