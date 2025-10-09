'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from '@/components/ui/table';
import * as Dialog from '@radix-ui/react-dialog';
import * as Tooltip from '@radix-ui/react-tooltip';
import { Transaction } from './admin-dashboard';

interface TransactionTableProps {
   transactions: Transaction[];
   loading: boolean;
   onRetryDelivery: (deliveryId: string) => Promise<void>;
}

export function TransactionTable({
   transactions,
   loading,
   onRetryDelivery,
}: TransactionTableProps) {
   const [selectedTransaction, setSelectedTransaction] =
      useState<Transaction | null>(null);
   const [retryingDeliveries, setRetryingDeliveries] = useState<Set<string>>(
      new Set()
   );

   const formatCurrency = (amount: number) => {
      return new Intl.NumberFormat('en-US', {
         style: 'currency',
         currency: 'USD',
      }).format(amount);
   };

   const formatDate = (dateString: string) => {
      return new Date(dateString).toLocaleDateString('en-US', {
         year: 'numeric',
         month: 'short',
         day: 'numeric',
         hour: '2-digit',
         minute: '2-digit',
      });
   };

   const getStatusBadgeVariant = (status: string) => {
      switch (status.toLowerCase()) {
         case 'succeeded':
         case 'sent':
            return 'default';
         case 'pending':
         case 'retry':
            return 'secondary';
         case 'failed':
            return 'destructive';
         default:
            return 'outline';
      }
   };

   const handleRetryDelivery = async (deliveryId: string) => {
      setRetryingDeliveries((prev) => new Set(prev).add(deliveryId));
      try {
         await onRetryDelivery(deliveryId);
      } finally {
         setRetryingDeliveries((prev) => {
            const newSet = new Set(prev);
            newSet.delete(deliveryId);
            return newSet;
         });
      }
   };

   const getDeliveryStatus = (
      deliveryLogs: Transaction['giftCard']['deliveryLogs']
   ) => {
      if (deliveryLogs.length === 0) return 'No delivery attempts';

      const emailLog = deliveryLogs.find((log) => log.deliveryType === 'email');
      const smsLog = deliveryLogs.find((log) => log.deliveryType === 'sms');

      const statuses = [];
      if (emailLog) statuses.push(`Email: ${emailLog.status}`);
      if (smsLog) statuses.push(`SMS: ${smsLog.status}`);

      return statuses.join(', ');
   };

   if (loading) {
      return (
         <div className='flex items-center justify-center py-8'>
            <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900'></div>
         </div>
      );
   }

   if (transactions.length === 0) {
      return (
         <div className='text-center py-8 text-gray-500'>
            <p>No transactions found</p>
         </div>
      );
   }

   return (
      <Tooltip.Provider>
         <Table>
            <TableHeader>
               <TableRow>
                  <TableHead>Gift Card</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Delivery Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Actions</TableHead>
               </TableRow>
            </TableHeader>
            <TableBody>
               {transactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                     <TableCell>
                        <div className='text-sm font-medium text-gray-900'>
                           {transaction.giftCard.code}
                        </div>
                        <div className='text-sm text-gray-500'>
                           {transaction.giftCard.senderName}
                        </div>
                     </TableCell>
                     <TableCell>
                        <div className='text-sm font-medium text-gray-900'>
                           {transaction.giftCard.recipientName}
                        </div>
                        <div className='text-sm text-gray-500'>
                           {transaction.giftCard.recipientEmail}
                        </div>
                     </TableCell>
                     <TableCell className='text-sm text-gray-900'>
                        {formatCurrency(transaction.amount)}
                     </TableCell>
                     <TableCell>
                        <Badge
                           variant={getStatusBadgeVariant(transaction.status)}
                        >
                           {transaction.status}
                        </Badge>
                     </TableCell>
                     <TableCell className='text-sm text-gray-500'>
                        {getDeliveryStatus(transaction.giftCard.deliveryLogs)}
                     </TableCell>
                     <TableCell className='text-sm text-gray-500'>
                        {formatDate(transaction.createdAt)}
                     </TableCell>
                     <TableCell className='text-sm font-medium space-x-2'>
                        <Button
                           variant='outline'
                           size='sm'
                           onClick={() => setSelectedTransaction(transaction)}
                        >
                           View Details
                        </Button>

                        {transaction.giftCard.deliveryLogs.some(
                           (log) => log.status === 'failed'
                        ) && (
                           <Tooltip.Root>
                              <Tooltip.Trigger asChild>
                                 <Button
                                    variant='outline'
                                    size='sm'
                                    onClick={() => {
                                       const failedLog =
                                          transaction.giftCard.deliveryLogs.find(
                                             (log) => log.status === 'failed'
                                          );
                                       if (failedLog) {
                                          handleRetryDelivery(failedLog.id);
                                       }
                                    }}
                                    disabled={retryingDeliveries.has(
                                       transaction.giftCard.deliveryLogs.find(
                                          (log) => log.status === 'failed'
                                       )?.id || ''
                                    )}
                                 >
                                    {retryingDeliveries.has(
                                       transaction.giftCard.deliveryLogs.find(
                                          (log) => log.status === 'failed'
                                       )?.id || ''
                                    )
                                       ? 'Retrying...'
                                       : 'Retry Delivery'}
                                 </Button>
                              </Tooltip.Trigger>
                              <Tooltip.Portal>
                                 <Tooltip.Content
                                    className='bg-gray-900 text-white px-2 py-1 rounded text-sm'
                                    sideOffset={5}
                                 >
                                    Retry failed delivery attempt
                                    <Tooltip.Arrow className='fill-gray-900' />
                                 </Tooltip.Content>
                              </Tooltip.Portal>
                           </Tooltip.Root>
                        )}
                     </TableCell>
                  </TableRow>
               ))}
            </TableBody>
         </Table>

         {/* Transaction Details Dialog */}
         <Dialog.Root
            open={selectedTransaction !== null}
            onOpenChange={(open) => !open && setSelectedTransaction(null)}
         >
            <Dialog.Portal>
               <Dialog.Overlay className='bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50' />
               <Dialog.Content className='data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border border-gray-200 bg-white p-6 shadow-lg duration-200 sm:rounded-lg'>
                  <div className='flex flex-col space-y-1.5 text-center sm:text-left'>
                     <Dialog.Title className='text-lg font-semibold leading-none tracking-tight'>
                        Transaction Details
                     </Dialog.Title>
                  </div>

                  {selectedTransaction && (
                     <div className='space-y-4'>
                        <div className='grid grid-cols-2 gap-4'>
                           <div>
                              <label className='text-sm font-medium text-gray-500'>
                                 Gift Card Code
                              </label>
                              <p className='text-sm font-mono'>
                                 {selectedTransaction.giftCard.code}
                              </p>
                           </div>
                           <div>
                              <label className='text-sm font-medium text-gray-500'>
                                 Amount
                              </label>
                              <p className='text-sm'>
                                 {formatCurrency(selectedTransaction.amount)}
                              </p>
                           </div>
                        </div>

                        <div className='grid grid-cols-2 gap-4'>
                           <div>
                              <label className='text-sm font-medium text-gray-500'>
                                 Sender
                              </label>
                              <p className='text-sm'>
                                 {selectedTransaction.giftCard.senderName}
                              </p>
                           </div>
                           <div>
                              <label className='text-sm font-medium text-gray-500'>
                                 Recipient
                              </label>
                              <p className='text-sm'>
                                 {selectedTransaction.giftCard.recipientName}
                              </p>
                           </div>
                        </div>

                        <div>
                           <label className='text-sm font-medium text-gray-500'>
                              Recipient Email
                           </label>
                           <p className='text-sm'>
                              {selectedTransaction.giftCard.recipientEmail}
                           </p>
                        </div>

                        {selectedTransaction.giftCard.recipientPhone && (
                           <div>
                              <label className='text-sm font-medium text-gray-500'>
                                 Recipient Phone
                              </label>
                              <p className='text-sm'>
                                 {selectedTransaction.giftCard.recipientPhone}
                              </p>
                           </div>
                        )}

                        <div>
                           <label className='text-sm font-medium text-gray-500'>
                              Delivery Logs
                           </label>
                           <div className='space-y-2 mt-2'>
                              {selectedTransaction.giftCard.deliveryLogs.map(
                                 (log) => (
                                    <div
                                       key={log.id}
                                       className='border rounded p-3 text-sm'
                                    >
                                       <div className='flex justify-between items-center mb-1'>
                                          <span className='font-medium capitalize'>
                                             {log.deliveryType}
                                          </span>
                                          <Badge
                                             variant={getStatusBadgeVariant(
                                                log.status
                                             )}
                                          >
                                             {log.status}
                                          </Badge>
                                       </div>
                                       <p className='text-gray-600'>
                                          Attempts: {log.attemptCount} | Last:{' '}
                                          {formatDate(log.lastAttemptAt)}
                                       </p>
                                       {log.errorMessage && (
                                          <p className='text-red-600 text-xs mt-1'>
                                             {log.errorMessage}
                                          </p>
                                       )}
                                    </div>
                                 )
                              )}
                           </div>
                        </div>
                     </div>
                  )}

                  <div className='flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2'>
                     <Dialog.Close asChild>
                        <Button variant='outline'>Close</Button>
                     </Dialog.Close>
                  </div>
               </Dialog.Content>
            </Dialog.Portal>
         </Dialog.Root>
      </Tooltip.Provider>
   );
}
