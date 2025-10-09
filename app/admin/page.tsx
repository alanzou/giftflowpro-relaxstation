import { AdminDashboard } from '@/components/admin/admin-dashboard';

/**
 * Admin Dashboard Page
 *
 * Features implemented:
 * - View gift card transactions and delivery status using Radix UI Table and Dialog components
 * - Search and filter transactions by status, date range, and delivery status using Radix UI Select and Input components
 * - Manual retry functionality for failed deliveries using Radix UI Button and Tooltip components
 * - Sales metrics dashboard showing total sales, transactions, and delivery success rates using Radix UI Card and Progress components
 * - Real-time delivery status overview with progress indicators
 *
 * Requirements covered: 4.1, 4.2, 4.3, 4.4, 4.5
 */
export default function AdminPage() {
   return (
      <div className='min-h-screen bg-gray-50'>
         <div className='container mx-auto px-4 py-8'>
            <div className='mb-8'>
               <h1 className='text-3xl font-bold text-gray-900'>
                  Admin Dashboard
               </h1>
               <p className='text-gray-600 mt-2'>
                  Monitor gift card transactions and delivery status
               </p>
            </div>
            <AdminDashboard />
         </div>
      </div>
   );
}
