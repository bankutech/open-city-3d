import type { FoodItem, FoodPlaque, FoodPlan } from './foodServicePlan';
export const HARBOR_KITCHEN_PLACE_ID = 'restaurant--120--480';
export const CORNER_COFFEE_PLACE_ID = 'cafe-0--480';

const UPPER_TABLE_PLAN = [
    { id: 'upper-table-1', kind: 'table' as const, x: -10, z: -12.2, w: 2.4, d: 1.2 },
    { id: 'upper-table-2', kind: 'table' as const, x: -6.5, z: -12.2, w: 2.4, d: 1.2 },
    { id: 'upper-table-3', kind: 'table' as const, x: 5.2, z: -12.2, w: 2.2, d: 1 },
    { id: 'upper-table-4', kind: 'table' as const, x: 9, z: -12.2, w: 2.2, d: 1 },
    { id: 'upper-table-5', kind: 'table' as const, x: 12.4, z: -12.2, w: 2.2, d: 1 },
];

const DINING_GUEST_WC_WALLS = [
    { id: 'guest-wc-west', axis: 'z' as const, at: 11.8, from: 0, to: 2.3, gaps: [] },
    { id: 'guest-wc-south', axis: 'x' as const, at: 2.3, from: 11.8, to: 14, gaps: [{ from: 12.15, to: 13.55 }] },
];

const DINING_GUEST_WC_ITEMS: FoodItem[] = [
    { id: 'guest-wc-toilet', kind: 'toilet', x: 13.2, z: 0.75, w: 0.9, d: 1.0 },
    { id: 'guest-wc-basin', kind: 'basin', x: 12.25, z: 0.55, w: 0.55, d: 0.45 },
];

const RESTAURANT_PLAQUES: FoodPlaque[] = [
    { text: 'KITCHEN', reason: 'STAFF ONLY · FOOD SAFETY · WASH HANDS', x: -1.85, y: 2.7, z: -4.2, rotationY: Math.PI / 2 },
    { text: 'STAFF ROOM', reason: 'STAFF ONLY · LOCKERS', x: 3.85, y: 2.7, z: -10.5, rotationY: -Math.PI / 2 },
    { text: 'STAFF WC', reason: 'STAFF ONLY · EMPLOYEES & KITCHEN', x: 3.85, y: 2.7, z: -4.2, rotationY: -Math.PI / 2 },
    { text: 'CUSTOMER WC', reason: 'DINING GUESTS · ACCESSIBLE', x: 11.65, y: 2.55, z: 1.15, rotationY: -Math.PI / 2 },
];

const CAFE_PLAQUES: FoodPlaque[] = [
    { text: 'BAKERY', reason: 'STAFF ONLY · FOOD SAFETY · WASH HANDS', x: -1.85, y: 2.7, z: -4.2, rotationY: Math.PI / 2 },
    { text: 'STAFF ROOM', reason: 'STAFF ONLY · LOCKERS', x: 3.85, y: 2.7, z: -10.5, rotationY: -Math.PI / 2 },
    { text: 'STAFF WC', reason: 'STAFF ONLY · EMPLOYEES & BAKERY', x: 3.85, y: 2.7, z: -4.2, rotationY: -Math.PI / 2 },
    { text: 'CUSTOMER WC', reason: 'CAFE GUESTS · ACCESSIBLE', x: 11.65, y: 2.55, z: 1.15, rotationY: -Math.PI / 2 },
];

const LIFT = { x: 12.5, z: 13.4 };
const PROBES = {
    spawn: [0, 6.4] as [number, number],
    dining: [7, 2.5] as [number, number],
    diningEast: [11, 3] as [number, number],
    kitchen: [-8, -5] as [number, number],
    corridor: [1, -6] as [number, number],
    staff: [6, -11] as [number, number],
    restroom: [6, -4] as [number, number],
    orderStation: [1.5, 4.6] as [number, number],
    hostStation: [3.5, 12.9] as [number, number],
    liftStation: [LIFT.x, LIFT.z - 2] as [number, number],
};

export const HARBOR_PLAN: FoodPlan = {
    placeId: HARBOR_KITCHEN_PLACE_ID,
    signSubtext: 'Dining room · Order at the counter',
    lift: LIFT,
    ground: {
        extraWalls: DINING_GUEST_WC_WALLS,
        furniture: [
            { id: 'order-counter', kind: 'counter', x: -0.6, z: 4.6, w: 2.2, d: 1 },
            { id: 'host-stand', kind: 'counter', x: 3.5, z: 11.6, w: 1.6, d: 0.9 },
            { id: 'dessert-display', kind: 'bar', x: 7.5, z: 0.8, w: 3.2, d: 0.8 },
            { id: 'table-1', kind: 'table', x: 5, z: 5, w: 1.4, d: 1.4 },
            { id: 'table-2', kind: 'table', x: 9, z: 5, w: 1.4, d: 1.4 },
            { id: 'table-3', kind: 'table', x: 5, z: 9.2, w: 1.4, d: 1.4 },
            { id: 'table-4', kind: 'table', x: 9.5, z: 9.2, w: 1.4, d: 1.4 },
            { id: 'table-5', kind: 'table', x: 12, z: 7, w: 1.4, d: 1.4 },
            { id: 'cooking-line', kind: 'appliance', x: -8, z: -9, w: 6, d: 1.2 },
            { id: 'prep-table', kind: 'appliance', x: -8, z: -1, w: 6, d: 1.2 },
            { id: 'lobby-plant', kind: 'plant', x: -1.2, z: 12.6, w: 0.6, d: 0.6 },
            ...DINING_GUEST_WC_ITEMS,
        ],
        plaques: RESTAURANT_PLAQUES,
        stations: [
            { id: 'host', label: 'HOST STAND · BOOK A TABLE', sublabel: 'Press E to check availability', x: PROBES.hostStation[0], z: PROBES.hostStation[1], radius: 2.6 },
            { id: 'order', label: 'ORDER AT THE COUNTER', sublabel: 'Menu and takeaway · Press E to order', x: PROBES.orderStation[0], z: PROBES.orderStation[1], radius: 2.4 },
        ],
        probes: PROBES,
    },
    upper: {
        furniture: [
            ...UPPER_TABLE_PLAN.slice(0, 2).map((t) => ({ ...t, id: `private-${t.id}` })),
            { id: 'store-shelving', kind: 'shelf', x: -13.5, z: -2, w: 3.6, d: 0.8, rot: Math.PI / 2 },
            { id: 'store-crates', kind: 'bench', x: -9, z: -2, w: 2, d: 1.2 },
            ...UPPER_TABLE_PLAN.slice(2).map((t) => ({ ...t, id: `function-${t.id}` })),
            { id: 'upper-cubicle', kind: 'toilet', x: 4.2, z: -2.4, w: 1.2, d: 1.6 },
            { id: 'upper-basin', kind: 'basin', x: 5.2, z: 0.5, w: 0.8, d: 0.5 },
            { id: 'staff-office-desk', kind: 'desk', x: 10, z: -1, w: 2.4, d: 1.2 },
        ],
        plaques: [
            { text: 'PRIVATE DINING', reason: 'BOOK WITH THE HOST', x: -1.85, y: 2.7, z: -10.5, rotationY: Math.PI / 2 },
            { text: 'STORE', reason: 'STAFF ONLY · STOCK', x: -1.85, y: 2.7, z: -2, rotationY: Math.PI / 2 },
            { text: 'FUNCTION ROOM', reason: 'BOOK WITH THE HOST', x: 1.85, y: 2.7, z: -8, rotationY: -Math.PI / 2 },
            { text: 'RESTROOMS', reason: 'STAFF & GUESTS', x: 1.85, y: 2.7, z: -1, rotationY: -Math.PI / 2 },
        ],
    },
};

export const CAFE_PLAN: FoodPlan = {
    placeId: CORNER_COFFEE_PLACE_ID,
    signSubtext: 'Espresso bar · Bakery · Takeaway',
    lift: LIFT,
    ground: {
        extraWalls: DINING_GUEST_WC_WALLS,
        furniture: [
            { id: 'order-counter', kind: 'counter', x: -0.6, z: 4.6, w: 2.2, d: 1 },
            { id: 'pickup-counter', kind: 'counter', x: 3.5, z: 11.6, w: 1.6, d: 0.9 },
            { id: 'pastry-case', kind: 'bar', x: 7.5, z: 0.8, w: 3.2, d: 0.8 },
            { id: 'cafe-lounge-sofa', kind: 'sofa', x: 13.0, z: 4.4, w: 1.0, d: 2.2 },
            { id: 'cafe-table-1', kind: 'table', x: 5, z: 5, w: 1.2, d: 1.2 },
            { id: 'cafe-table-2', kind: 'table', x: 9, z: 5, w: 1.2, d: 1.2 },
            { id: 'cafe-table-3', kind: 'table', x: 5, z: 9.2, w: 1.2, d: 1.2 },
            { id: 'cafe-table-4', kind: 'table', x: 9.5, z: 9.2, w: 1.2, d: 1.2 },
            { id: 'cafe-table-5', kind: 'table', x: 12, z: 7, w: 1.2, d: 1.2 },
            { id: 'espresso-bar', kind: 'appliance', x: -8, z: -9, w: 6, d: 1.2 },
            { id: 'bakery-bench', kind: 'appliance', x: -8, z: -1, w: 6, d: 1.2 },
            { id: 'lobby-plant', kind: 'plant', x: -1.2, z: 12.6, w: 0.6, d: 0.6 },
            ...DINING_GUEST_WC_ITEMS,
        ],
        plaques: CAFE_PLAQUES,
        stations: [
            { id: 'order', label: 'ORDER AT THE COUNTER', sublabel: 'Espresso and bakery · Press E to order', x: PROBES.orderStation[0], z: PROBES.orderStation[1], radius: 2.4 },
            { id: 'pickup', label: 'PICKUP · COLLECT YOUR ORDER', sublabel: 'Press E to collect', x: PROBES.hostStation[0], z: PROBES.hostStation[1], radius: 2.6 },
        ],
        probes: PROBES,
    },
    upper: {
        furniture: [
            ...UPPER_TABLE_PLAN.slice(0, 2).map((t) => ({ ...t, id: `party-${t.id}` })),
            { id: 'store-shelving', kind: 'shelf', x: -13.5, z: -2, w: 3.6, d: 0.8, rot: Math.PI / 2 },
            { id: 'store-crates', kind: 'bench', x: -9, z: -2, w: 2, d: 1.2 },
            ...UPPER_TABLE_PLAN.slice(2).map((t) => ({ ...t, id: `meeting-${t.id}` })),
            { id: 'upper-cubicle', kind: 'toilet', x: 4.2, z: -2.4, w: 1.2, d: 1.6 },
            { id: 'upper-basin', kind: 'basin', x: 5.2, z: 0.5, w: 0.8, d: 0.5 },
            { id: 'staff-office-desk', kind: 'desk', x: 10, z: -1, w: 2.4, d: 1.2 },
        ],
        plaques: [
            { text: 'PARTY ROOM', reason: 'BOOK WITH THE COUNTER', x: -1.85, y: 2.7, z: -10.5, rotationY: Math.PI / 2 },
            { text: 'STORE', reason: 'STAFF ONLY · STOCK', x: -1.85, y: 2.7, z: -2, rotationY: Math.PI / 2 },
            { text: 'MEETING ROOM', reason: 'BOOK WITH THE COUNTER', x: 1.85, y: 2.7, z: -8, rotationY: -Math.PI / 2 },
            { text: 'RESTROOMS', reason: 'STAFF & GUESTS', x: 1.85, y: 2.7, z: -1, rotationY: -Math.PI / 2 },
        ],
    },
};

export const MIDNIGHT_LOUNGE_PLACE_ID = 'nightclub-240--240';
export const ECHELON_PLACE_ID = 'fac-skyline-nightclub';
export const ECLIPSE_PLACE_ID = 'fac-eclipse-vip-plaza';

const DANCE_FLOOR: FoodItem = { id: 'dance-floor', kind: 'dancefloor', x: 6.5, z: 9.5, w: 6.4, d: 4.6, solid: false };
const DJ_BOOTH: FoodItem = { id: 'dj-booth', kind: 'dj', x: 8.5, z: 12.2, w: 2.4, d: 1 };
const NIGHT_PLAQUES: FoodPlaque[] = [
    { text: 'BAR STORE', reason: 'STAFF ONLY · STOCK & KEGS', x: -1.85, y: 2.7, z: -4.2, rotationY: Math.PI / 2 },
    { text: 'STAFF ROOM', reason: 'STAFF ONLY · LOCKERS', x: 3.85, y: 2.7, z: -10.5, rotationY: -Math.PI / 2 },
    { text: 'RESTROOMS', reason: 'ASK AT THE BAR', x: 3.85, y: 2.7, z: -4.2, rotationY: -Math.PI / 2 },
];
const NIGHT_UPPER_PLAQUES: FoodPlaque[] = [
    { text: 'VIP BOOTHS', reason: 'BOOK WITH THE HOST', x: -1.85, y: 2.7, z: -10.5, rotationY: Math.PI / 2 },
    { text: 'OFFICE', reason: 'STAFF ONLY · MANAGEMENT', x: -1.85, y: 2.7, z: -2, rotationY: Math.PI / 2 },
    { text: 'LOUNGE', reason: 'BOOK WITH THE HOST', x: 1.85, y: 2.7, z: -8, rotationY: -Math.PI / 2 },
    { text: 'RESTROOMS', reason: 'STAFF & GUESTS', x: 1.85, y: 2.7, z: -1, rotationY: -Math.PI / 2 },
];
const NIGHT_UPPER_FURNITURE = (prefix: string, seating: 'booth' | 'sofa'): FoodItem[] => [
    { id: `${prefix}-seat-1`, kind: seating, x: -10, z: -12.2, w: 2.4, d: 1.2 },
    { id: `${prefix}-seat-2`, kind: seating, x: -6.5, z: -12.2, w: 2.4, d: 1.2 },
    { id: `${prefix}-store`, kind: 'shelf', x: -13.5, z: -2, w: 3.6, d: 0.8, rot: Math.PI / 2 },
    { id: `${prefix}-crates`, kind: 'bench', x: -9, z: -2, w: 2, d: 1.2 },
    { id: `${prefix}-seat-3`, kind: seating, x: 5.2, z: -12.2, w: 2.2, d: 1 },
    { id: `${prefix}-seat-4`, kind: seating, x: 9, z: -12.2, w: 2.2, d: 1 },
    { id: `${prefix}-seat-5`, kind: seating, x: 12.4, z: -12.2, w: 2.2, d: 1 },
    { id: `${prefix}-cubicle`, kind: 'toilet', x: 4.2, z: -2.4, w: 1.2, d: 1.6 },
    { id: `${prefix}-basin`, kind: 'basin', x: 5.2, z: 0.5, w: 0.8, d: 0.5 },
    { id: `${prefix}-office-desk`, kind: 'desk', x: 10, z: -1, w: 2.4, d: 1.2 },
];
const NIGHT_PROBES = PROBES;

export const MIDNIGHT_LOUNGE_PLAN: FoodPlan = {
    placeId: MIDNIGHT_LOUNGE_PLACE_ID,
    signSubtext: 'Late bar · Dancing · Open until 04:00',
    lift: LIFT,
    ground: {
        furniture: [
            { id: 'main-bar', kind: 'bar', x: -0.6, z: 4.6, w: 2.2, d: 1 },
            { id: 'cloakroom', kind: 'counter', x: 3.5, z: 11.6, w: 1.6, d: 0.9 },
            { id: 'booth-1', kind: 'booth', x: 5, z: 4.5, w: 1.6, d: 1.4 },
            { id: 'booth-2', kind: 'booth', x: 9, z: 4.5, w: 1.6, d: 1.4 },
            { id: 'booth-3', kind: 'booth', x: 12.2, z: 5.5, w: 1.6, d: 1.4 },
            { id: 'bar-stool-1', kind: 'stool', x: 1.6, z: 3.6, w: 0.5, d: 0.5, solid: false },
            { id: 'bar-stool-2', kind: 'stool', x: 1.6, z: 5.6, w: 0.5, d: 0.5, solid: false },
            { id: 'bar-back-store', kind: 'appliance', x: -8, z: -9, w: 6, d: 1.2 },
            DANCE_FLOOR,
            DJ_BOOTH,
        ],
        plaques: NIGHT_PLAQUES,
        stations: [
            { id: 'bar', label: 'BAR · ORDER A DRINK', sublabel: 'Cocktails and beer · Press E to order', x: NIGHT_PROBES.orderStation[0], z: NIGHT_PROBES.orderStation[1], radius: 2.4 },
            { id: 'cloakroom', label: 'CLOAKROOM · CHECK YOUR COAT', sublabel: 'Press E to check in', x: NIGHT_PROBES.hostStation[0], z: NIGHT_PROBES.hostStation[1], radius: 2.6 },
        ],
        probes: NIGHT_PROBES,
    },
    upper: { furniture: NIGHT_UPPER_FURNITURE('midnight', 'booth'), plaques: NIGHT_UPPER_PLAQUES },
};

export const ECHELON_PLAN: FoodPlan = {
    placeId: ECHELON_PLACE_ID,
    signSubtext: 'Lounge · Night club · Open until 02:30',
    lift: LIFT,
    ground: {
        furniture: [
            { id: 'echelon-bar', kind: 'bar', x: -0.6, z: 4.6, w: 2.2, d: 1 },
            { id: 'echelon-cloakroom', kind: 'counter', x: 3.5, z: 11.6, w: 1.6, d: 0.9 },
            { id: 'lounge-sofa-1', kind: 'sofa', x: 5, z: 4.5, w: 2.4, d: 1 },
            { id: 'lounge-sofa-2', kind: 'sofa', x: 9, z: 4.5, w: 2.4, d: 1 },
            { id: 'lounge-sofa-3', kind: 'sofa', x: 12.2, z: 2.6, w: 1, d: 2.4 },
            { id: 'echelon-stool-1', kind: 'stool', x: 1.6, z: 3.6, w: 0.5, d: 0.5, solid: false },
            { id: 'echelon-stool-2', kind: 'stool', x: 1.6, z: 5.6, w: 0.5, d: 0.5, solid: false },
            { id: 'echelon-back-store', kind: 'appliance', x: -8, z: -9, w: 6, d: 1.2 },
            { ...DANCE_FLOOR, id: 'echelon-dance-floor', x: 6.5, z: 9.5 },
            { ...DJ_BOOTH, id: 'echelon-dj' },
        ],
        plaques: NIGHT_PLAQUES,
        stations: [
            { id: 'bar', label: 'BAR · ORDER A DRINK', sublabel: 'Cocktails and beer · Press E to order', x: NIGHT_PROBES.orderStation[0], z: NIGHT_PROBES.orderStation[1], radius: 2.4 },
            { id: 'cloakroom', label: 'CLOAKROOM · CHECK IN', sublabel: 'Press E to check in', x: NIGHT_PROBES.hostStation[0], z: NIGHT_PROBES.hostStation[1], radius: 2.6 },
        ],
        probes: NIGHT_PROBES,
    },
    upper: { furniture: NIGHT_UPPER_FURNITURE('echelon', 'sofa'), plaques: NIGHT_UPPER_PLAQUES },
};

export const ECLIPSE_PLAN: FoodPlan = {
    placeId: ECLIPSE_PLACE_ID,
    signSubtext: 'VIP lounge · Valet parking · Open until 02:30',
    lift: LIFT,
    ground: {
        furniture: [
            { id: 'eclipse-bar', kind: 'bar', x: -0.6, z: 4.6, w: 2.2, d: 1 },
            { id: 'valet-desk', kind: 'counter', x: 3.5, z: 11.6, w: 1.6, d: 0.9 },
            { id: 'vip-booth-1', kind: 'booth', x: 5, z: 4.5, w: 1.6, d: 1.4 },
            { id: 'vip-booth-2', kind: 'booth', x: 9, z: 4.5, w: 1.6, d: 1.4 },
            { id: 'vip-sofa', kind: 'sofa', x: 12.2, z: 2.6, w: 1, d: 2.4 },
            { id: 'eclipse-back-store', kind: 'appliance', x: -8, z: -9, w: 6, d: 1.2 },
            { ...DANCE_FLOOR, id: 'eclipse-dance-floor', x: 8, z: 10, w: 4, d: 3 },
            { ...DJ_BOOTH, id: 'eclipse-dj' },
        ],
        plaques: NIGHT_PLAQUES,
        stations: [
            { id: 'vip-bar', label: 'VIP BAR · ORDER', sublabel: 'Premium spirits · Press E to order', x: NIGHT_PROBES.orderStation[0], z: NIGHT_PROBES.orderStation[1], radius: 2.4 },
            { id: 'valet', label: 'VALET & VIP HOST · CHECK IN', sublabel: 'Press E for the host', x: NIGHT_PROBES.hostStation[0], z: NIGHT_PROBES.hostStation[1], radius: 2.6 },
        ],
        probes: NIGHT_PROBES,
    },
    upper: { furniture: NIGHT_UPPER_FURNITURE('eclipse', 'booth'), plaques: NIGHT_UPPER_PLAQUES },
};

export const FOOD_PLANS: readonly FoodPlan[] = [HARBOR_PLAN, CAFE_PLAN, MIDNIGHT_LOUNGE_PLAN, ECHELON_PLAN, ECLIPSE_PLAN];

export function getFoodPlan(placeId: string | null | undefined): FoodPlan | undefined {
    return FOOD_PLANS.find((p) => p.placeId === placeId);
}
