'use client';

import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface CategoryCardProps {
   name: string;
   image: string;
   inventoryCount?: number;
   onClick?: () => void;
   className?: string;
}

export function CategoryCard({
   name,
   image,
   inventoryCount = 0,
   onClick,
   className,
}: CategoryCardProps) {
   return (
      <Card 
         className={cn(
            "group cursor-pointer transition-all duration-300 hover:shadow-md hover:scale-105 border-0 overflow-hidden bg-white max-w-48",
            className
         )}
         onClick={onClick}
      >
         <CardContent className="p-0 relative">
            {/* Category Image Container */}
            <div className="aspect-square relative overflow-hidden rounded-lg">
               <Image
                  src={image}
                  alt={`${name} category`}
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-110"
                  onError={(e) => {
          const target = e.target as HTMLImageElement;
          target.src = '/placeholder-category.svg';
        }}
               />
               
               {/* Gradient Overlay */}
               <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent group-hover:from-black/70 group-hover:via-black/30 transition-all duration-300" />
               
               {/* Hover Effect Overlay */}
               <div className="absolute inset-0 bg-blue-500/0 group-hover:bg-blue-500/10 transition-colors duration-300" />
               
               {/* Category Name */}
               <div className="absolute bottom-0 left-0 right-0 p-2">
                  <h3 className="text-white text-sm font-semibold text-center drop-shadow-lg group-hover:text-blue-100 transition-colors duration-300">
                     {name}
                  </h3>
               </div>

               {/* Inventory Count Badge */}
               {inventoryCount > 0 && (
                  <Badge 
                     variant="secondary" 
                     className="absolute top-1 right-1 bg-white/90 text-gray-800 group-hover:bg-blue-100 group-hover:text-blue-800 transition-colors duration-300 text-xs px-1 py-0"
                  >
                     {inventoryCount}
                  </Badge>
               )}

               {/* Shine Effect */}
               <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                  <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
               </div>
            </div>
         </CardContent>
      </Card>
   );
}