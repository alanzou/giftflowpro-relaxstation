'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { WorkflowProgress } from '@/components/ui/workflow-progress';
import { useWorkflow } from '@/contexts/gift-card-workflow-context';
import { ArrowLeft, Lock, Mail, Phone, User, Gift } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useCheckout } from '@/hooks/use-checkout';

const workflowSteps = ['Category', 'Design', 'Information', 'Payment'];

// API response shape for organization endpoint
interface OrgResponse {
  success?: boolean;
  organization?: {
    id: string;
    name: string;
    email?: string | null;
    address?: string | null;
    logo_url?: string | null;
    phone?: string | null;
    sms_phone?: string | null;
  };
  // Some endpoints might return flattened data
  id?: string;
  name?: string;
  error?: string;
}

export default function GiftCardPaymentPage() {
   const { state, dispatch } = useWorkflow();
   const router = useRouter();
   const { createCheckoutSession, isLoading, error } = useCheckout();
   const [validationError, setValidationError] = useState<string | null>(null);
   const [organizationName, setOrganizationName] = useState<string>('Gift Card Service');

   // Redirect if previous steps not completed
   useEffect(() => {
      if (
         !state.selectedCategory ||
         !state.giftCardDesign ||
         !state.recipientInfo ||
         !state.senderInfo
      ) {
         router.push('/gift-card/categories');
      }
   }, [
      state.selectedCategory,
      state.giftCardDesign,
      state.recipientInfo,
      state.senderInfo,
      router,
   ]);

   // Load organization name from the API
   useEffect(() => {
      const controller = new AbortController();
      const loadOrg = async () => {
         try {
            const res = await fetch('/api/organization', { signal: controller.signal });
            if (!res.ok) throw new Error(`Failed to fetch organization: ${res.status}`);
            const data: OrgResponse = await res.json();
            const name = data.organization?.name || data.name || 'Gift Card Service';
            setOrganizationName(name);
         } catch (err) {
            console.warn('Failed to load organization name', err);
         }
      };
      loadOrg();
      return () => controller.abort();
   }, []);

   // Don't render if redirecting
   if (
      !state.selectedCategory ||
      !state.giftCardDesign ||
      !state.recipientInfo ||
      !state.senderInfo
   ) {
      return null;
   }

   const handleBack = () => {
      dispatch({ type: 'SET_STEP', payload: 3 });
      router.push('/gift-card/information');
   };

   const handlePayment = async () => {
      // Clear any previous validation errors
      setValidationError(null);

      // Validate required data before creating checkout session
      if (!state.giftCardDesign || !state.recipientInfo || !state.senderInfo) {
         setValidationError(
            'Please complete all previous steps before proceeding to payment.'
         );
         return;
      }

      // Validate data meets API requirements
      const amount = state.giftCardDesign.amount || 0;
      const recipientName = state.recipientInfo.name?.trim() || '';
      const recipientEmail = state.recipientInfo.email?.trim() || '';
      const senderName = state.senderInfo.name?.trim() || '';

      if (amount < 10 || amount > 500) {
         setValidationError('Gift card amount must be between $10 and $500.');
         return;
      }

      if (!recipientName || !recipientEmail || !senderName) {
         setValidationError(
            'Please ensure all required fields are completed in the previous steps.'
         );
         return;
      }

      const checkoutData = {
         amount,
         recipientName,
         recipientEmail,
         recipientPhone: state.recipientInfo.phone || '',
         senderName,
         senderEmail: state.senderInfo.email || '',
         senderPhone: state.senderInfo.phone || '',
         sendCopyToSender: state.senderInfo.sendCopy || false,
         personalMessage: state.giftCardDesign.message || '',
         inventoryId: state.giftCardDesign.inventoryId,
      };

      console.log('Creating checkout session with data:', checkoutData);

      try {
         await createCheckoutSession(checkoutData);
         // The useCheckout hook will automatically redirect to Stripe Checkout
      } catch (error) {
         console.error('Failed to create checkout session:', error);
         console.error('Error details:', JSON.stringify(error, null, 2));

         // Set a user-friendly error message if the hook error is not set
         if (!error || Object.keys(error).length === 0) {
            setValidationError(
               'An unexpected error occurred. Please try again.'
            );
         }
      }
   };

   const total = state.giftCardDesign?.amount || 0;

   return (
      <div className='min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8'>
         <div className='container mx-auto px-4 max-w-6xl'>
            {/* Header */}
            <div className='text-center mb-8'>
               <h1 className='text-4xl font-bold text-gray-900 mb-2'>
                  {organizationName}
               </h1>
               <p className='text-gray-600'>Gift Card Purchase</p>
            </div>

            {/* Workflow Progress */}
            <WorkflowProgress
               currentStep={state.currentStep}
               steps={workflowSteps}
            />

            {/* Navigation */}
            <div className='flex justify-between items-center mb-8'>
               <Button
                  variant='outline'
                  onClick={handleBack}
                  className='flex items-center gap-2'
                  disabled={isLoading}
               >
                  <ArrowLeft className='w-4 h-4' />
                  Back to Information
               </Button>
               <div className='text-sm text-gray-600'>Step 4 of 4</div>
            </div>

            <div className='max-w-2xl mx-auto space-y-6'>
               {(error || validationError) && (
                  <div className='p-4 bg-red-50 border border-red-200 rounded-lg'>
                     <p className='text-sm text-red-600'>
                        {validationError || error}
                     </p>
                  </div>
               )}

               <Card>
                  <CardHeader>
                     <CardTitle className='flex items-center gap-2'>
                        <Gift className='w-5 h-5' />
                        Order Summary
                     </CardTitle>
                  </CardHeader>
                  <CardContent className='space-y-4'>
                     <div className='space-y-3'>
                        <div className='flex justify-between'>
                           <span className='text-gray-600'>Category:</span>
                           <span className='font-medium'>
                              {state.selectedCategory?.name || 'Not selected'}
                           </span>
                        </div>
                        <div className='flex justify-between'>
                           <span className='text-gray-600'>Amount:</span>
                           <span className='font-medium'>
                              ${state.giftCardDesign?.amount || 0}
                           </span>
                        </div>
                     </div>

                     <Separator />

                     <div className='flex justify-between font-bold text-lg'>
                        <span>Total:</span>
                        <span>${total.toFixed(2)}</span>
                     </div>
                  </CardContent>
               </Card>

               <Card>
                  <CardHeader>
                     <CardTitle>Delivery Information</CardTitle>
                  </CardHeader>
                  <CardContent className='space-y-3'>
                     <div className='flex items-start gap-3'>
                        <User className='w-5 h-5 text-gray-500 mt-0.5' />
                        <div>
                           <p className='font-medium'>
                              {state.recipientInfo?.name || 'Not provided'}
                           </p>
                           <p className='text-sm text-gray-600'>Recipient</p>
                        </div>
                     </div>

                     {/* Display delivery methods */}
                     {state.recipientInfo?.deliveryMethods?.map((method) => (
                        <div key={method} className='flex items-start gap-3'>
                           {method === 'email' ? (
                              <Mail className='w-5 h-5 text-gray-500 mt-0.5' />
                           ) : (
                              <Phone className='w-5 h-5 text-gray-500 mt-0.5' />
                           )}
                           <div>
                              <p className='font-medium'>
                                 {method === 'email'
                                    ? state.recipientInfo?.email ||
                                      'Not provided'
                                    : state.recipientInfo?.phone ||
                                      'Not provided'}
                              </p>
                              <p className='text-sm text-gray-600'>
                                 Delivery via {method.toUpperCase()}
                              </p>
                           </div>
                        </div>
                     ))}

                     {state.giftCardDesign?.message && (
                        <div className='mt-4 p-3 bg-gray-50 rounded-md'>
                           <p className='text-sm font-medium text-gray-700'>
                              Personal Message:
                           </p>
                           <p className='text-sm text-gray-600 italic'>
                              &ldquo;{state.giftCardDesign.message}&rdquo;
                           </p>
                        </div>
                     )}
                  </CardContent>
               </Card>

               <div className='flex items-center gap-2 text-sm text-gray-600'>
                  <Lock className='w-4 h-4' />
                  <span>Your payment information is secure and encrypted</span>
               </div>

               <Button
                  onClick={handlePayment}
                  disabled={isLoading}
                  className='w-full h-12 text-lg'
                  size='lg'
               >
                  {isLoading ? (
                     <>
                        <div className='animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2'></div>
                        Creating Checkout Session...
                     </>
                  ) : (
                     <>Complete Purchase - ${total.toFixed(2)}</>
                  )}
               </Button>
            </div>
         </div>
      </div>
   );
}
