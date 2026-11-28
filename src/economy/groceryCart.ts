import { GROCERY_TAX_RATE, findGroceryProduct, type GroceryProduct } from './groceryCatalog';

/** basket: product id -> quantity. Only positive integers are stored. */
export type Basket = Record<string, number>;
export type Inventory = Record<string, number>;

export const MAX_LINE_QUANTITY = 20;

export function setBasketQuantity(basket: Basket, productId: string, quantity: number): Basket {
  if (!findGroceryProduct(productId)) return basket;
  const q = Math.max(0, Math.min(MAX_LINE_QUANTITY, Math.floor(quantity)));
  const next = { ...basket };
  if (q === 0) delete next[productId];
  else next[productId] = q;
  return next;
}

export function addToBasket(basket: Basket, productId: string, amount = 1): Basket {
  return setBasketQuantity(basket, productId, (basket[productId] ?? 0) + amount);
}

export interface ReceiptLine {
  productId: string;
  name: string;
  unit: string;
  quantity: number;
  unitPriceCents: number;
  lineCents: number;
}

export interface Receipt {
  id: string;
  createdAt: number;
  lines: ReceiptLine[];
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
}

export function buildReceipt(basket: Basket, createdAt: number, id: string): Receipt | null {
  const lines: ReceiptLine[] = [];
  for (const [productId, quantity] of Object.entries(basket)) {
    const product: GroceryProduct | undefined = findGroceryProduct(productId);
    if (!product || quantity <= 0) continue;
    lines.push({
      productId,
      name: product.name,
      unit: product.unit,
      quantity,
      unitPriceCents: product.priceCents,
      lineCents: product.priceCents * quantity,
    });
  }
  if (lines.length === 0) return null;
  const subtotalCents = lines.reduce((sum, l) => sum + l.lineCents, 0);
  const taxCents = Math.round(subtotalCents * GROCERY_TAX_RATE);
  return { id, createdAt, lines, subtotalCents, taxCents, totalCents: subtotalCents + taxCents };
}

export type CheckoutResult =
  | { ok: true; receipt: Receipt; cashCents: number; inventory: Inventory }
  | { ok: false; reason: 'empty-basket' | 'insufficient-funds'; shortfallCents?: number };

/** Pure checkout: validates funds, deducts the total, moves basket items into inventory. */
export function checkout(
  basket: Basket,
  cashCents: number,
  inventory: Inventory,
  createdAt: number,
  receiptId: string,
): CheckoutResult {
  const receipt = buildReceipt(basket, createdAt, receiptId);
  if (!receipt) return { ok: false, reason: 'empty-basket' };
  if (receipt.totalCents > cashCents) {
    return { ok: false, reason: 'insufficient-funds', shortfallCents: receipt.totalCents - cashCents };
  }
  const nextInventory: Inventory = { ...inventory };
  for (const line of receipt.lines) {
    nextInventory[line.productId] = (nextInventory[line.productId] ?? 0) + line.quantity;
  }
  return { ok: true, receipt, cashCents: cashCents - receipt.totalCents, inventory: nextInventory };
}
