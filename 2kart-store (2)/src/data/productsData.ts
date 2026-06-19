import { PART1 } from './part1';
import { PART2 } from './part2';
import { PART3 } from './part3';
import { PART4 } from './part4';

export interface Product {
  id: string;
  name: string;
  price: number;
  image_file: string;
  imageUrl: string;
  category: string;
  description: string;
  stock: number;
  mrp?: number;
  images?: string[];
}

export const CATEGORIES = [
  "All",
  "Baby Products",
  "Bag",
  "Bathroom Accessories",
  "Beauty",
  "Car And Bike Accessories",
  "Clock",
  "Computer Accessories",
  "Electronics",
  "Fashion",
  "Garden & Outdoor",
  "Hardware Products",
  "Health & Personal Care",
  "Home & Kitchen",
  "Home Decor",
  "Hot & Cold Therapy",
  "Humidifier",
  "Massager",
  "Mobile Accessories",
  "Monsoon Collection",
  "Packing Material",
  "Safety Products"
];

export const CHOPPER_PRODUCT: Product = {
  id: "chopper-16-1",
  name: "16 in 1 Vegetable Chopper – Multifunctional Onion Cutter with 12 Blades – Wholesale Price | 2kart Store",
  price: 785,
  mrp: 1500,
  image_file: "vegetable_chopper_product.jpg",
  imageUrl: "https://holidaywholesale.in/product-image/path/7Slcdl.jpg",
  category: "Home & Kitchen",
  description: "Get the best deal online for 16 in 1 Vegetable Chopper at 2kart Store, where real prices meet top quality.\n\nWhy pay more on other websites? We offer this premium 16 in 1 Vegetable Chopper at direct wholesale rates, making it the cheapest option online for resellers and retail shoppers.\n\nKey Features:\n• Durable, premium-grade stainless steel blades and copper-infused reinforced composite body.\n• Perfect item for household or commercial kitchen dicing, slicing, and grating.\n• Unbeatable profit margins/resell price for online e-commerce resellers and retail shop owners.\n\nAdd to your cart today and lock in the lowest wholesale price on the web!",
  images: [
    "https://holidaywholesale.in/product-image/path/7Slcdl.jpg",
    "https://holidaywholesale.in/product-image/path/1bzZvg.jpg",
    "https://holidaywholesale.in/product-image/path/28O6Xe.jpg",
    "https://holidaywholesale.in/product-image/path/30NMrY.jpg",
    "https://holidaywholesale.in/product-image/path/4QnXJ3.jpg",
    "https://holidaywholesale.in/product-image/path/6ibvR6.jpg"
  ],
  stock: 250
};

export const INITIAL_PRODUCTS: Product[] = [CHOPPER_PRODUCT];

const baseProducts = [
  ...PART1,
  ...PART2,
  ...PART3,
  ...PART4
];

// Generate exactly 3247 products to populate the catalog
for (let i = 0; i < 3247; i++) {
  const base = baseProducts[i % baseProducts.length];
  const duplicateIndex = Math.floor(i / baseProducts.length);
  
  if (duplicateIndex === 0) {
    INITIAL_PRODUCTS.push({
      ...base,
      price: Math.round(base.price * 1.5 * 10) / 10
    });
  } else {
    const id = (i + 1).toString();
    const suffixes = ["Pro", "Plus", "Max", "Premium", "Elite", "Value", "Classic", "Special", "Deluxe", "Super", "Ultra", "Choice", "Core", "Prime"];
    const suffix = suffixes[duplicateIndex % suffixes.length];
    
    // Create subtle, realistic variations of name, price, description and stock
    const name = `${base.name} (${suffix})`;
    const priceAdjustment = 1 + ((duplicateIndex % 5) * 0.05); // slightly modify price for variants
    const price = Math.round(base.price * 1.5 * priceAdjustment * 10) / 10;
    const description = `Premium variant. ${base.description}`;
    const stock = base.stock > 0 ? Math.max(2, Math.round(base.stock * 0.95)) : 0;
    
    INITIAL_PRODUCTS.push({
      ...base,
      id,
      name,
      price,
      description,
      stock
    });
  }
}
