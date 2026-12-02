export interface GroceryProduct {
    id: string;
    name: string;
    unit: string;
    priceCents: number;
    aisle: 'staples' | 'dairy' | 'produce' | 'drinks' | 'snacks' | 'household' | 'coffee' | 'bakery' | 'meals' | 'apparel' | 'electronics' | 'pharmacy' | 'grooming';
}
export const GROCERY_TAX_RATE = 0.05;
export const GROCERY_START_CASH_CENTS = 5000;
export const GROCERY_CATALOG: readonly GroceryProduct[] = [
    { id: 'rice-5kg', name: 'Rice', unit: '5 kg bag', priceCents: 1250, aisle: 'staples' },
    { id: 'cooking-oil-1l', name: 'Cooking Oil', unit: '1 L bottle', priceCents: 550, aisle: 'staples' },
    { id: 'turmeric-100g', name: 'Turmeric Powder', unit: '100 g pack', priceCents: 180, aisle: 'staples' },
    { id: 'bread-loaf', name: 'Bread', unit: 'loaf', priceCents: 400, aisle: 'staples' },
    { id: 'milk-1l', name: 'Milk', unit: '1 L carton', priceCents: 180, aisle: 'dairy' },
    { id: 'eggs-dozen', name: 'Eggs', unit: 'dozen', priceCents: 420, aisle: 'dairy' },
    { id: 'apples-kg', name: 'Apples', unit: 'per kg', priceCents: 320, aisle: 'produce' },
    { id: 'bananas-kg', name: 'Bananas', unit: 'per kg', priceCents: 240, aisle: 'produce' },
    { id: 'water-1-5l', name: 'Drinking Water', unit: '1.5 L bottle', priceCents: 90, aisle: 'drinks' },
    { id: 'juice-1l', name: 'Orange Juice', unit: '1 L carton', priceCents: 260, aisle: 'drinks' },
    { id: 'chocolate-bar', name: 'Chocolate Bar', unit: '100 g', priceCents: 150, aisle: 'snacks' },
    { id: 'chips-pack', name: 'Potato Chips', unit: 'family pack', priceCents: 200, aisle: 'snacks' },
    { id: 'soap-bar', name: 'Bar Soap', unit: 'single bar', priceCents: 120, aisle: 'household' },
    { id: 'shampoo-400ml', name: 'Shampoo', unit: '400 ml', priceCents: 450, aisle: 'household' },
    { id: 'toothpaste-150g', name: 'Toothpaste', unit: '150 g tube', priceCents: 220, aisle: 'household' },
    { id: 'detergent-1kg', name: 'Laundry Detergent', unit: '1 kg box', priceCents: 1100, aisle: 'household' },
];
export function findGroceryProduct(id: string): GroceryProduct | undefined {
    return GROCERY_CATALOG.find((p) => p.id === id);
}
export function formatCents(cents: number): string {
    const sign = cents < 0 ? '-' : '';
    const abs = Math.abs(Math.round(cents));
    return `${sign}$${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}
