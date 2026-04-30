'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { WorkflowProgress } from '@/components/ui/workflow-progress';
import {
   useWorkflow,
   RecipientInfo,
   SenderInfo,
} from '@/contexts/gift-card-workflow-context';
import { ArrowLeft, ArrowRight, Mail, Phone, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

const workflowSteps = ['Category', 'Design', 'Information', 'Payment'];

export default function GiftCardInformationPage() {
   const { state, dispatch } = useWorkflow();
   const router = useRouter();
   const [organizationName, setOrganizationName] = useState<string>('');

   // Recipient Information
   const [recipientName, setRecipientName] = useState(
      state.recipientInfo?.name || ''
   );
   const [recipientEmail, setRecipientEmail] = useState(
      state.recipientInfo?.email || ''
   );
   const [recipientPhone, setRecipientPhone] = useState(
      state.recipientInfo?.phone || ''
   );
   const [deliveryMethods, setDeliveryMethods] = useState<('email' | 'sms')[]>(
      state.recipientInfo?.deliveryMethods || ['sms']
   );

   const [deliveryDate, setDeliveryDate] = useState(
      state.recipientInfo?.deliveryDate || ''
   );
   const [sendNow, setSendNow] = useState(!state.recipientInfo?.deliveryDate);

   // Sender Information
   const [senderName, setSenderName] = useState(state.senderInfo?.name || '');
   const [senderEmail, setSenderEmail] = useState(
      state.senderInfo?.email || ''
   );
   const [senderPhone, setSenderPhone] = useState(
      state.senderInfo?.phone || ''
   );

   // Redirect if previous steps not completed
   useEffect(() => {
      if (!state.selectedCategory || !state.giftCardDesign) {
         router.push('/gift-card/categories');
      }
   }, [state.selectedCategory, state.giftCardDesign, router]);

   // Fetch organization name
   useEffect(() => {
      const fetchOrg = async () => {
         try {
            const res = await fetch('/api/organization');
            const data = await res.json();
            if (data?.success && data?.data?.name) {
               setOrganizationName(data.data.name);
            }
         } catch (e) {
            console.error('Error fetching organization:', e);
         }
      };
      fetchOrg();
   }, []);

   // Don't render if redirecting
   if (!state.selectedCategory || !state.giftCardDesign) {
      return null;
   }

   // Helper function to toggle delivery methods
   const toggleDeliveryMethod = (method: 'email' | 'sms') => {
      setDeliveryMethods((prev) => {
         if (prev.includes(method)) {
            // Remove the method if it's already selected (but keep at least one)
            const newMethods = prev.filter((m) => m !== method);
            return newMethods.length > 0 ? newMethods : prev;
         } else {
            // Add the method if it's not selected
            return [...prev, method];
         }
      });
   };

   const handleNext = () => {
      if (!isValid) return;

      const recipientInfo: RecipientInfo = {
         name: recipientName.trim(),
         email: recipientEmail.trim(),
         phone: recipientPhone.trim(),
         deliveryMethods,
         deliveryDate: sendNow ? undefined : deliveryDate,
      };

      const senderInfo: SenderInfo = {
         name: senderName.trim(),
         email: senderEmail.trim(),
         phone: senderPhone.trim(),
         sendCopy: false,
      };

      dispatch({ type: 'SET_RECIPIENT_INFO', payload: recipientInfo });
      dispatch({ type: 'SET_SENDER_INFO', payload: senderInfo });
      dispatch({ type: 'SET_STEP', payload: 4 });
      router.push('/gift-card/payment');
   };

   const handleBack = () => {
      dispatch({ type: 'SET_STEP', payload: 2 });
      router.push('/gift-card/design');
   };

   // Validation
   const isValidUsPhone = (phone: string) => {
      const p = phone.trim();
      return /^\d{10}$/.test(p);
   };

   const isValidEmail = (email: string) => {
      const e = email.trim();
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
   };

   const isRecipientValid =
      recipientName.trim() &&
      deliveryMethods.length > 0 &&
      // Email is optional even when selected
      (deliveryMethods.includes('sms') ? isValidUsPhone(recipientPhone) : true) &&
      (deliveryMethods.includes('email') ? (recipientEmail ? isValidEmail(recipientEmail) : true) : true);

   // Sender email is optional; only sender name is required
   const isSenderValid = !!senderName.trim() && (senderPhone ? isValidUsPhone(senderPhone) : true) && (senderEmail ? isValidEmail(senderEmail) : true);
   const isValid = isRecipientValid && isSenderValid;

   return (
      <div className='min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8'>
         <div className='container mx-auto px-4 max-w-4xl'>
            {/* Header */}
            <div className='text-center mb-8'>
               <h1 className='text-4xl font-bold text-gray-900 mb-2'>
                  {organizationName || 'Gift Card Service'}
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
               >
                  <ArrowLeft className='w-4 h-4' />
                  Back to Design
               </Button>
               <div className='text-sm text-gray-600'>Step 3 of 4</div>
            </div>

            {/* Summary */}
            <div className='mb-8 p-4 bg-white rounded-lg shadow-sm border'>
               <div>
                  <p className='text-sm text-gray-600'>Gift Card Summary:</p>
                  <p className='font-semibold text-gray-900'>
                     {state.selectedCategory.name} - $
                     {state.giftCardDesign.amount}
                  </p>
               </div>
            </div>

            <div className='grid grid-cols-1 lg:grid-cols-2 gap-8'>
               {/* Recipient Information */}
               <Card>
                  <CardHeader>
                     <CardTitle className='flex items-center gap-2'>
                        <User className='w-5 h-5' />
                        Recipient Information
                     </CardTitle>
                  </CardHeader>
                  <CardContent className='space-y-4'>
                     <div>
                        <Label htmlFor='recipient-name'>Name *</Label>
                        <Input
                           id='recipient-name'
                           value={recipientName}
                           onChange={(e) => setRecipientName(e.target.value)}
                           placeholder="Enter recipient's name"
                           required
                        />
                     </div>

                     <div>
                        <Label className='text-sm font-medium mb-3 block'>
                           Delivery Method * (Select one or both)
                        </Label>
                        <div className='space-y-3'>
                           {/* Show SMS first */}
                           <div className='flex items-center space-x-2'>
                              <Checkbox
                                 id='delivery-sms'
                                 checked={deliveryMethods.includes('sms')}
                                 onCheckedChange={() =>
                                    toggleDeliveryMethod('sms')
                                 }
                              />
                              <Label
                                 htmlFor='delivery-sms'
                                 className='flex items-center gap-2'
                              >
                                 <Phone className='w-4 h-4' />
                                 SMS
                              </Label>
                           </div>
                           <div className='flex items-center space-x-2'>
                              <Checkbox
                                 id='delivery-email'
                                 checked={deliveryMethods.includes('email')}
                                 onCheckedChange={() =>
                                    toggleDeliveryMethod('email')
                                 }
                              />
                              <Label
                                 htmlFor='delivery-email'
                                 className='flex items-center gap-2'
                              >
                                 <Mail className='w-4 h-4' />
                                 Email
                              </Label>
                           </div>
                        </div>
                     </div>

                     {deliveryMethods.includes('sms') && (
                        <div>
                           <Label htmlFor='recipient-phone'>
                              Phone Number *
                           </Label>
                           <Input
                              id='recipient-phone'
                              type='tel'
                              inputMode='numeric'
                              pattern='[0-9]*'
                              value={recipientPhone}
                              onChange={(e) =>
                                 setRecipientPhone(e.target.value.replace(/\D/g, ''))
                              }
                              placeholder='5551234567'
                              required
                           />
                           {recipientPhone && !isValidUsPhone(recipientPhone) && (
                              <p className='text-sm text-red-500 mt-1'>Please enter a valid 10-digit US phone number.</p>
                           )}
                        </div>
                     )}

                     {deliveryMethods.includes('email') && (
                        <div>
                           <Label htmlFor='recipient-email'>
                              Email Address (Optional)
                           </Label>
                           <Input
                              id='recipient-email'
                              type='email'
                              value={recipientEmail}
                              onChange={(e) =>
                                 setRecipientEmail(e.target.value)
                              }
                              placeholder='recipient@example.com'
                           />
                           {recipientEmail && !isValidEmail(recipientEmail) && (
                              <p className='text-sm text-red-500 mt-1'>Please enter a valid email address.</p>
                           )}
                        </div>
                     )}
                  </CardContent>
               </Card>

               {/* Sender Information */}
               <Card>
                  <CardHeader>
                     <CardTitle className='flex items-center gap-2'>
                        <User className='w-5 h-5' />
                        Your Information
                     </CardTitle>
                  </CardHeader>
                  <CardContent className='space-y-4'>
                     <div>
                        <Label htmlFor='sender-name'>Name *</Label>
                        <Input
                           id='sender-name'
                           value={senderName}
                           onChange={(e) => setSenderName(e.target.value)}
                           placeholder='Enter your name'
                           required
                        />
                     </div>

                     <div>
                        <Label htmlFor='sender-email'>Email Address (Optional)</Label>
                        <Input
                           id='sender-email'
                           type='email'
                           value={senderEmail}
                           onChange={(e) => setSenderEmail(e.target.value)}
                           placeholder='your@example.com'
                        />
                        {senderEmail && !isValidEmail(senderEmail) && (
                           <p className='text-sm text-red-500 mt-1'>Please enter a valid email address.</p>
                        )}
                     </div>

                     <div>
                        <Label htmlFor='sender-phone'>
                           Phone Number (Optional)
                        </Label>
                        <Input
                           id='sender-phone'
                           type='tel'
                           inputMode='numeric'
                           pattern='[0-9]*'
                           value={senderPhone}
                           onChange={(e) =>
                              setSenderPhone(e.target.value.replace(/\D/g, ''))
                           }
                           placeholder='5551234567'
                        />
                        {senderPhone && !isValidUsPhone(senderPhone) && (
                           <p className='text-sm text-red-500 mt-1'>Please enter a valid 10-digit US phone number.</p>
                        )}
                     </div>
                  </CardContent>
               </Card>
            </div>

            <Card className='mt-8'>
               <CardHeader>
                  <CardTitle>Send Schedule</CardTitle>
               </CardHeader>
               <CardContent className='space-y-4'>
                  <div>
                     <Label className='text-sm font-medium mb-3 block'>
                        Send On:
                     </Label>
                     <div className='space-y-3'>
                        <RadioGroup
                           value={sendNow ? 'now' : 'date'}
                           onValueChange={(v) => setSendNow(v === 'now')}
                           className='flex flex-col gap-3'
                        >
                           <div className='flex items-center space-x-2'>
                              <RadioGroupItem id='send-now' value='now' />
                              <Label htmlFor='send-now'>Send Now</Label>
                           </div>
                           <div className='flex items-center space-x-2'>
                              <RadioGroupItem id='send-date' value='date' />
                              <Label htmlFor='send-date'>Send Date</Label>
                           </div>
                        </RadioGroup>
                        {!sendNow && (
                           <div>
                              <Label htmlFor='send-schedule'>
                                 Select Date
                              </Label>
                              <Input
                                 id='send-schedule'
                                 type='date'
                                 value={deliveryDate}
                                 onChange={(e) => setDeliveryDate(e.target.value)}
                              />
                           </div>
                        )}
                     </div>
                  </div>
               </CardContent>
            </Card>

            {/* Personal Message Preview */}
            {state.giftCardDesign.message && (
               <Card className='mt-8'>
                  <CardHeader>
                     <CardTitle>Personal Message</CardTitle>
                  </CardHeader>
                  <CardContent>
                     <p className='text-gray-700 italic'>
                        &ldquo;{state.giftCardDesign.message}&rdquo;
                     </p>
                  </CardContent>
               </Card>
            )}

            {/* Continue Button */}
            <div className='flex justify-end mt-8'>
               <Button
                  onClick={handleNext}
                  disabled={!isValid}
                  className='flex items-center gap-2 px-8'
               >
                  Continue to Payment
                  <ArrowRight className='w-4 h-4' />
               </Button>
            </div>
         </div>
      </div>
   );
}
