'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { CheckCircle, Mail, MessageSquare, Sparkles } from 'lucide-react';
import {
   Card,
   CardContent,
   CardDescription,
   CardHeader,
   CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface CheckoutSuccessProps {
   searchParams: Promise<{
      session_id?: string;
   }>;
}

function CheckoutSuccessContent() {
   const [showContent, setShowContent] = useState(false);
   // Prevent hydration mismatches by rendering sparkles only on client
   const [mounted, setMounted] = useState(false);

   useEffect(() => {
      // Trigger animations after component mounts
      setTimeout(() => setShowContent(true), 100);
      setMounted(true);
   }, []);

   return (
      <TooltipProvider>
         <div className='min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-100 flex items-center justify-center p-4 relative overflow-hidden'>
            {/* Animated background sparkles - render only on client to avoid hydration mismatch */}
            {mounted && (
               <div className='absolute inset-0 overflow-hidden pointer-events-none'>
                  {[...Array(20)].map((_, i) => {
                     // Generate random values once per render after mount
                     const left = `${Math.random() * 100}%`;
                     const top = `${Math.random() * 100}%`;
                     const width = `${Math.random() * 20 + 10}px`;
                     const height = `${Math.random() * 20 + 10}px`;
                     const animationDelay = `${Math.random() * 2}s`;
                     const animationDuration = `${Math.random() * 3 + 2}s`;
                     return (
                        <Sparkles
                           key={i}
                           className='absolute text-green-300 opacity-30 animate-pulse'
                           style={{
                              left,
                              top,
                              width,
                              height,
                              animationDelay,
                              animationDuration,
                           }}
                        />
                     );
                  })}
               </div>
            )}

            <Card
               className='w-full max-w-2xl relative z-10 shadow-2xl transition-all duration-700 ease-out'
               style={{
                  opacity: showContent ? 1 : 0,
                  transform: showContent ? 'scale(1)' : 'scale(0.9)',
               }}
            >
               <CardHeader className='text-center pb-6'>
                  {/* Animated checkmark icon */}
                  <div
                     className='mx-auto mb-6 w-20 h-20 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-lg transition-all duration-500'
                     style={{
                        transform: showContent
                           ? 'scale(1) rotate(0deg)'
                           : 'scale(0) rotate(-180deg)',
                     }}
                  >
                     <CheckCircle className='w-10 h-10 text-white animate-pulse' />
                  </div>

                  <CardTitle
                     className='text-3xl font-bold bg-gradient-to-r from-green-700 to-emerald-600 bg-clip-text text-transparent transition-all duration-700'
                     style={{
                        opacity: showContent ? 1 : 0,
                        transform: showContent
                           ? 'translateY(0)'
                           : 'translateY(20px)',
                     }}
                  >
                     Payment Successful!
                  </CardTitle>
                  <CardDescription
                     className='text-lg text-gray-600 mt-2 transition-all duration-700 delay-100'
                     style={{
                        opacity: showContent ? 1 : 0,
                        transform: showContent
                           ? 'translateY(0)'
                           : 'translateY(20px)',
                     }}
                  >
                     Your payment has been processed successfully.
                  </CardDescription>
               </CardHeader>

               <CardContent className='space-y-6'>
                  {/* Order Status */}
                  <div
                     className='flex flex-wrap items-center justify-center gap-3 transition-all duration-700 delay-200'
                     style={{
                        opacity: showContent ? 1 : 0,
                        transform: showContent
                           ? 'translateY(0)'
                           : 'translateY(20px)',
                     }}
                  >
                     <Badge
                        variant='secondary'
                        className='bg-green-100 text-green-800 border-green-200 px-4 py-2 text-sm hover:bg-green-200 transition-colors'
                     >
                        <CheckCircle className='w-4 h-4 mr-2' />
                        Order Confirmed
                     </Badge>
                     <Badge
                        variant='secondary'
                        className='bg-green-100 text-green-800 border-green-200 px-4 py-2 text-sm hover:bg-green-200 transition-colors'
                     >
                        <CheckCircle className='w-4 h-4 mr-2' />
                        Delivery Processed
                     </Badge>
                  </div>

                  {/* Confirmation Information */}
                  <div
                     className='bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-6 shadow-sm transition-all duration-700 delay-300'
                     style={{
                        opacity: showContent ? 1 : 0,
                        transform: showContent
                           ? 'translateY(0)'
                           : 'translateY(20px)',
                     }}
                  >
                     <h3 className='font-semibold text-green-800 mb-4 flex items-center gap-2 text-lg'>
                        <Mail className='w-5 h-5' />
                        Confirmation Details
                     </h3>
                     <div className='space-y-3 text-sm text-green-700'>
                        <div className='flex items-center gap-3 p-3 bg-white/60 rounded-lg'>
                           <Mail className='w-5 h-5 flex-shrink-0' />
                           <span className='flex-1'>
                              Confirmation email has been sent
                           </span>
                           <Badge
                              variant='outline'
                              className='text-xs border-green-300 text-green-700 bg-green-50'
                           >
                              Primary
                           </Badge>
                        </div>
                        <div className='flex items-center gap-3 p-3 bg-white/60 rounded-lg'>
                           <MessageSquare className='w-5 h-5 flex-shrink-0' />
                           <span className='flex-1'>
                              SMS notification sent (if phone number provided)
                           </span>
                           <Badge
                              variant='outline'
                              className='text-xs border-green-300 text-green-700 bg-green-50'
                           >
                              Backup
                           </Badge>
                        </div>
                     </div>
                  </div>
               </CardContent>
            </Card>
         </div>
      </TooltipProvider>
   );
}

export default function CheckoutSuccessPage({
   searchParams,
}: CheckoutSuccessProps) {
   const resolvedSearchParams = React.use(searchParams);
   const sessionId = resolvedSearchParams.session_id;

   if (!sessionId) {
      return (
         <TooltipProvider>
            <div className='min-h-screen bg-gradient-to-br from-red-50 to-rose-100 flex items-center justify-center p-4'>
               <Card className='w-full max-w-md shadow-xl'>
                  <CardHeader className='text-center'>
                     <CardTitle className='text-xl text-red-800'>
                        Invalid Session
                     </CardTitle>
                     <CardDescription>
                        No session ID provided. Please try purchasing again.
                     </CardDescription>
                  </CardHeader>
                  <CardContent className='text-center space-y-4'>
                     <Alert className='border-red-200 bg-red-50'>
                        <AlertDescription className='text-red-700'>
                           This page requires a valid session ID from a
                           completed purchase.
                        </AlertDescription>
                     </Alert>
                  </CardContent>
               </Card>
            </div>
         </TooltipProvider>
      );
   }

   return (
      <Suspense
         fallback={
            <div className='min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center'>
               <div className='text-center'>
                  <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-4'></div>
                  <p className='text-green-800'>
                     Loading your order details...
                  </p>
               </div>
            </div>
         }
      >
         <CheckoutSuccessContent />
      </Suspense>
   );
}
