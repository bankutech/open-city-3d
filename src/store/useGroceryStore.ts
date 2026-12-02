import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { formatCents } from '../economy/groceryCatalog';
import { SHOP_NAMES, SHOP_STOCK, type ShopTypeId } from '../economy/shopStock';
import { useBusinessStore } from './useBusinessStore';
import { creditAccount, debitAccount, debitWallet, describeRejection, balanceCentsOf, walletBalanceCents } from '../economy/wallet';
import { isBusinessOpen, openingLabel } from '../economy/businesses';
import { addToBasket, checkout, DEFAULT_PRODUCT_STOCK, setBasketQuantity, type Basket, type Inventory, type Receipt, type ShopStockMap, } from '../economy/groceryCart';
import { resolveSafeStorage } from './safeStorage';
import { useServicesStore } from './useServicesStore';
export type PlayerShopCarrier = 'none' | 'basket' | 'trolley';
export interface GroceryState {
    activeShop: ShopTypeId;
    activeShopName: string;
    basket: Basket;
    inventory: Inventory;
    shopStock: ShopStockMap;
    lastRestockAt: number;
    receipts: Receipt[];
    panelOpen: boolean;
    nearShop: string | null;
    infoFor: string | null;
    lastError: string | null;
    playerCarrier: PlayerShopCarrier;
    playerCarryBags: number;
    trunkStoredBags: number;
    playerPickPulseAt: number;
    activeQueueLane: number | null;
    activeQueueSlot: number;
    setPanelOpen: (open: boolean) => void;
    openShop: (shop: ShopTypeId, name?: string) => void;
    setNearShop: (id: string | null) => void;
    setInfoFor: (id: string | null) => void;
    setPlayerCarrier: (carrier: PlayerShopCarrier) => void;
    setPlayerQueueStatus: (lane: number | null, slot?: number) => void;
    stashBagsInVehicle: () => number;
    getStockForProduct: (productId: string, shop?: ShopTypeId) => number;
    restockShops: (amount?: number) => void;
    addItem: (productId: string) => void;
    setItemQuantity: (productId: string, quantity: number) => void;
    checkoutBasket: () => Receipt | null;
    clearError: () => void;
    npcCheckout: (shop: ShopTypeId, npcId: string, npcName: string, basket: Basket) => NpcCheckoutOutcome;
}

export type NpcCheckoutOutcome =
    | { ok: true; receiptId: string; totalCents: number }
    | { ok: false; reason: 'closed' | 'empty-basket' | 'out-of-stock' | 'insufficient-funds' | 'duplicate' | 'invalid-amount'; productName?: string };
const MAX_STORED_RECEIPTS = 20;
export const useGroceryStore = create<GroceryState>()(persist((set, get) => ({
    activeShop: 'grocery',
    activeShopName: SHOP_NAMES.grocery,
    basket: {},
    inventory: {},
    shopStock: {},
    lastRestockAt: Date.now(),
    receipts: [],
    panelOpen: false,
    nearShop: null,
    infoFor: null,
    lastError: null,
    playerCarrier: 'none',
    playerCarryBags: 0,
    trunkStoredBags: 0,
    playerPickPulseAt: 0,
    activeQueueLane: null,
    activeQueueSlot: -1,
    setPanelOpen: (panelOpen) => set({ panelOpen }),
    openShop: (shop, name) => set((s) => {
        const leftWithItems = s.activeShop !== shop && Object.keys(s.basket).length > 0;
        return {
            activeShop: shop,
            activeShopName: name ?? SHOP_NAMES[shop],
            panelOpen: true,
            infoFor: null,
            basket: leftWithItems ? {} : s.basket,
            lastError: leftWithItems
                ? `Your basket from ${SHOP_NAMES[s.activeShop]} was emptied when you left.`
                : null,
        };
    }),
    setNearShop: (nearShop) => set({ nearShop }),
    setInfoFor: (infoFor) => set({ infoFor }),
    setPlayerCarrier: (playerCarrier) => set({ playerCarrier }),
    setPlayerQueueStatus: (activeQueueLane, activeQueueSlot = -1) => set({ activeQueueLane, activeQueueSlot }),
    stashBagsInVehicle: () => {
        const bags = get().playerCarryBags;
        if (bags <= 0) return 0;
        set((s) => ({
            playerCarryBags: 0,
            trunkStoredBags: s.trunkStoredBags + bags,
        }));
        return bags;
    },
    getStockForProduct: (productId, shop) => {
        const s = get();
        const targetShop = shop ?? s.activeShop;
        return s.shopStock[targetShop]?.[productId] ?? DEFAULT_PRODUCT_STOCK;
    },
    restockShops: (_amount?: number) => set({
        lastError: 'Shelves are restocked by supplier deliveries, which cost money. Your store manager reorders when stock runs low.',
    }),
    addItem: (productId) => set((s) => {
        if (!SHOP_STOCK[s.activeShop].includes(productId)) {
            return { lastError: 'This shop does not sell that item.' };
        }
        const stock = s.shopStock[s.activeShop]?.[productId] ?? DEFAULT_PRODUCT_STOCK;
        const currQty = s.basket[productId] ?? 0;
        if (stock <= 0 || currQty >= stock) {
            return {
                lastError: stock <= 0
                    ? 'Sold out on the shelf right now — check back shortly for restock.'
                    : `Only ${stock} left on the shelf right now.`,
            };
        }
        return {
            basket: addToBasket(s.basket, productId, 1, stock),
            playerCarrier: s.playerCarrier === 'none' ? 'basket' : s.playerCarrier,
            playerPickPulseAt: Date.now(),
            lastError: null,
        };
    }),
    setItemQuantity: (productId, quantity) => set((s) => {
        if (!SHOP_STOCK[s.activeShop].includes(productId))
            return { lastError: null };
        const stock = s.shopStock[s.activeShop]?.[productId] ?? DEFAULT_PRODUCT_STOCK;
        return { basket: setBasketQuantity(s.basket, productId, quantity, stock), lastError: null };
    }),
    checkoutBasket: () => {
        const s = get();
        if (!isBusinessOpen(`shop:${s.activeShop}`)) {
            set({ lastError: `This shop is closed right now. Open ${openingLabel(`shop:${s.activeShop}`)}.` });
            return null;
        }
        const id = `R${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        const currentShopMap = s.shopStock[s.activeShop] ?? {};
        const result = checkout(s.basket, walletBalanceCents(), s.inventory, Date.now(), id, currentShopMap);
        if (!result.ok) {
            set({
                lastError: result.reason === 'empty-basket'
                    ? 'Your basket is empty.'
                    : result.reason === 'out-of-stock'
                        ? `${result.productName ?? 'Item'} is sold out right now.`
                        : `Not enough cash. You are short ${formatCents(result.shortfallCents ?? 0)}.`,
            });
            return null;
        }
        const txn = debitWallet({
            businessId: `shop:${s.activeShop}`,
            businessName: s.activeShopName,
            description: `Checkout · ${result.receipt.lines.length} products`,
            amountCents: result.receipt.totalCents,
            idempotencyKey: `receipt:${id}`,
        });
        if (txn.status !== 'ok') {
            set({ lastError: describeRejection(txn.reason) });
            return null;
        }
        const bagTotal = Math.max(1, Math.min(2, Math.ceil(result.receipt.lines.reduce((n, l) => n + l.quantity, 0) / 3)));
        const bagCarrierShop = s.activeShop === 'grocery' || s.activeShop === 'convenience' || s.activeShop === 'clothing' || s.activeShop === 'electronics' || s.activeShop === 'pharmacy' || s.activeShop === 'grooming';
        if (s.activeShop === 'cafe' || s.activeShop === 'juice') {
            useServicesStore.getState().setPlayerRefreshment('coffee');
        } else if (s.activeShop === 'restaurant' || s.activeShop === 'bakery') {
            useServicesStore.getState().setPlayerRefreshment('tray');
        }
        set({
            inventory: result.inventory,
            shopStock: result.remainingStock
                ? { ...s.shopStock, [s.activeShop]: result.remainingStock }
                : s.shopStock,
            basket: {},
            playerCarrier: 'none',
            playerCarryBags: bagCarrierShop ? Math.min(2, s.playerCarryBags + bagTotal) : s.playerCarryBags,
            activeQueueLane: null,
            activeQueueSlot: -1,
            receipts: [result.receipt, ...s.receipts].slice(0, MAX_STORED_RECEIPTS),
            lastError: null,
        });
        creditAccount({ kind: 'business', id: `shop:${s.activeShop}` }, {
            businessId: `shop:${s.activeShop}`,
            businessName: s.activeShopName,
            description: 'Checkout revenue (before tax)',
            amountCents: result.receipt.subtotalCents,
            idempotencyKey: `revenue:${id}`,
        });
        if (result.receipt.taxCents > 0) {
            creditAccount({ kind: 'business', id: 'city:tax' }, {
                businessId: 'city:tax',
                businessName: 'City Treasury',
                description: 'Sales tax',
                amountCents: result.receipt.taxCents,
                idempotencyKey: `tax:${id}`,
            });
        }
        useBusinessStore.getState().recordSale({
            businessId: `shop:${s.activeShop}`,
            businessName: s.activeShopName,
            amountCents: result.receipt.totalCents,
            itemCount: result.receipt.lines.reduce((n, l) => n + l.quantity, 0),
        });
        return result.receipt;
    },
    npcCheckout: (shop, npcId, npcName, basket) => {
        if (!isBusinessOpen(`shop:${shop}`)) return { ok: false, reason: 'closed' };
        const stockMap = get().shopStock[shop] ?? {};
        const id = `N${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        const result = checkout(basket, balanceCentsOf({ kind: 'npc', id: npcId }), {}, Date.now(), id, stockMap);
        if (!result.ok) {
            return result.reason === 'empty-basket'
                ? { ok: false, reason: 'empty-basket' }
                : result.reason === 'out-of-stock'
                    ? { ok: false, reason: 'out-of-stock', productName: result.productName }
                    : { ok: false, reason: 'insufficient-funds' };
        }
        const txn = debitAccount({ kind: 'npc', id: npcId }, {
            businessId: `shop:${shop}`,
            businessName: SHOP_NAMES[shop],
            description: `${npcName} · ${result.receipt.lines.length} products`,
            amountCents: result.receipt.totalCents,
            idempotencyKey: `receipt:${id}`,
        });
        if (txn.status !== 'ok') {
            return { ok: false, reason: txn.reason === 'duplicate' ? 'duplicate' : txn.reason === 'invalid-amount' ? 'invalid-amount' : 'insufficient-funds' };
        }
        creditAccount({ kind: 'business', id: `shop:${shop}` }, {
            businessId: `shop:${shop}`,
            businessName: SHOP_NAMES[shop],
            description: `Checkout revenue · ${npcName} (before tax)`,
            amountCents: result.receipt.subtotalCents,
            idempotencyKey: `revenue:${id}`,
        });
        if (result.receipt.taxCents > 0) {
            creditAccount({ kind: 'business', id: 'city:tax' }, {
                businessId: 'city:tax',
                businessName: 'City Treasury',
                description: 'Sales tax',
                amountCents: result.receipt.taxCents,
                idempotencyKey: `tax:${id}`,
            });
        }
        set((s) => ({
            shopStock: result.remainingStock ? { ...s.shopStock, [shop]: result.remainingStock } : s.shopStock,
        }));
        useBusinessStore.getState().recordSale({
            businessId: `shop:${shop}`,
            businessName: SHOP_NAMES[shop],
            payerId: npcId,
            amountCents: result.receipt.totalCents,
            itemCount: result.receipt.lines.reduce((n, l) => n + l.quantity, 0),
        });
        return { ok: true, receiptId: id, totalCents: result.receipt.totalCents };
    },
    clearError: () => set({ lastError: null }),
}), {
    name: 'open-city-grocery',
    version: 1,
    storage: createJSONStorage(() => resolveSafeStorage('__open-city-grocery-probe')),
    partialize: (s) => ({
        inventory: s.inventory,
        shopStock: s.shopStock,
        lastRestockAt: s.lastRestockAt,
        receipts: s.receipts,
        playerCarryBags: s.playerCarryBags,
        trunkStoredBags: s.trunkStoredBags,
    }),
}));
