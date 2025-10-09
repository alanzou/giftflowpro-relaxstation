import { notFound } from 'next/navigation';
import Link from 'next/link';
import prisma from '@/lib/db';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Image from 'next/image';

interface CategoryDetailPageProps {
  params: Promise<{ categoryId: string }>;
}

async function getCategoryWithInventory(categoryId: string) {
  try {
    const category = await prisma.gift_card_category.findUnique({
      where: { id: categoryId },
      include: {
        inventory: {
          orderBy: { sort_order: 'asc' }
        }
      }
    });

    return category;
  } catch (error) {
    console.error('Error fetching category:', error);
    return null;
  }
}

export default async function CategoryDetailPage({ params }: CategoryDetailPageProps) {
  const { categoryId } = await params;
  const category = await getCategoryWithInventory(categoryId);

  if (!category) {
    notFound();
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">{category.name}</h1>
        <div className="w-full h-64 relative rounded-lg overflow-hidden mb-6">
          <Image
            src={category.category_image}
            alt={category.name}
            fill
            className="object-cover"
          />
        </div>
      </div>

      <div className="mb-8">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6">Available Gift Card Designs</h2>
        
        {category.inventory.length === 0 ? (
          <p className="text-gray-600">No gift card designs available for this category.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {category.inventory.map((item) => (
              <Card key={item.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <CardTitle className="text-lg">{item.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="aspect-video relative rounded-md overflow-hidden mb-4">
                    <Image
                      src={item.image_url || '/placeholder-category.svg'}
                      alt={item.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex justify-between items-center text-sm text-gray-600">
                    <span className="capitalize">Theme: {item.theme}</span>
                    <span>Order: {item.sort_order}</span>
                  </div>
                  <div className="mt-4">
                    <button className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors">
                      Select This Design
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8">
        <Link 
          href="/gift-card/categories" 
          className="inline-flex items-center text-blue-600 hover:text-blue-800"
        >
          ← Back to Categories
        </Link>
      </div>
    </div>
  );
}