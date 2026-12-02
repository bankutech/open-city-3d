export const CLOTHING_STORE_NAME = 'Artisan Avenue Clothing Store';

export interface BusinessDef {
  id: string;
  name: string;
  openHour: number;
  closeHour: number;
  managerName: string;
  managerRole: string;
  supplier: string;
  startingCents: number;
  stocked: boolean;
}

export const BUSINESSES: readonly BusinessDef[] = [
  {
    id: 'shop:grocery',
    name: 'City Grocery',
    openHour: 0,
    closeHour: 24,
    managerName: 'Maria Lopes',
    managerRole: 'Store Manager',
    supplier: 'Metro Wholesale Foods',
    startingCents: 30000,
    stocked: true,
  },
  {
    id: `clothing:${CLOTHING_STORE_NAME}`,
    name: CLOTHING_STORE_NAME,
    openHour: 10,
    closeHour: 22,
    managerName: 'Sofia Reyes',
    managerRole: 'Clothing Store Manager',
    supplier: 'Northline Apparel',
    startingCents: 50000,
    stocked: false,
  },
];

const BY_ID = new Map(BUSINESSES.map((b) => [b.id, b]));

export function businessById(id: string): BusinessDef | undefined {
  return BY_ID.get(id);
}

export function isOpenAtHour(hour: number, openHour: number, closeHour: number): boolean {
  if (openHour === closeHour) return false;
  if (openHour < closeHour) return hour >= openHour && hour < closeHour;
  return hour >= openHour || hour < closeHour;
}

export function isBusinessOpen(businessId: string, now: Date = new Date()): boolean {
  const def = BY_ID.get(businessId);
  if (!def) return true;
  return isOpenAtHour(now.getHours() + now.getMinutes() / 60, def.openHour, def.closeHour);
}

export function openingLabel(businessId: string): string {
  const def = BY_ID.get(businessId);
  if (!def) return '';
  const h = (n: number) => `${String(n).padStart(2, '0')}:00`;
  return `${h(def.openHour)}–${h(def.closeHour % 24)}`;
}

export const SHELF_MAX = 12;
export const SHELF_REORDER_AT = 4;
export const WHOLESALE_SHARE = 0.6;
export const DELIVERY_DELAY_MS = 3 * 60_000;

export function wholesaleCents(retailCents: number): number {
  return Math.max(1, Math.round(retailCents * WHOLESALE_SHARE));
}
