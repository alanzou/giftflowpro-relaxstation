'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { TransactionTable } from './transaction-table';
import { DeliveryStatusOverview } from './delivery-status-overview';
import { TransactionFilters } from './transaction-filters';
import { SalesMetrics } from './sales-metrics';

export interface Transaction {
   id: string;
   giftCardId: string;
   stripePaymentIntentId: string;
   amount: number;
   currency: string;
   status: string;
   createdAt: string;
   giftCard: {
      id: string;
      code: string;
      recipientName: string;
      recipientEmail: string;
      recipientPhone?: string;
      senderName: string;
      status: string;
      deliveryLogs: Array<{
         id: string;
         deliveryType: 'email' | 'sms';
         status: 'pending' | 'sent' | 'failed' | 'retry';
         attemptCount: number;
         errorMessage?: string;
         lastAttemptAt: string;
      }>;
   };
}

export interface FilterOptions {
   status?: string;
   dateFrom?: string;
   dateTo?: string;
   search?: string;
   deliveryStatus?: string;
}

export function AdminDashboard() {
   const [transactions, setTransactions] = useState<Transaction[]>([]);
   const [loading, setLoading] = useState(true);
   const [filters, setFilters] = useState<FilterOptions>({});
   const [metrics, setMetrics] = useState({
      totalSales: 0,
      totalTransactions: 0,
      successfulDeliveries: 0,
      failedDeliveries: 0,
   });

   const fetchTransactions = useCallback(async () => {
      try {
         setLoading(true);
         const params = new URLSearchParams();

         if (filters.status) params.append('status', filters.status);
         if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
         if (filters.dateTo) params.append('dateTo', filters.dateTo);
         if (filters.search) params.append('search', filters.search);
         if (filters.deliveryStatus)
            params.append('deliveryStatus', filters.deliveryStatus);

         const response = await fetch(
            `/api/admin/transactions?${params.toString()}`
         );
         if (!response.ok) throw new Error('Failed to fetch transactions');

         const result = await response.json();
         const data = result.data || result; // Handle both middleware and direct response formats
         setTransactions(data.transactions);
         setMetrics(data.metrics);
      } catch (error) {
         console.error('Error fetching transactions:', error);
      } finally {
         setLoading(false);
      }
   }, [filters]);

   useEffect(() => {
      fetchTransactions();
   }, [fetchTransactions]);

   const handleFilterChange = (newFilters: FilterOptions) => {
      setFilters((prev) => ({ ...prev, ...newFilters }));
   };

   const handleRetryDelivery = async (deliveryId: string) => {
      try {
         const response = await fetch(
            `/api/notifications/retry/${deliveryId}`,
            {
               method: 'POST',
            }
         );

         if (!response.ok) throw new Error('Failed to retry delivery');

         // Refresh transactions to show updated status
         await fetchTransactions();
      } catch (error) {
         console.error('Error retrying delivery:', error);
      }
   };

   return (
      <div className='space-y-6'>
         {/* Sales Metrics */}
         <SalesMetrics metrics={metrics} />

         {/* Delivery Status Overview */}
         <DeliveryStatusOverview
            successfulDeliveries={metrics.successfulDeliveries}
            failedDeliveries={metrics.failedDeliveries}
         />

         {/* Filters */}
         <Card className='p-6'>
            <h2 className='text-lg font-semibold mb-4'>Transaction Filters</h2>
            <TransactionFilters
               filters={filters}
               onFilterChange={handleFilterChange}
            />
         </Card>

         {/* Transaction Table */}
         <Card className='p-6'>
            <h2 className='text-lg font-semibold mb-4'>
               Gift Card Transactions
            </h2>
            <TransactionTable
               transactions={transactions}
               loading={loading}
               onRetryDelivery={handleRetryDelivery}
            />
         </Card>
      </div>
   );
}
