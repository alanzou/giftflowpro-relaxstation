import { PrismaClient } from '../lib/generated/prisma';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Create massage spa gift card categories
  const categories = [
    {
      name: "Relaxation & Wellness",
      category_image: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=400&h=400&fit=crop",
      sort_order: 1,
    },
    {
      name: "Couples Massage",
      category_image: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop",
      sort_order: 2,
    },
    {
      name: "Deep Tissue & Therapeutic",
      category_image: "https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=400&h=400&fit=crop",
      sort_order: 3,
    },
    {
      name: "Hot Stone & Specialty",
      category_image: "https://images.unsplash.com/photo-1515377905703-c4788e51af15?w=400&h=400&fit=crop",
      sort_order: 4,
    },
    {
      name: "Holiday & Special Occasions",
      category_image: "https://images.unsplash.com/photo-1518199266791-5375a83190b7?w=400&h=400&fit=crop",
      sort_order: 5,
    },
    {
      name: "Corporate & Group Packages",
      category_image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop",
      sort_order: 6,
    },
  ];

  console.log('Creating categories...');
  const createdCategories = [];
  
  for (const category of categories) {
    const created = await prisma.gift_card_category.upsert({
      where: { name: category.name },
      update: {},
      create: category,
    });
    createdCategories.push(created);
    console.log(`✅ Created category: ${created.name} (${created.id})`);
  }

  // Create inventory for each category
  console.log('Creating inventory...');
  
  // Define specific inventory items for each category
  const inventoryByCategory = {
    "Relaxation & Wellness": [
      {
        name: "Zen Garden Relaxation",
        image_url: "/images/gift-card-nature.svg",
        theme: "zen",
        sort_order: 1,
      },
      {
        name: "Tranquil Spa Escape",
        image_url: "/images/gift-card-classic.svg",
        theme: "classic",
        sort_order: 2,
      },
      {
        name: "Peaceful Moments",
        image_url: "/images/gift-card-modern.svg",
        theme: "modern",
        sort_order: 3,
      },
    ],
    "Couples Massage": [
      {
        name: "Romantic Retreat",
        image_url: "/images/gift-card-luxury.svg",
        theme: "romantic",
        sort_order: 1,
      },
      {
        name: "Together Time",
        image_url: "/images/gift-card-classic.svg",
        theme: "elegant",
        sort_order: 2,
      },
    ],
    "Deep Tissue & Therapeutic": [
      {
        name: "Therapeutic Relief",
        image_url: "/images/gift-card-modern.svg",
        theme: "professional",
        sort_order: 1,
      },
      {
        name: "Muscle Recovery",
        image_url: "/images/gift-card-classic.svg",
        theme: "therapeutic",
        sort_order: 2,
      },
    ],
    "Hot Stone & Specialty": [
      {
        name: "Hot Stone Harmony",
        image_url: "/images/gift-card-nature.svg",
        theme: "earthy",
        sort_order: 1,
      },
      {
        name: "Specialty Treatment",
        image_url: "/images/gift-card-luxury.svg",
        theme: "premium",
        sort_order: 2,
      },
    ],
    "Holiday & Special Occasions": [
      {
        name: "Holiday Celebration",
        image_url: "/images/gift-card-luxury.svg",
        theme: "festive",
        sort_order: 1,
      },
      {
        name: "Special Day Treat",
        image_url: "/images/gift-card-classic.svg",
        theme: "celebration",
        sort_order: 2,
      },
    ],
    "Corporate & Group Packages": [
      {
        name: "Team Wellness",
        image_url: "/images/gift-card-modern.svg",
        theme: "corporate",
        sort_order: 1,
      },
      {
        name: "Group Relaxation",
        image_url: "/images/gift-card-classic.svg",
        theme: "professional",
        sort_order: 2,
      },
    ],
  };

  for (const category of createdCategories) {
    const inventoryItems = inventoryByCategory[category.name as keyof typeof inventoryByCategory] || [];
    
    for (const item of inventoryItems) {
      const inventoryData = {
        category_id: category.id,
        name: item.name,
        image_url: item.image_url,
        theme: item.theme,
        sort_order: item.sort_order,
      };

      const created = await prisma.gift_card_inventory.create({
        data: inventoryData,
      });
      console.log(`✅ Created inventory: ${created.name} (${created.id})`);
    }
  }

  console.log('🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });