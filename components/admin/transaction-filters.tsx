'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
   Select,
   SelectContent,
   SelectItem,
   SelectTrigger,
   SelectValue,
} from '@/components/ui/select';
import { FilterOptions } from './admin-dashboard';

interface TransactionFiltersProps {
   filters: FilterOptions;
   onFilterChange: (filters: FilterOptions) => void;
}

export function TransactionFilters({
   filters,
   onFilterChange,
}: TransactionFiltersProps) {
   const [localFilters, setLocalFilters] = useState<FilterOptions>(filters);

   const handleApplyFilters = () => {
      onFilterChange(localFilters);
   };

   const handleClearFilters = () => {
      const clearedFilters = {};
      setLocalFilters(clearedFilters);
      onFilterChange(clearedFilters);
   };

   const updateFilter = (key: keyof FilterOptions, value: string) => {
      setLocalFilters((prev) => ({
         ...prev,
         [key]: value || undefined,
      }));
   };

   return (
      <div className='space-y-4'>
         <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4'>
            {/* Search */}
            <div className='space-y-2'>
               <label className='text-sm font-medium text-gray-700'>
                  Search
               </label>
               <Input
                  placeholder='Gift card code, email, name...'
                  value={localFilters.search || ''}
                  onChange={(e) => updateFilter('search', e.target.value)}
               />
            </div>

            {/* Transaction Status */}
            <div className='space-y-2'>
               <label className='text-sm font-medium text-gray-700'>
                  Transaction Status
               </label>
               <Select
                  value={localFilters.status || 'all'}
                  onValueChange={(value) => updateFilter('status', value === 'all' ? '' : value)}
               >
                  <SelectTrigger>
                     <SelectValue placeholder='All statuses' />
                  </SelectTrigger>
                  <SelectContent>
                     <SelectItem value='all'>All statuses</SelectItem>
                     <SelectItem value='pending'>Pending</SelectItem>
                     <SelectItem value='succeeded'>Succeeded</SelectItem>
                     <SelectItem value='failed'>Failed</SelectItem>
                  </SelectContent>
               </Select>
            </div>

            {/* Delivery Status */}
            <div className='space-y-2'>
               <label className='text-sm font-medium text-gray-700'>
                  Delivery Status
               </label>
               <Select
                  value={localFilters.deliveryStatus || 'all'}
                  onValueChange={(value) =>
                     updateFilter('deliveryStatus', value === 'all' ? '' : value)
                  }
               >
                  <SelectTrigger>
                     <SelectValue placeholder='All delivery statuses' />
                  </SelectTrigger>
                  <SelectContent>
                     <SelectItem value='all'>All delivery statuses</SelectItem>
                     <SelectItem value='sent'>Sent</SelectItem>
                     <SelectItem value='failed'>Failed</SelectItem>
                     <SelectItem value='pending'>Pending</SelectItem>
                     <SelectItem value='retry'>Retry</SelectItem>
                  </SelectContent>
               </Select>
            </div>

            {/* Date Range */}
            <div className='space-y-2'>
               <label className='text-sm font-medium text-gray-700'>
                  Date From
               </label>
               <Input
                  type='date'
                  value={localFilters.dateFrom || ''}
                  onChange={(e) => updateFilter('dateFrom', e.target.value)}
               />
            </div>
         </div>

         <div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
            <div className='space-y-2'>
               <label className='text-sm font-medium text-gray-700'>
                  Date To
               </label>
               <Input
                  type='date'
                  value={localFilters.dateTo || ''}
                  onChange={(e) => updateFilter('dateTo', e.target.value)}
               />
            </div>
         </div>

         <div className='flex gap-2'>
            <Button onClick={handleApplyFilters}>Apply Filters</Button>
            <Button variant='outline' onClick={handleClearFilters}>
               Clear Filters
            </Button>
         </div>
      </div>
   );
}
