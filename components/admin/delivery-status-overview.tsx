'use client';

import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

interface DeliveryStatusOverviewProps {
   successfulDeliveries: number;
   failedDeliveries: number;
}

export function DeliveryStatusOverview({
   successfulDeliveries,
   failedDeliveries,
}: DeliveryStatusOverviewProps) {
   const totalDeliveries = successfulDeliveries + failedDeliveries;
   const successRate =
      totalDeliveries > 0 ? (successfulDeliveries / totalDeliveries) * 100 : 0;
   const failureRate =
      totalDeliveries > 0 ? (failedDeliveries / totalDeliveries) * 100 : 0;

   return (
      <Card className='p-6'>
         <h2 className='text-lg font-semibold mb-4'>
            Delivery Status Overview
         </h2>

         <div className='space-y-6'>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
               <div className='space-y-2'>
                  <div className='flex justify-between items-center'>
                     <span className='text-sm font-medium text-gray-600'>
                        Successful Deliveries
                     </span>
                     <span className='text-sm font-semibold text-green-600'>
                        {successfulDeliveries} ({successRate.toFixed(1)}%)
                     </span>
                  </div>
                  <div className='relative'>
                     <Progress
                        className='h-2 bg-gray-200'
                        value={successRate}
                     />
                     <div
                        className='absolute top-0 left-0 h-2 bg-green-500 rounded-full transition-all duration-300'
                        style={{ width: `${successRate}%` }}
                     />
                  </div>
               </div>

               <div className='space-y-2'>
                  <div className='flex justify-between items-center'>
                     <span className='text-sm font-medium text-gray-600'>
                        Failed Deliveries
                     </span>
                     <span className='text-sm font-semibold text-red-600'>
                        {failedDeliveries} ({failureRate.toFixed(1)}%)
                     </span>
                  </div>
                  <div className='relative'>
                     <Progress
                        className='h-2 bg-gray-200'
                        value={failureRate}
                     />
                     <div
                        className='absolute top-0 left-0 h-2 bg-red-500 rounded-full transition-all duration-300'
                        style={{ width: `${failureRate}%` }}
                     />
                  </div>
               </div>
            </div>

            {totalDeliveries === 0 && (
               <div className='text-center py-8 text-gray-500'>
                  <p>No delivery data available</p>
               </div>
            )}
         </div>
      </Card>
   );
}
