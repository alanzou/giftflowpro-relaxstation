'use client';

import { Card } from '@/components/ui/card';

interface SalesMetricsProps {
   metrics: {
      totalSales: number;
      totalTransactions: number;
      successfulDeliveries: number;
      failedDeliveries: number;
   };
}

export function SalesMetrics({ metrics }: SalesMetricsProps) {
   const formatCurrency = (amount: number) => {
      return new Intl.NumberFormat('en-US', {
         style: 'currency',
         currency: 'USD',
      }).format(amount);
   };

   const deliverySuccessRate =
      metrics.totalTransactions > 0
         ? (
              (metrics.successfulDeliveries / metrics.totalTransactions) *
              100
           ).toFixed(1)
         : '0';

   return (
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6'>
         <Card className='p-6'>
            <div className='flex items-center justify-between'>
               <div>
                  <p className='text-sm font-medium text-gray-600'>
                     Total Sales
                  </p>
                  <p className='text-2xl font-bold text-gray-900'>
                     {formatCurrency(metrics.totalSales)}
                  </p>
               </div>
               <div className='h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center'>
                  <svg
                     className='h-6 w-6 text-green-600'
                     fill='none'
                     viewBox='0 0 24 24'
                     stroke='currentColor'
                  >
                     <path
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        strokeWidth={2}
                        d='M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1'
                     />
                  </svg>
               </div>
            </div>
         </Card>

         <Card className='p-6'>
            <div className='flex items-center justify-between'>
               <div>
                  <p className='text-sm font-medium text-gray-600'>
                     Total Transactions
                  </p>
                  <p className='text-2xl font-bold text-gray-900'>
                     {metrics.totalTransactions.toLocaleString()}
                  </p>
               </div>
               <div className='h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center'>
                  <svg
                     className='h-6 w-6 text-blue-600'
                     fill='none'
                     viewBox='0 0 24 24'
                     stroke='currentColor'
                  >
                     <path
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        strokeWidth={2}
                        d='M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z'
                     />
                  </svg>
               </div>
            </div>
         </Card>

         <Card className='p-6'>
            <div className='flex items-center justify-between'>
               <div>
                  <p className='text-sm font-medium text-gray-600'>
                     Successful Deliveries
                  </p>
                  <p className='text-2xl font-bold text-gray-900'>
                     {metrics.successfulDeliveries.toLocaleString()}
                  </p>
               </div>
               <div className='h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center'>
                  <svg
                     className='h-6 w-6 text-green-600'
                     fill='none'
                     viewBox='0 0 24 24'
                     stroke='currentColor'
                  >
                     <path
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        strokeWidth={2}
                        d='M5 13l4 4L19 7'
                     />
                  </svg>
               </div>
            </div>
         </Card>

         <Card className='p-6'>
            <div className='flex items-center justify-between'>
               <div>
                  <p className='text-sm font-medium text-gray-600'>
                     Delivery Success Rate
                  </p>
                  <p className='text-2xl font-bold text-gray-900'>
                     {deliverySuccessRate}%
                  </p>
               </div>
               <div className='h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center'>
                  <svg
                     className='h-6 w-6 text-purple-600'
                     fill='none'
                     viewBox='0 0 24 24'
                     stroke='currentColor'
                  >
                     <path
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        strokeWidth={2}
                        d='M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z'
                     />
                  </svg>
               </div>
            </div>
         </Card>
      </div>
   );
}
