import { useEffect } from 'react';
import { GROCERY_TAX_RATE, formatCents } from '../economy/groceryCatalog';
import { toCents } from '../economy/wallet';
import { findAnyProduct, getShopProducts } from '../economy/shopStock';
import { buildReceipt, DEFAULT_PRODUCT_STOCK } from '../economy/groceryCart';
import { useGroceryStore } from '../store/useGroceryStore';
import { useGameStore } from '../store/useGameStore';
import { useBusinessStore } from '../store/useBusinessStore';
import { getCivicLot } from '../config/civicLots';
import { ModalDialog } from './shared/ModalDialog';
const AISLE_LABELS: Record<string, string> = {
    staples: 'Staples',
    dairy: 'Dairy & Eggs',
    produce: 'Produce',
    drinks: 'Drinks',
    snacks: 'Snacks',
    household: 'Household',
    coffee: 'Coffee & Tea',
    bakery: 'Bakery',
    meals: 'Meals',
    apparel: 'Apparel',
    electronics: 'Electronics',
    pharmacy: 'Pharmacy',
    grooming: 'Grooming',
};
export function GroceryPanel() {
    const panelOpen = useGroceryStore((s) => s.panelOpen);
    const setPanelOpen = useGroceryStore((s) => s.setPanelOpen);
    const basket = useGroceryStore((s) => s.basket);
    const activeShop = useGroceryStore((s) => s.activeShop);
    const activeShopName = useGroceryStore((s) => s.activeShopName);
    const cashCents = useGameStore((s) => toCents(s.playerCash));
    const inventory = useGroceryStore((s) => s.inventory);
    const shopStock = useGroceryStore((s) => s.shopStock);
    const lastError = useGroceryStore((s) => s.lastError);
    const receipts = useGroceryStore((s) => s.receipts);
    const addItem = useGroceryStore((s) => s.addItem);
    const setItemQuantity = useGroceryStore((s) => s.setItemQuantity);
    const checkoutBasket = useGroceryStore((s) => s.checkoutBasket);
    const openDashboard = useBusinessStore((s) => s.openDashboard);
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA'))
                return;
            if (e.code === 'KeyG' && !e.repeat) {
                setPanelOpen(!panelOpen);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [panelOpen, setPanelOpen]);
    if (!panelOpen)
        return null;
    const shopProducts = getShopProducts(activeShop);
    const receipt = buildReceipt(basket, 0, 'preview');
    const lastReceipt = receipts[0];
    return (<ModalDialog open={panelOpen} onClose={() => setPanelOpen(false)} label={activeShopName} zIndexClass="z-50" backdropClass="bg-black/60" containerClass="ml-auto h-full w-full max-w-md max-sm:ml-0">
      <div className="flex h-full w-full flex-col gap-3 overflow-y-auto border-l border-white/10 bg-[#0b1018]/96 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-[#eef2f8] shadow-2xl">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => openDashboard(`shop:${activeShop}`, activeShopName)} className="font-mono-hud min-h-[44px] text-xs font-bold tracking-[0.1em] text-emerald-300 uppercase underline">Business books</button>
        <div>
          <h2 className="font-semibold tracking-wide">{activeShopName}</h2>
          <p className="text-xs text-white/60">Cash {formatCents(cashCents)} · Press G or Esc to close</p>
        </div>
        <button type="button" onClick={() => setPanelOpen(false)} className="min-h-[44px] rounded border border-white/15 px-3 py-1 text-sm hover:bg-white/10">
          Close
        </button>
      </div>

      {Object.keys(AISLE_LABELS).map((aisle) => {
            const products = shopProducts.filter((p) => p.aisle === aisle);
            if (products.length === 0)
                return null;
            return (<section key={aisle} className="flex flex-col gap-1">
          <h3 className="text-xs uppercase tracking-widest text-amber-300/80">{AISLE_LABELS[aisle]}</h3>
          {products.map((p) => {
                    const shelfStock = shopStock[activeShop]?.[p.id] ?? DEFAULT_PRODUCT_STOCK;
                    const soldOut = shelfStock <= 0;
                    const atLimit = (basket[p.id] ?? 0) >= shelfStock;
                    return (<div key={p.id} className="flex items-center justify-between rounded border border-white/10 px-3 py-2">
              <div>
                <div className="text-sm">{p.name}</div>
                <div className="text-xs text-white/50">
                  {p.unit} · {formatCents(p.priceCents)} · owned {inventory[p.id] ?? 0} ·{' '}
                  <span className={soldOut ? 'font-semibold text-rose-300' : 'text-emerald-300/80'}>
                    {soldOut ? 'SOLD OUT' : `${shelfStock} in stock`}
                  </span>
                </div>
              </div>
              <button type="button" disabled={soldOut || atLimit} onClick={() => addItem(p.id)} className="rounded border border-white/15 px-3 py-1 text-sm hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40">
                {soldOut ? 'Sold out' : 'Add'}
              </button>
            </div>);
                })}
        </section>);
        })}
      {Object.values(shopStock[activeShop] ?? {}).some((q) => q < DEFAULT_PRODUCT_STOCK) && (<p className="text-[11px] text-white/50">Low stock is reordered by the store manager. Deliveries cost money and take a few minutes to arrive.</p>)}

      <section className="flex flex-col gap-2 border-t border-white/10 pt-3">
        <h3 className="text-xs uppercase tracking-widest text-amber-300/80">Basket</h3>
        {Object.keys(basket).length === 0 && <p className="text-sm text-white/50">Basket is empty.</p>}
        {Object.entries(basket).map(([id, qty]) => {
            const product = findAnyProduct(id);
            if (!product)
                return null;
            const shelfStock = shopStock[activeShop]?.[id] ?? DEFAULT_PRODUCT_STOCK;
            return (<div key={id} className="flex items-center justify-between text-sm">
              <span>{product.name}</span>
              <span className="flex items-center gap-2">
                <button type="button" aria-label={`Remove one ${product.name}`} onClick={() => setItemQuantity(id, qty - 1)} className="rounded border border-white/15 px-2">-</button>
                <span>{qty}</span>
                <button type="button" aria-label={`Add one ${product.name}`} disabled={qty >= shelfStock} onClick={() => setItemQuantity(id, qty + 1)} className="rounded border border-white/15 px-2 disabled:opacity-40">+</button>
                <span className="w-20 text-right">{formatCents(product.priceCents * qty)}</span>
              </span>
            </div>);
        })}
        {receipt && (<div className="flex flex-col gap-1 text-sm text-white/80">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatCents(receipt.subtotalCents)}</span></div>
            <div className="flex justify-between"><span>Tax ({Math.round(GROCERY_TAX_RATE * 100)}%)</span><span>{formatCents(receipt.taxCents)}</span></div>
            <div className="flex justify-between font-semibold"><span>Total</span><span>{formatCents(receipt.subtotalCents + receipt.taxCents)}</span></div>
          </div>)}
        {lastError && <p role="alert" className="text-sm text-rose-300">{lastError}</p>}
        <button type="button" onClick={() => checkoutBasket()} disabled={Object.keys(basket).length === 0} className="rounded border border-amber-300/60 bg-amber-300/10 px-3 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-300/20 disabled:opacity-40">
          Pay and take items
        </button>
      </section>

      {lastReceipt && (<section className="flex flex-col gap-1 border-t border-white/10 pt-3 text-xs text-white/70">
          <h3 className="uppercase tracking-widest text-amber-300/80">Last receipt · {lastReceipt.id}</h3>
          {lastReceipt.lines.map((l) => (<div key={l.productId} className="flex justify-between">
              <span>{l.quantity} × {l.name}</span>
              <span>{formatCents(l.lineCents)}</span>
            </div>))}
          <div className="flex justify-between font-semibold"><span>Paid</span><span>{formatCents(lastReceipt.totalCents)}</span></div>
        </section>)}
      </div>
    </ModalDialog>);
}
export function ShopEntrancePrompt() {
    const nearShop = useGroceryStore((s) => s.nearShop);
    const panelOpen = useGroceryStore((s) => s.panelOpen);
    const infoFor = useGroceryStore((s) => s.infoFor);
    const activePrompt = useGameStore((s) => s.activePrompt);
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const setPanelOpen = useGroceryStore((s) => s.setPanelOpen);
    const setInfoFor = useGroceryStore((s) => s.setInfoFor);
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.code !== 'KeyE' || e.repeat)
                return;
            const g = useGameStore.getState();
            if (g.activeInteriorId || g.activePrompt?.actionType === 'enter-building' || g.activePrompt?.actionType === 'inspect-place')
                return;
            const s = useGroceryStore.getState();
            if (!s.nearShop || s.panelOpen || s.infoFor)
                return;
            if (s.nearShop === 'city-grocery')
                useGroceryStore.getState().openShop('grocery', 'City Grocery');
            else
                setInfoFor(s.nearShop);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [setPanelOpen, setInfoFor]);
    if (!nearShop || panelOpen || infoFor || activeInteriorId || activePrompt)
        return null;
    const lot = getCivicLot(nearShop);
    const label = nearShop === 'city-grocery'
        ? 'Enter City Grocery'
        : lot && lot.kind === 'bank'
            ? `Open ${lot.name} (ATM & Services)`
            : `Inspect ${lot?.name ?? 'building'}`;
    return (<div className="pointer-events-none fixed bottom-28 left-1/2 z-40 -translate-x-1/2 rounded border border-amber-300/50 bg-[#0b1018]/85 px-4 py-2 text-sm text-amber-200 shadow-lg">
      <span className="font-semibold">E</span> · {label}
    </div>);
}
