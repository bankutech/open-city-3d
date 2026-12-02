import type { GroceryProduct } from './groceryCatalog';

export const RETAIL_CATALOG: readonly GroceryProduct[] = [
    { id: 'basic-tee', name: 'Basic Cotton Tee', unit: 'one size', priceCents: 1200, aisle: 'apparel' },
    { id: 'denim-jeans', name: 'Straight Denim Jeans', unit: 'one pair', priceCents: 3500, aisle: 'apparel' },
    { id: 'zip-hoodie', name: 'Zip Hoodie', unit: 'one piece', priceCents: 2800, aisle: 'apparel' },
    { id: 'socks-pack', name: 'Cotton Socks', unit: '3-pair pack', priceCents: 800, aisle: 'apparel' },
    { id: 'cap', name: 'Canvas Cap', unit: 'one size', priceCents: 1000, aisle: 'apparel' },
    { id: 'usb-cable', name: 'USB-C Cable', unit: '1 m', priceCents: 900, aisle: 'electronics' },
    { id: 'earbuds', name: 'Wireless Earbuds', unit: 'one set', priceCents: 3900, aisle: 'electronics' },
    { id: 'phone-charger', name: 'Fast Phone Charger', unit: '25 W', priceCents: 1900, aisle: 'electronics' },
    { id: 'power-bank', name: 'Power Bank', unit: '10,000 mAh', priceCents: 2900, aisle: 'electronics' },
    { id: 'memory-card', name: 'Memory Card', unit: '64 GB', priceCents: 1500, aisle: 'electronics' },
    { id: 'pain-relief', name: 'Pain Relief Tablets', unit: '10 tablets', priceCents: 350, aisle: 'pharmacy' },
    { id: 'cough-syrup', name: 'Cough Syrup', unit: '100 ml', priceCents: 600, aisle: 'pharmacy' },
    { id: 'bandage-pack', name: 'Adhesive Bandages', unit: '20 pack', priceCents: 450, aisle: 'pharmacy' },
    { id: 'vitamin-c', name: 'Vitamin C Tablets', unit: '30 tablets', priceCents: 800, aisle: 'pharmacy' },
    { id: 'hand-sanitizer', name: 'Hand Sanitiser', unit: '250 ml', priceCents: 300, aisle: 'pharmacy' },
    { id: 'shampoo', name: 'Daily Shampoo', unit: '400 ml', priceCents: 700, aisle: 'grooming' },
    { id: 'razor', name: 'Twin-Blade Razor', unit: 'one razor', priceCents: 500, aisle: 'grooming' },
    { id: 'deodorant', name: 'Deodorant Spray', unit: '150 ml', priceCents: 450, aisle: 'grooming' },
    { id: 'hair-wax', name: 'Styling Wax', unit: '75 g', priceCents: 900, aisle: 'grooming' },
];
