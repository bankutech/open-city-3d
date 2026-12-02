import { audioEngine } from '../audio/AudioEngine';
import { useGameStore } from '../store/useGameStore';
import { useMeridianRental } from '../rental/useMeridianRental';
import { rentalDurationById } from '../rental/meridianFleet';
import type { InteriorStation } from '../interiors/PersonalHQInterior';

const LIFT_POS: [number, number, number] = [0, 0, -11.4];
const BAY_POSITION: [number, number, number] = [0, 0, 10.6];

export function buildMeridianStations(floor: number): InteriorStation[] {
    const rental = () => useMeridianRental.getState();
    const lift = (target: number, label: string): InteriorStation => ({
        id: `meridian-lift-${floor}-${target}`,
        position: LIFT_POS,
        key: 'E',
        label,
        sublabel: 'Elevator serves every Meridian floor',
        interactRadius: 2.9,
        onActivate: () => {
            audioEngine.playElevatorChime();
            rental().setFloor(target);
        },
    });
    if (floor === 1) {
        return [
            {
                id: 'meridian-collection',
                position: BAY_POSITION,
                key: 'E',
                label: 'BROWSE VEHICLE COLLECTION',
                sublabel: 'Compare the Meridian fleet and book a rental',
                interactRadius: 2.6,
                onActivate: () => {
                    audioEngine.playUiConfirm();
                    rental().openPanel('catalog');
                },
            },
            {
                id: 'meridian-return-desk',
                position: [-8.4, 0, 10.4],
                key: 'E',
                label: 'RETURN RENTAL',
                sublabel: 'Hand back the keys and settle the account',
                interactRadius: 2.3,
                onActivate: () => {
                    audioEngine.playUiConfirm();
                    rental().openPanel('return');
                },
            },
            {
                id: 'meridian-delivery-bay',
                position: [6.6, 0, 10.4],
                key: 'E',
                label: 'DELIVERY BAY',
                sublabel: 'Collect a booked vehicle outside the south doors',
                interactRadius: 2.2,
                onActivate: () => {
                    const result = rental().handOver();
                    audioEngine.playUiConfirm();
                    useGameStore.getState().setRewardToast(result.message);
                },
            },
            lift(2, 'LIFT · FLOOR 2 EXECUTIVE LOUNGE'),
        ];
    }
    if (floor === 2) {
        return [
            {
                id: 'meridian-consultant',
                position: [9.4, 0, 7.4],
                key: 'E',
                label: 'SPEAK TO RENTAL CONSULTANT',
                sublabel: 'Categories, comparison and booking',
                interactRadius: 2.4,
                onActivate: () => {
                    audioEngine.playUiConfirm();
                    rental().openPanel('catalog');
                },
            },
            lift(3, 'LIFT · FLOOR 3 PREMIUM SELECTION'),
            lift(1, 'LIFT · GROUND SHOWROOM'),
        ];
    }
    if (floor === 3) {
        return [
            {
                id: 'meridian-compare',
                position: [0, 0, 9.2],
                key: 'E',
                label: 'COMPARE VEHICLES',
                sublabel: 'Specifications, seats and price side by side',
                interactRadius: 2.4,
                onActivate: () => {
                    audioEngine.playUiConfirm();
                    rental().openPanel('catalog');
                },
            },
            lift(4, 'LIFT · FLOOR 4 OPERATIONS'),
            lift(1, 'LIFT · GROUND SHOWROOM'),
        ];
    }
    if (floor === 4) {
        return [
            {
                id: 'meridian-fleet-manager',
                position: [-9.4, 0, 7.2],
                key: 'E',
                label: 'SPEAK TO FLEET MANAGER',
                sublabel: 'Availability across the ten-car collection',
                interactRadius: 2.3,
                onActivate: () => {
                    audioEngine.playUiConfirm();
                    const booking = rental().booking;
                    useGameStore.getState().setRewardToast(
                        booking
                            ? `FLEET · ${booking.reference} ON RENT · ${rentalDurationById(booking.durationId).label.toUpperCase()}`
                            : 'FLEET · ALL TEN VEHICLES AVAILABLE',
                    );
                },
            },
            lift(5, 'LIFT · FLOOR 5 SKY DECK'),
            lift(1, 'LIFT · GROUND SHOWROOM'),
        ];
    }
    return [lift(1, 'LIFT · GROUND SHOWROOM')];
}
