// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PlaceDetailsPanel } from '../ui/PlaceDetailsPanel';
import { GroceryPanel } from '../ui/GroceryPanel';
import { distanceToFacilityEntrance, getCityPlaceById } from '../config/cityPlaces';
import { WAITER_CALLOUT_TEXT } from '../world/PlazaFoodCourtScene';
import { useGameStore } from '../store/useGameStore';
import { useGroceryStore } from '../store/useGroceryStore';

vi.mock('../audio/AudioEngine', () => ({
  audioEngine: { playUiConfirm: () => {}, playSirenPulse: () => {}, playDoorTransition: () => {} },
}));

beforeEach(() => {
  useGameStore.setState({
    introPlaying: false,
    isMapOpen: false,
    isPaused: false,
    activeInteriorId: null,
    selectedPlaceId: 'fac-plaza-food-court',
  });
  useGroceryStore.setState({
    cashCents: 5000,
    basket: {},
    inventory: {},
    receipts: [],
    panelOpen: false,
    lastError: null,
  });
});

afterEach(() => cleanup());

describe('Plaza Grand Food Court interaction', () => {
  it('opens shop menu from PlaceDetailsPanel and completes an order cleanly', () => {
    const fc = getCityPlaceById('fac-plaza-food-court');
    expect(fc).toBeDefined();

    render(
      <>
        <PlaceDetailsPanel />
        <GroceryPanel />
      </>,
    );

    const shopBtn = screen.getByRole('button', { name: /Shop at Plaza Grand Food Court/i });
    fireEvent.click(shopBtn);

    expect(useGroceryStore.getState().panelOpen).toBe(true);
    expect(useGroceryStore.getState().activeShop).toBe('restaurant');
    expect(useGroceryStore.getState().activeShopName).toBe('Plaza Grand Food Court');

    const addButtons = screen.getAllByRole('button', { name: /^Add$/i });
    expect(addButtons.length).toBeGreaterThan(0);
    fireEvent.click(addButtons[0]);

    const payBtn = screen.getByRole('button', { name: /Pay and take items/i });
    fireEvent.click(payBtn);

    expect(useGroceryStore.getState().receipts).toHaveLength(1);
    expect(Object.keys(useGroceryStore.getState().inventory).length).toBeGreaterThan(0);
  });

  it('triggers door proximity across the entire wide glass storefront of Plaza Grand Food Court', () => {
    const fc = getCityPlaceById('fac-plaza-food-court')!;
    // Center and left/right glass entrance positions just outside the north wall (z = 83)
    for (const px of [-31, -21, -11]) {
      expect(distanceToFacilityEntrance(px, 82.45, fc)).toBeLessThan(4.8);
    }
    // Sidewalk side of Plaza Grand Blvd should remain out of range until approaching the storefront
    expect(distanceToFacilityEntrance(-21, 70, fc)).toBeGreaterThan(4.8);
    expect(WAITER_CALLOUT_TEXT).toBe('Want food to buy? Come on PLAZA!');
  });
});
