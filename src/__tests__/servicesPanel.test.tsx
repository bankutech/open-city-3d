import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { PlaceDetailsPanel } from '../ui/PlaceDetailsPanel';
import { useGameStore } from '../store/useGameStore';
import { useServicesStore } from '../store/useServicesStore';
vi.mock('zustand', async (importOriginal) => {
    const actual = await importOriginal<typeof import('zustand')>();
    const wrap = (store: any) => {
        const hook = (sel?: (st: any) => unknown) => (typeof sel === 'function' ? sel(store.getState()) : store.getState());
        return Object.assign(hook, store);
    };
    return {
        ...actual,
        create: ((...args: unknown[]) => {
            const created: any = (actual.create as any)(...args);
            if (typeof created === 'function' && !('getState' in created)) {
                return (fn: unknown) => wrap(created(fn));
            }
            return wrap(created);
        }) as typeof actual.create,
    };
});
function placeWith(subType: string) {
    const p = ALL_CITY_PLACES.find((x) => x.subType === subType);
    if (!p)
        throw new Error(`no place with subtype ${subType}`);
    return p;
}
function renderFor(placeId: string) {
    useGameStore.setState({ selectedPlaceId: placeId, introPlaying: false, isMapOpen: false, isPaused: false, activeInteriorId: null });
    return renderToStaticMarkup(<PlaceDetailsPanel />);
}
describe('services panel shows the right actions for each place', () => {
    it('a petrol pump offers a fill-up', () => {
        const html = renderFor(placeWith('petrol-pump').id);
        expect(html).toContain('Services');
        expect(html).toContain('Fill up');
    });
    it('a hotel shows check-in only once a booking exists', () => {
        const hotel = placeWith('hotel');
        useServicesStore.setState({ bookings: [] });
        expect(renderFor(hotel.id)).not.toContain('Check in and sleep');
        useServicesStore.setState({
            bookings: [{ id: 'b1', label: 'Room', kind: 'booking', placeName: hotel.name, priceDollars: 120, createdAt: 0, reference: 'BOO-1' }],
        });
        expect(renderFor(hotel.id)).toContain('Check in and sleep');
    });
    it('a court shows outstanding fines', () => {
        useGameStore.setState({ unpaidFines: 250 });
        const html = renderFor(placeWith('court').id);
        expect(html).toContain('Outstanding fines: $250');
        expect(html).toContain('Pay outstanding fines');
    });
    it('a hospital shows its services, including outpatient registration', () => {
        const html = renderFor(placeWith('government-hospital').id);
        expect(html).toContain('>Services<');
        expect(html).toContain('Outpatient registration');
    });
});
