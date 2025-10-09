'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CategoryCard } from '@/components/ui/category-card';
import { WorkflowProgress } from '@/components/ui/workflow-progress';
import { useWorkflow, Category } from '@/contexts/gift-card-workflow-context';
import { Loader2 } from 'lucide-react';

interface ApiResponse {
   success: boolean;
   data: Category[];
}

interface OrgResponse {
   success: boolean;
   data: {
      id: string;
      name: string;
      email?: string;
      address?: string;
      logo_url?: string;
      phone?: string;
      sms_phone?: string;
   };
}

const workflowSteps = ['Category', 'Design', 'Information', 'Payment'];

export default function CategoriesPage() {
   const [categories, setCategories] = useState<Category[]>([]);
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState<string | null>(null);
   const [organizationName, setOrganizationName] = useState<string>('');
   const { state, dispatch } = useWorkflow();
   const router = useRouter();

   useEffect(() => {
      const fetchData = async () => {
         try {
            const [categoriesRes, orgRes] = await Promise.all([
               fetch('/api/categories'),
               fetch('/api/organization'),
            ]);

            const categoriesResult: ApiResponse = await categoriesRes.json();
            const orgResult: OrgResponse = await orgRes.json();

            if (categoriesResult.success) {
               setCategories(categoriesResult.data);
            } else {
               setError('Failed to fetch categories');
            }

            if (orgResult?.success && orgResult.data?.name) {
               setOrganizationName(orgResult.data.name);
            }
         } catch (err) {
            setError('Error loading categories');
            console.error('Error fetching categories:', err);
         } finally {
            setLoading(false);
         }
      };

      fetchData();
   }, []);

   const handleCategorySelect = (category: Category) => {
      dispatch({ type: 'SET_CATEGORY', payload: category });
      dispatch({ type: 'SET_STEP', payload: 2 });
      router.push('/gift-card/design');
   };

   if (loading) {
      return (
         <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
            <div className="flex items-center gap-2">
               <Loader2 className="w-6 h-6 animate-spin" />
               <span>Loading categories...</span>
            </div>
         </div>
      );
   }

   if (error) {
      return (
         <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
            <div className="text-red-600 text-center">
               <p className="text-lg font-semibold">Error</p>
               <p>{error}</p>
            </div>
         </div>
      );
   }

   return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
         <div className="container mx-auto px-4 max-w-6xl">
            {/* Header */}
            <div className="text-center mb-8">
               <h1 className="text-4xl font-bold text-gray-900 mb-2">
                  {organizationName || 'Gift Card Service'}
               </h1>
               <p className="text-gray-600">Gift Card Purchase</p>
            </div>

            {/* Workflow Progress */}
            <WorkflowProgress currentStep={state.currentStep} steps={workflowSteps} />

            {/* Navigation */}
            <div className="flex justify-end items-center mb-8">
               <div className="text-sm text-gray-600">
                  Step 1 of 4
               </div>
            </div>

            {/* Gift Card Section */}
            <div className="mb-8">
               <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                  Select a Category
               </h2>
               <p className="text-gray-600 mb-6">
                  Choose the type of gift card you&apos;d like to purchase
               </p>

               {/* Categories Grid */}
               <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {categories.map((category) => (
                     <CategoryCard
                        key={category.id}
                        name={category.name}
                        image={category.category_image}
                        inventoryCount={category.inventory_count}
                        onClick={() => handleCategorySelect(category)}
                        className={state.selectedCategory?.id === category.id ? 'ring-2 ring-blue-500' : ''}
                     />
                  ))}
               </div>

               {/* Empty State */}
               {categories.length === 0 && (
                  <div className="text-center py-12">
                     <p className="text-gray-500 text-lg">
                        No categories available at the moment.
                     </p>
                  </div>
               )}
            </div>
         </div>
      </div>
   );
}