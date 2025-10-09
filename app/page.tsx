'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';

export default function Home() {
   const router = useRouter();

   useEffect(() => {
      const timer = setTimeout(() => {
         router.push('/gift-card/categories');
      }, 100);

      return () => clearTimeout(timer);
   }, [router]);

   return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
         <Loader2 className='h-8 w-8 animate-spin text-gray-600' />
      </div>
   );
}
