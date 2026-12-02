import { buildReceipt, type Basket } from './groceryCart';
import { getShopProducts } from './shopStock';
import { WARDROBE_CATALOG, getGarment } from './wardrobe';
import { GARMENT_STYLES, SHOPPERS, type Shopper } from './npcShoppers';
import { creditAccount, debitAccount, balanceCentsOf } from './wallet';
import { CLOTHING_STORE_NAME, isBusinessOpen } from './businesses';
import { useBusinessStore } from '../store/useBusinessStore';
import { useGroceryStore } from '../store/useGroceryStore';
import { useNpcEconomyStore } from '../store/useNpcEconomyStore';

export { CLOTHING_STORE_NAME } from './businesses';

export type Rng = () => number;

export interface ProductOption {
  productId: string;
  priceCents: number;
}

export function chooseBasket(budgetCents: number, options: readonly ProductOption[], rng: Rng, maxLines = 3): Basket {
  const basket: Basket = {};
  if (options.length === 0 || budgetCents <= 0) return basket;
  const pool = [...options];
  const lines = 1 + Math.floor(rng() * maxLines);
  for (let i = 0; i < lines && pool.length > 0; i++) {
    const idx = Math.floor(rng() * pool.length);
    const [pick] = pool.splice(idx, 1);
    const candidate = { ...basket, [pick.productId]: 1 };
    const receipt = buildReceipt(candidate, 0, 'preview');
    if (receipt && receipt.totalCents <= budgetCents) {
      basket[pick.productId] = 1;
      if (rng() < 0.4) {
        const doubled = { ...basket, [pick.productId]: 2 };
        const r2 = buildReceipt(doubled, 0, 'preview');
        if (r2 && r2.totalCents <= budgetCents) basket[pick.productId] = 2;
      }
    }
  }
  return basket;
}

export type GroceryOutcome =
  | { kind: 'bought'; totalCents: number; items: number }
  | { kind: 'skipped'; reason: 'closed' | 'nothing-affordable' | 'nothing-in-stock' | 'checkout-refused' };

export function npcGroceryTrip(shopper: Shopper, rng: Rng): GroceryOutcome {
  const shop = 'grocery' as const;
  if (!isBusinessOpen(`shop:${shop}`)) return { kind: 'skipped', reason: 'closed' };
  const store = useGroceryStore.getState();
  const products = getShopProducts(shop).filter((p) => store.getStockForProduct(p.id, shop) > 0);
  if (products.length === 0) return { kind: 'skipped', reason: 'nothing-in-stock' };
  const budget = balanceCentsOf({ kind: 'npc', id: shopper.id });
  const basket = chooseBasket(budget, products.map((p) => ({ productId: p.id, priceCents: p.priceCents })), rng);
  const items = Object.values(basket).reduce((n, q) => n + q, 0);
  if (items === 0) return { kind: 'skipped', reason: 'nothing-affordable' };
  const outcome = store.npcCheckout(shop, shopper.id, shopper.name, basket);
  if (!outcome.ok) return { kind: 'skipped', reason: 'checkout-refused' };
  return { kind: 'bought', totalCents: outcome.totalCents, items };
}

export type ClothingOutcome =
  | { kind: 'bought'; garmentId: string; priceCents: number }
  | { kind: 'skipped'; reason: 'closed' | 'no-match' | 'insufficient-funds' };

export function npcClothingVisit(shopper: Shopper, rng: Rng): ClothingOutcome {
  if (!isBusinessOpen(`clothing:${CLOTHING_STORE_NAME}`)) return { kind: 'skipped', reason: 'closed' };
  const npc = useNpcEconomyStore.getState();
  const budget = balanceCentsOf({ kind: 'npc', id: shopper.id });
  const candidates = WARDROBE_CATALOG.filter((g) =>
    !g.starter &&
    (GARMENT_STYLES[g.id] ?? []).includes(shopper.style) &&
    !npc.ownsGarment(shopper.id, g.id),
  );
  if (candidates.length === 0) return { kind: 'skipped', reason: 'no-match' };
  const affordable = candidates.filter((g) => g.price * 100 <= budget);
  if (affordable.length === 0) return { kind: 'skipped', reason: 'insufficient-funds' };
  const garment = affordable[Math.floor(rng() * affordable.length)];
  const txn = debitAccount({ kind: 'npc', id: shopper.id }, {
    businessId: `clothing:${CLOTHING_STORE_NAME}`,
    businessName: CLOTHING_STORE_NAME,
    description: `${shopper.name} · ${garment.name}`,
    amountCents: garment.price * 100,
    idempotencyKey: `npc-garment:${shopper.id}:${garment.id}`,
  });
  if (txn.status !== 'ok') return { kind: 'skipped', reason: 'insufficient-funds' };
  npc.grantGarment(shopper.id, garment.id);
  creditAccount({ kind: 'business', id: `clothing:${CLOTHING_STORE_NAME}` }, {
    businessId: `clothing:${CLOTHING_STORE_NAME}`,
    businessName: CLOTHING_STORE_NAME,
    description: `Sale · ${garment.name}`,
    amountCents: garment.price * 100,
    idempotencyKey: `revenue:npc-garment:${shopper.id}:${garment.id}`,
  });
  useBusinessStore.getState().recordSale({
    businessId: `clothing:${CLOTHING_STORE_NAME}`,
    businessName: CLOTHING_STORE_NAME,
    payerId: shopper.id,
    amountCents: garment.price * 100,
    itemCount: 1,
  });
  return { kind: 'bought', garmentId: garment.id, priceCents: garment.price * 100 };
}

export interface RoundEvent {
  shopperId: string;
  type: 'allowance' | 'grocery' | 'clothing';
  detail: string;
}

export function runNpcEconomyRound(now: number, rng: Rng = Math.random): RoundEvent[] {
  const events: RoundEvent[] = [];
  const npc = useNpcEconomyStore.getState();
  for (const shopper of SHOPPERS) {
    const due = npc.nextAllowanceAt[shopper.id] ?? now + shopper.allowanceEveryMs;
    if (npc.nextAllowanceAt[shopper.id] === undefined) npc.setNextAllowanceAt(shopper.id, due);
    if (now >= due) {
      const credit = creditAccount({ kind: 'npc', id: shopper.id }, {
        businessId: 'income:allowance',
        businessName: 'Allowance',
        description: 'Allowance',
        amountCents: shopper.allowanceCents,
        idempotencyKey: `allowance:${shopper.id}:${due}`,
      });
      if (credit.status === 'ok') events.push({ shopperId: shopper.id, type: 'allowance', detail: `+${shopper.allowanceCents}` });
      npc.setNextAllowanceAt(shopper.id, due + shopper.allowanceEveryMs);
    }

    const shopDue = npc.nextShopAt[shopper.id] ?? now + shopper.shopEveryMs * (0.5 + rng());
    if (npc.nextShopAt[shopper.id] === undefined) npc.setNextShopAt(shopper.id, shopDue);
    if (now >= shopDue) {
      const g = npcGroceryTrip(shopper, rng);
      if (g.kind === 'bought') events.push({ shopperId: shopper.id, type: 'grocery', detail: `${g.items} items` });
      if (rng() < 0.3) {
        const c = npcClothingVisit(shopper, rng);
        if (c.kind === 'bought') events.push({ shopperId: shopper.id, type: 'clothing', detail: getGarment(c.garmentId)?.name ?? c.garmentId });
      }
      npc.setNextShopAt(shopper.id, now + shopper.shopEveryMs * (0.75 + 0.5 * rng()));
    }
  }
  return events;
}
