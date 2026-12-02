export type GarmentSlot = 'top' | 'bottom' | 'shoes';

export interface Garment {
  id: string;
  name: string;
  slot: GarmentSlot;
  color: string;
  price: number;
  starter?: boolean;
}

export const SLOT_LABELS: Record<GarmentSlot, string> = {
  top: 'Tops',
  bottom: 'Bottoms',
  shoes: 'Shoes',
};

export const WARDROBE_CATALOG: readonly Garment[] = [
  { id: 'starter-top', name: 'Everyday Tee', slot: 'top', color: '#1e293b', price: 0, starter: true },
  { id: 'starter-bottom', name: 'Work Trousers', slot: 'bottom', color: '#334155', price: 0, starter: true },
  { id: 'starter-shoes', name: 'Plain Sneakers', slot: 'shoes', color: '#f1f5f9', price: 0, starter: true },

  { id: 'top-ivory-linen', name: 'Ivory Linen Shirt', slot: 'top', color: '#e2e8f0', price: 45 },
  { id: 'top-cobalt-hoodie', name: 'Cobalt Hoodie', slot: 'top', color: '#1d4ed8', price: 60 },
  { id: 'top-ember-jacket', name: 'Ember Jacket', slot: 'top', color: '#9a3412', price: 120 },

  { id: 'bottom-sand-shorts', name: 'Sand Shorts', slot: 'bottom', color: '#d6b98c', price: 30 },
  { id: 'bottom-midnight-denim', name: 'Midnight Denim', slot: 'bottom', color: '#1e3a8a', price: 55 },

  { id: 'shoes-black-boots', name: 'Black Boots', slot: 'shoes', color: '#111827', price: 110 },
  { id: 'shoes-tan-loafers', name: 'Tan Loafers', slot: 'shoes', color: '#92400e', price: 85 },
];

const BY_ID = new Map(WARDROBE_CATALOG.map((g) => [g.id, g]));

export function getGarment(id: string): Garment | undefined {
  return BY_ID.get(id);
}

export function starterOutfit(): Record<GarmentSlot, string> {
  const pick = (slot: GarmentSlot) => WARDROBE_CATALOG.find((g) => g.starter && g.slot === slot)!.id;
  return { top: pick('top'), bottom: pick('bottom'), shoes: pick('shoes') };
}

export function starterOwned(): string[] {
  return WARDROBE_CATALOG.filter((g) => g.starter).map((g) => g.id);
}

export type BuyResult =
  | { ok: true; owned: string[]; cash: number; message: string }
  | { ok: false; message: string };

export function buyGarment(owned: readonly string[], cash: number, id: string): BuyResult {
  const garment = getGarment(id);
  if (!garment) return { ok: false, message: 'That item is not sold here.' };
  if (owned.includes(id)) return { ok: false, message: `You already own ${garment.name}.` };
  if (garment.price > cash) return { ok: false, message: `${garment.name} costs $${garment.price}. You have $${Math.floor(cash)}.` };
  return {
    ok: true,
    owned: [...owned, id],
    cash: cash - garment.price,
    message: `Bought ${garment.name} for $${garment.price}.`,
  };
}

export function equipGarment(
  owned: readonly string[],
  equipped: Record<GarmentSlot, string>,
  id: string,
): Record<GarmentSlot, string> | null {
  const garment = getGarment(id);
  if (!garment || !owned.includes(id)) return null;
  return { ...equipped, [garment.slot]: id };
}

export function unequipSlot(equipped: Record<GarmentSlot, string>, slot: GarmentSlot): Record<GarmentSlot, string> {
  return { ...equipped, [slot]: starterOutfit()[slot] };
}

export function garmentColor(id: string): string {
  return getGarment(id)?.color ?? '#808080';
}
