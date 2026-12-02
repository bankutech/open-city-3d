import { BUSINESSES, DELIVERY_DELAY_MS, SHELF_MAX, SHELF_REORDER_AT, wholesaleCents } from './businesses';
import { getShopProducts, type ShopTypeId } from './shopStock';
import { DEFAULT_PRODUCT_STOCK } from './groceryCart';
import { debitAccount } from './wallet';
import { useCommerceStore, type PurchaseOrder } from '../store/useCommerceStore';
import { useGroceryStore } from '../store/useGroceryStore';

export interface CommerceEvents {
  placed: string[];
  delivered: string[];
}

function shopOf(businessId: string): ShopTypeId {
  return businessId.slice('shop:'.length) as ShopTypeId;
}

export function runCommerceRound(now: number): CommerceEvents {
  const events: CommerceEvents = { placed: [], delivered: [] };
  const commerce = useCommerceStore.getState();

  for (const order of commerce.orders) {
    if (order.status !== 'placed' || order.deliverAt > now) continue;
    if (!useCommerceStore.getState().markDelivered(order.id)) continue;
    const shop = shopOf(order.businessId);
    useGroceryStore.setState((s) => {
      const shelf = { ...(s.shopStock[shop] ?? {}) };
      const current = shelf[order.productId] ?? DEFAULT_PRODUCT_STOCK;
      shelf[order.productId] = Math.min(SHELF_MAX, current + order.quantity);
      return { shopStock: { ...s.shopStock, [shop]: shelf } };
    });
    events.delivered.push(order.id);
  }

  for (const def of BUSINESSES.filter((b) => b.stocked)) {
    const shop = shopOf(def.id);
    for (const product of getShopProducts(shop)) {
      const stock = useGroceryStore.getState().getStockForProduct(product.id, shop);
      if (stock > SHELF_REORDER_AT) continue;
      const openOrder = useCommerceStore.getState().orders.some(
        (o: PurchaseOrder) => o.status === 'placed' && o.businessId === def.id && o.productId === product.id,
      );
      if (openOrder) continue;
      const quantity = SHELF_MAX - stock;
      if (quantity <= 0) continue;
      const costCents = quantity * wholesaleCents(product.priceCents);
      const id = `PO-${now.toString(36)}-${product.id}`;
      const paid = debitAccount({ kind: 'business', id: def.id }, {
        businessId: `supplier:${def.supplier}`,
        businessName: def.supplier,
        description: `Stock order · ${product.name} ×${quantity}`,
        amountCents: costCents,
        idempotencyKey: `po:${id}`,
      });
      if (paid.status !== 'ok') continue;
      useCommerceStore.getState().addOrder({
        id,
        businessId: def.id,
        supplier: def.supplier,
        productId: product.id,
        quantity,
        costCents,
        status: 'placed',
        placedAt: now,
        deliverAt: now + DELIVERY_DELAY_MS,
      });
      events.placed.push(id);
    }
  }
  return events;
}
