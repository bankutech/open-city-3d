import { GROCERY_CATALOG, type GroceryProduct } from './groceryCatalog';
import { RETAIL_CATALOG } from './retailCatalog';
export type ProductAisle = 'staples' | 'dairy' | 'produce' | 'drinks' | 'snacks' | 'household' | 'coffee' | 'bakery' | 'meals' | 'apparel' | 'electronics' | 'pharmacy' | 'grooming';
export type ShopTypeId = 'grocery' | 'convenience' | 'cafe' | 'bakery' | 'juice' | 'restaurant' | 'clothing' | 'electronics' | 'pharmacy' | 'grooming';
export const FOOD_CATALOG: readonly GroceryProduct[] = [
    { id: 'soda-can', name: 'Cola', unit: '330 ml can', priceCents: 150, aisle: 'drinks' },
    { id: 'soda-bottle', name: 'Lemon Soda', unit: '1 L bottle', priceCents: 220, aisle: 'drinks' },
    { id: 'energy-drink', name: 'Energy Drink', unit: '250 ml can', priceCents: 300, aisle: 'drinks' },
    { id: 'iced-tea', name: 'Iced Tea', unit: '500 ml bottle', priceCents: 180, aisle: 'drinks' },
    { id: 'peanuts-pack', name: 'Roasted Peanuts', unit: '150 g pack', priceCents: 180, aisle: 'snacks' },
    { id: 'instant-noodles', name: 'Instant Noodles', unit: 'single pack', priceCents: 90, aisle: 'staples' },
    { id: 'espresso', name: 'Espresso', unit: 'single shot', priceCents: 250, aisle: 'coffee' },
    { id: 'cappuccino', name: 'Cappuccino', unit: 'medium cup', priceCents: 350, aisle: 'coffee' },
    { id: 'masala-chai', name: 'Masala Chai', unit: 'cup', priceCents: 150, aisle: 'coffee' },
    { id: 'club-sandwich', name: 'Club Sandwich', unit: 'plate', priceCents: 650, aisle: 'meals' },
    { id: 'croissant', name: 'Butter Croissant', unit: 'piece', priceCents: 280, aisle: 'bakery' },
    { id: 'cinnamon-bun', name: 'Cinnamon Bun', unit: 'piece', priceCents: 320, aisle: 'bakery' },
    { id: 'chocolate-cake-slice', name: 'Chocolate Cake', unit: 'slice', priceCents: 450, aisle: 'bakery' },
    { id: 'cookies-pack', name: 'Oat Cookies', unit: '6-piece pack', priceCents: 300, aisle: 'bakery' },
    { id: 'fresh-orange-juice', name: 'Fresh Orange Juice', unit: '400 ml cup', priceCents: 350, aisle: 'drinks' },
    { id: 'mango-smoothie', name: 'Mango Smoothie', unit: '400 ml cup', priceCents: 450, aisle: 'drinks' },
    { id: 'fresh-lemonade', name: 'Fresh Lemonade', unit: '400 ml cup', priceCents: 300, aisle: 'drinks' },
    { id: 'burger-meal', name: 'Burger Meal', unit: 'meal', priceCents: 899, aisle: 'meals' },
    { id: 'pizza-slice', name: 'Pizza Slice', unit: 'slice', priceCents: 450, aisle: 'meals' },
    { id: 'chicken-wrap', name: 'Chicken Wrap', unit: 'wrap', priceCents: 650, aisle: 'meals' },
    { id: 'veg-biryani', name: 'Veg Biryani', unit: 'plate', priceCents: 750, aisle: 'meals' },
    { id: 'noodle-bowl', name: 'Noodle Bowl', unit: 'bowl', priceCents: 700, aisle: 'meals' },
    { id: 'french-fries', name: 'French Fries', unit: 'regular portion', priceCents: 350, aisle: 'snacks' },
];
const GROCERY_IDS = GROCERY_CATALOG.map((p) => p.id);
export const SHOP_STOCK: Record<ShopTypeId, readonly string[]> = {
    grocery: GROCERY_IDS,
    convenience: ['soda-can', 'soda-bottle', 'energy-drink', 'iced-tea', 'water-1-5l', 'peanuts-pack', 'chocolate-bar', 'chips-pack', 'instant-noodles', 'milk-1l', 'bread-loaf'],
    cafe: ['espresso', 'cappuccino', 'masala-chai', 'club-sandwich', 'croissant', 'cookies-pack', 'water-1-5l'],
    bakery: ['bread-loaf', 'croissant', 'cinnamon-bun', 'chocolate-cake-slice', 'cookies-pack', 'masala-chai'],
    juice: ['fresh-orange-juice', 'mango-smoothie', 'fresh-lemonade', 'juice-1l'],
    restaurant: ['burger-meal', 'pizza-slice', 'chicken-wrap', 'veg-biryani', 'noodle-bowl', 'french-fries', 'soda-can', 'water-1-5l'],
    clothing: ['basic-tee', 'denim-jeans', 'zip-hoodie', 'socks-pack', 'cap'],
    electronics: ['usb-cable', 'earbuds', 'phone-charger', 'power-bank', 'memory-card'],
    pharmacy: ['pain-relief', 'cough-syrup', 'bandage-pack', 'vitamin-c', 'hand-sanitizer'],
    grooming: ['shampoo', 'razor', 'deodorant', 'hair-wax'],
};
export const SHOP_NAMES: Record<ShopTypeId, string> = {
    grocery: 'Grocery',
    convenience: 'Convenience Store',
    cafe: 'Cafe',
    bakery: 'Bakery',
    juice: 'Juice Bar',
    restaurant: 'Restaurant',
    clothing: 'Clothing Store',
    electronics: 'Electronics Shop',
    pharmacy: 'Pharmacy',
    grooming: 'Barber & Salon',
};
export const SHOP_BY_SUBTYPE: Readonly<Record<string, ShopTypeId>> = {
    supermarket: 'grocery',
    'grocery-shop': 'grocery',
    'local-market': 'grocery',
    'departmental-store': 'grocery',
    'street-shop': 'convenience',
    'petrol-pump': 'convenience',
    'petrol-station': 'convenience',
    cafe: 'cafe',
    'tea-stall': 'cafe',
    bakery: 'bakery',
    'juice-shop': 'juice',
    restaurant: 'restaurant',
    'fast-food': 'restaurant',
    'food-court': 'restaurant',
    'street-food': 'restaurant',
    'clothing-store': 'clothing',
    'electronics-shop': 'electronics',
    pharmacy: 'pharmacy',
    salon: 'grooming',
};
export function shopForSubType(subType: string): ShopTypeId | null {
    return SHOP_BY_SUBTYPE[subType] ?? null;
}
const ALL_PRODUCTS: readonly GroceryProduct[] = [...GROCERY_CATALOG, ...FOOD_CATALOG, ...RETAIL_CATALOG];
export function findAnyProduct(id: string): GroceryProduct | undefined {
    return ALL_PRODUCTS.find((p) => p.id === id);
}
export function getShopProducts(shop: ShopTypeId): GroceryProduct[] {
    return SHOP_STOCK[shop].map((id) => findAnyProduct(id)).filter((p): p is GroceryProduct => Boolean(p));
}
