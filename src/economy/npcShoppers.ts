
export type ShopperStyle = 'casual' | 'formal' | 'sport' | 'budget' | 'premium' | 'fashion';

export interface Shopper {
  id: string;
  name: string;
  style: ShopperStyle;
  startingCents: number;
  allowanceCents: number;
  allowanceEveryMs: number;
  shopEveryMs: number;
}

const MIN = 60_000;

export const SHOPPERS: readonly Shopper[] = [
  { id: 'npc-amara', name: 'Amara Osei', style: 'casual', startingCents: 9000, allowanceCents: 4000, allowanceEveryMs: 10 * MIN, shopEveryMs: 4 * MIN },
  { id: 'npc-ben', name: 'Ben Carter', style: 'budget', startingCents: 4500, allowanceCents: 2500, allowanceEveryMs: 10 * MIN, shopEveryMs: 3 * MIN },
  { id: 'npc-chloe', name: 'Chloe Martin', style: 'fashion', startingCents: 22000, allowanceCents: 9000, allowanceEveryMs: 12 * MIN, shopEveryMs: 6 * MIN },
  { id: 'npc-dev', name: 'Dev Patel', style: 'formal', startingCents: 15000, allowanceCents: 6000, allowanceEveryMs: 10 * MIN, shopEveryMs: 5 * MIN },
  { id: 'npc-elena', name: 'Elena Rossi', style: 'premium', startingCents: 30000, allowanceCents: 12000, allowanceEveryMs: 12 * MIN, shopEveryMs: 7 * MIN },
  { id: 'npc-farid', name: 'Farid Khan', style: 'sport', startingCents: 8000, allowanceCents: 3500, allowanceEveryMs: 10 * MIN, shopEveryMs: 4 * MIN },
  { id: 'npc-grace', name: 'Grace Lim', style: 'casual', startingCents: 6500, allowanceCents: 3000, allowanceEveryMs: 10 * MIN, shopEveryMs: 5 * MIN },
  { id: 'npc-hugo', name: 'Hugo Lambert', style: 'budget', startingCents: 3000, allowanceCents: 2000, allowanceEveryMs: 8 * MIN, shopEveryMs: 3 * MIN },
];

const BY_ID = new Map(SHOPPERS.map((s) => [s.id, s]));

export function shopperById(id: string): Shopper | undefined {
  return BY_ID.get(id);
}

export const GARMENT_STYLES: Record<string, readonly ShopperStyle[]> = {
  'top-ivory-linen': ['formal', 'premium'],
  'top-cobalt-hoodie': ['casual', 'sport', 'budget'],
  'top-ember-jacket': ['fashion', 'premium'],
  'bottom-sand-shorts': ['casual', 'sport'],
  'bottom-midnight-denim': ['casual', 'fashion', 'budget'],
  'shoes-black-boots': ['fashion', 'premium', 'formal'],
  'shoes-tan-loafers': ['formal', 'premium'],
};
