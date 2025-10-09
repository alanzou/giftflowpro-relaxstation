/* eslint-disable @typescript-eslint/no-unused-vars */

'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from './button';
import {
   Card,
   CardContent,
   CardDescription,
   CardHeader,
   CardTitle,
} from './card';
import { Alert, AlertDescription } from './alert';

interface Props {
   children: ReactNode;
   fallback?: ReactNode;
   onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
   hasError: boolean;
   error?: Error;
   errorId?: string;
}

export class ErrorBoundary extends Component<Props, State> {
   constructor(props: Props) {
      super(props);
      this.state = { hasError: false };
   }

   static getDerivedStateFromError(error: Error): State {
      // Generate error ID for tracking
      const errorId = `err_${Date.now()}_${Math.random()
         .toString(36)
         .substr(2, 9)}`;

      return {
         hasError: true,
         error,
         errorId,
      };
   }

   componentDidCatch(error: Error, errorInfo: ErrorInfo) {
      // Log error details
      console.error('Error Boundary caught an error:', {
         error: error.message,
         stack: error.stack,
         componentStack: errorInfo.componentStack,
         errorId: this.state.errorId,
      });

      // Call custom error handler if provided
      if (this.props.onError) {
         this.props.onError(error, errorInfo);
      }

      // In production, send error to monitoring service
      if (process.env.NODE_ENV === 'production') {
         this.reportError(error, errorInfo);
      }
   }

   private reportError = (error: Error, errorInfo: ErrorInfo) => {
      // Send error to monitoring service (e.g., Sentry, DataDog, etc.)
      // This is where you would integrate with your error tracking service
      try {
         // Example: Send to your error tracking endpoint
         fetch('/api/errors/report', {
            method: 'POST',
            headers: {
               'Content-Type': 'application/json',
            },
            body: JSON.stringify({
               errorId: this.state.errorId,
               message: error.message,
               stack: error.stack,
               componentStack: errorInfo.componentStack,
               timestamp: new Date().toISOString(),
               userAgent: navigator.userAgent,
               url: window.location.href,
            }),
         }).catch((reportError) => {
            console.error('Failed to report error:', reportError);
         });
      } catch (reportError) {
         console.error('Error reporting failed:', reportError);
      }
   };

   private handleRetry = () => {
      this.setState({ hasError: false, error: undefined, errorId: undefined });
   };

   private handleGoHome = () => {
      window.location.href = '/';
   };

   private handleReload = () => {
      window.location.reload();
   };

   render() {
      if (this.state.hasError) {
         // Use custom fallback if provided
         if (this.props.fallback) {
            return this.props.fallback;
         }

         // Default error UI
         return (
            <div className='min-h-screen flex items-center justify-center p-4 bg-gray-50'>
               <Card className='w-full max-w-md'>
                  <CardHeader className='text-center'>
                     <div className='mx-auto mb-4 w-12 h-12 bg-red-100 rounded-full flex items-center justify-center'>
                        <AlertTriangle className='w-6 h-6 text-red-600' />
                     </div>
                     <CardTitle className='text-xl font-semibold text-gray-900'>
                        Something went wrong
                     </CardTitle>
                     <CardDescription>
                        We encountered an unexpected error. Our team has been
                        notified and is working on a fix.
                     </CardDescription>
                  </CardHeader>

                  <CardContent className='space-y-4'>
                     {process.env.NODE_ENV === 'development' &&
                        this.state.error && (
                           <Alert className='border-red-200 bg-red-50'>
                              <AlertDescription className='text-sm text-red-800 font-mono'>
                                 {this.state.error.message}
                              </AlertDescription>
                           </Alert>
                        )}

                     {this.state.errorId && (
                        <div className='text-center'>
                           <p className='text-sm text-gray-600 mb-2'>
                              Error ID for support:
                           </p>
                           <code className='text-xs bg-gray-100 px-2 py-1 rounded font-mono'>
                              {this.state.errorId}
                           </code>
                        </div>
                     )}

                     <div className='flex flex-col sm:flex-row gap-2'>
                        <Button
                           onClick={this.handleRetry}
                           variant='default'
                           className='flex-1'
                        >
                           <RefreshCw className='w-4 h-4 mr-2' />
                           Try Again
                        </Button>

                        <Button
                           onClick={this.handleGoHome}
                           variant='outline'
                           className='flex-1'
                        >
                           <Home className='w-4 h-4 mr-2' />
                           Go Home
                        </Button>
                     </div>

                     <Button
                        onClick={this.handleReload}
                        variant='ghost'
                        className='w-full text-sm'
                     >
                        Reload Page
                     </Button>
                  </CardContent>
               </Card>
            </div>
         );
      }

      return this.props.children;
   }
}

// Hook version for functional components
export function useErrorHandler() {
   return (error: Error, errorInfo?: ErrorInfo) => {
      console.error('Error caught by error handler:', error);

      // In production, report the error
      if (process.env.NODE_ENV === 'production') {
         // Report to error tracking service
         fetch('/api/errors/report', {
            method: 'POST',
            headers: {
               'Content-Type': 'application/json',
            },
            body: JSON.stringify({
               message: error.message,
               stack: error.stack,
               timestamp: new Date().toISOString(),
               userAgent: navigator.userAgent,
               url: window.location.href,
               ...(errorInfo && { componentStack: errorInfo.componentStack }),
            }),
         }).catch((reportError) => {
            console.error('Failed to report error:', reportError);
         });
      }
   };
}

// Simple error fallback component
export function ErrorFallback({
   error,
   resetError,
}: {
   error: Error;
   resetError: () => void;
}) {
   return (
      <div className='text-center p-8'>
         <AlertTriangle className='w-12 h-12 text-red-500 mx-auto mb-4' />
         <h2 className='text-lg font-semibold mb-2'>
            Oops! Something went wrong
         </h2>
         <p className='text-gray-600 mb-4'>
            We encountered an error while loading this section.
         </p>
         <Button onClick={resetError} variant='outline'>
            <RefreshCw className='w-4 h-4 mr-2' />
            Try again
         </Button>
      </div>
   );
}
