import { describe, expect, it } from 'vitest';
import { RETAIL_CATALOG } from '../economy/retailCatalog';
import { FOOD_CATALOG, SHOP_BY_SUBTYPE, SHOP_NAMES, SHOP_STOCK, getShopProducts, shopForSubType, type ShopTypeId } from '../economy/shopStock';
import { GROCERY_CATALOG } from '../economy/groceryCatalog';

describe('non-food shops', () => {
    it('gives each new shop type a name and a stocked product list', () => {
        for (const shop of ['clothing', 'electronics', 'pharmacy', 'grooming'] as ShopTypeId[]) {
            expect(SHOP_NAMES[shop].length).toBeGreaterThan(3);
            expect(getShopProducts(shop).length).toBe(SHOP_STOCK[shop].length);
            expect(getShopProducts(shop).length).toBeGreaterThan(3);
        }
    });

    it('resolves every stocked product id to a real product', () => {
        for (const shop of Object.keys(SHOP_STOCK) as ShopTypeId[]) {
            expect(getShopProducts(shop).length, shop).toBe(SHOP_STOCK[shop].length);
        }
    });

    it('maps the real place subtypes to the new shops', () => {
        expect(shopForSubType('clothing-store')).toBe('clothing');
        expect(shopForSubType('electronics-shop')).toBe('electronics');
        expect(shopForSubType('pharmacy')).toBe('pharmacy');
        expect(shopForSubType('salon')).toBe('grooming');
    });

    it('every subtype mapping points at a shop that exists', () => {
        for (const shop of Object.values(SHOP_BY_SUBTYPE)) {
            expect(SHOP_NAMES[shop]).toBeDefined();
        }
    });

    it('never gives two products the same id, and every price is a positive whole amount in cents', () => {
        const all = [...GROCERY_CATALOG, ...FOOD_CATALOG, ...RETAIL_CATALOG];
        expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
        for (const p of RETAIL_CATALOG) {
            expect(Number.isInteger(p.priceCents)).toBe(true);
            expect(p.priceCents).toBeGreaterThan(0);
        }
    });
});
