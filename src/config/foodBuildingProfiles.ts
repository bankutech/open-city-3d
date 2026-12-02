export const FOOD_CATEGORY = 'food-hospitality';
export type FoodSubType = 'restaurant' | 'cafe' | 'food-court' | 'bakery' | 'tea-stall' | 'juice-shop' | 'street-food' | 'fast-food';
export type FoodInteriorKind = 'sit-down-dining' | 'coffee-bar' | 'food-court-stalls' | 'bakery-display' | 'tea-counter' | 'juice-bar' | 'street-cart' | 'fast-food-counter' | 'bbq-tabletop' | 'sushi-counter' | 'rooftop-terrace' | 'waterfront-boat';
export type FoodCustomerFlow = 'table-service' | 'counter-order' | 'self-service-stalls' | 'takeaway-window';
export type FoodEmployeeRole = 'chef' | 'cashier' | 'waiter' | 'barista' | 'cleaner' | 'manager' | 'vendor' | 'baker';
export interface FoodProfile {
    interiorKind: FoodInteriorKind;
    customerFlow: FoodCustomerFlow;
    eatIn: boolean;
    seats: number;
    queueCapacity: number;
    employeeRoles: readonly FoodEmployeeRole[];
    equipment: readonly string[];
}
export const FOOD_SUBTYPE_PROFILES: Record<FoodSubType, FoodProfile> = {
    restaurant: {
        interiorKind: 'sit-down-dining',
        customerFlow: 'table-service',
        eatIn: true,
        seats: 40,
        queueCapacity: 6,
        employeeRoles: ['chef', 'waiter', 'cashier', 'cleaner', 'manager'],
        equipment: ['open kitchen pass', 'range and ovens', 'dining tables', 'till and card reader'],
    },
    cafe: {
        interiorKind: 'coffee-bar',
        customerFlow: 'counter-order',
        eatIn: true,
        seats: 18,
        queueCapacity: 5,
        employeeRoles: ['barista', 'cashier', 'cleaner'],
        equipment: ['espresso machine', 'grinder', 'pastry case', 'laptop tables'],
    },
    'food-court': {
        interiorKind: 'food-court-stalls',
        customerFlow: 'self-service-stalls',
        eatIn: true,
        seats: 80,
        queueCapacity: 12,
        employeeRoles: ['vendor', 'cashier', 'cleaner', 'manager'],
        equipment: ['multiple counters', 'shared seating', 'tray return', 'menu boards'],
    },
    bakery: {
        interiorKind: 'bakery-display',
        customerFlow: 'counter-order',
        eatIn: false,
        seats: 0,
        queueCapacity: 5,
        employeeRoles: ['baker', 'cashier', 'cleaner'],
        equipment: ['deck ovens', 'display cabinets', 'pastry prep bench', 'cake boxes'],
    },
    'tea-stall': {
        interiorKind: 'tea-counter',
        customerFlow: 'takeaway-window',
        eatIn: false,
        seats: 4,
        queueCapacity: 4,
        employeeRoles: ['vendor'],
        equipment: ['tea urn', 'kettle', 'snack tray', 'cups'],
    },
    'juice-shop': {
        interiorKind: 'juice-bar',
        customerFlow: 'counter-order',
        eatIn: false,
        seats: 4,
        queueCapacity: 4,
        employeeRoles: ['vendor', 'cashier'],
        equipment: ['juicer', 'fruit crates', 'blender', 'cup dispenser'],
    },
    'street-food': {
        interiorKind: 'street-cart',
        customerFlow: 'takeaway-window',
        eatIn: false,
        seats: 0,
        queueCapacity: 6,
        employeeRoles: ['vendor'],
        equipment: ['hot plate', 'gas burner', 'serving window', 'condiment rail'],
    },
    'fast-food': {
        interiorKind: 'fast-food-counter',
        customerFlow: 'counter-order',
        eatIn: true,
        seats: 30,
        queueCapacity: 10,
        employeeRoles: ['cashier', 'chef', 'cleaner'],
        equipment: ['self-order kiosks', 'fryers', 'drink station', 'takeaway window'],
    },
};
export interface FoodOverride {
    interiorKind?: FoodInteriorKind;
    customerFlow?: FoodCustomerFlow;
    eatIn?: boolean;
    extraEquipment?: readonly string[];
    hours?: {
        open: number;
        close: number;
    };
    note: string;
}
export const FOOD_PLACE_OVERRIDES: Readonly<Record<string, FoodOverride>> = {
    'Seoul Street Korean BBQ': {
        interiorKind: 'bbq-tabletop',
        customerFlow: 'table-service',
        eatIn: true,
        extraEquipment: ['tabletop gas grills', 'extraction hoods'],
        note: 'Guests grill at their own table.',
    },
    'Sakura Japanese Kitchen': {
        interiorKind: 'sushi-counter',
        extraEquipment: ['sushi prep counter', 'rice cooker'],
        note: 'Sushi chef works at a visible counter.',
    },
    'Skyline Rooftop Restaurant': {
        interiorKind: 'rooftop-terrace',
        extraEquipment: ['outdoor heaters', 'city-view tables'],
        note: 'Open-air dining with skyline views.',
    },
    'Harbor Floating Restaurant': {
        interiorKind: 'waterfront-boat',
        extraEquipment: ['deck seating', 'life rings'],
        note: 'Boat-based dining over the water.',
    },
    'Harbor Line Street-Food Plaza': {
        customerFlow: 'self-service-stalls',
        note: 'Several carts share outdoor seating.',
    },
    'Blackstone Coffee Roastery': {
        extraEquipment: ['coffee roaster', 'cupping bar'],
        note: 'Roasting is visible from the customer side.',
    },
    'Midnight Biryani Express': {
        hours: { open: 21, close: 3.5 },
        note: 'Late-night trade. Project hours were daytime; confirm this window.',
    },
    'The Breakfast Club': {
        hours: { open: 7, close: 15 },
        note: 'Breakfast trade. Project hours opened at 11:00; confirm this window.',
    },
};
