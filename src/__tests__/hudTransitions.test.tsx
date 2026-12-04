// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { useGameStore } from '../store/useGameStore';
import { HUD } from '../ui/HUD';

describe('HUD state transitions', () => {
    afterEach(() => {
        cleanup();
        useGameStore.setState({
            introPlaying: true,
            photoMode: false,
            isPaused: false,
            isMapOpen: false,
            websiteOverlay: null,
            activeVehicleId: null,
            activeInteriorId: null,
        });
    });

    it('transitions cleanly across introPlaying, gameplay, and photoMode without hook-order errors', () => {
        useGameStore.setState({ introPlaying: true, photoMode: false });
        const { container } = render(<HUD />);
        expect(container.innerHTML).toBe('');

        act(() => {
            useGameStore.setState({ introPlaying: false, photoMode: false });
        });
        expect(container.innerHTML).toContain('Open full screen city map');

        act(() => {
            useGameStore.setState({ photoMode: true });
        });
        expect(container.innerHTML).toContain('Photo Mode');

        act(() => {
            useGameStore.setState({ photoMode: false });
        });
        expect(container.innerHTML).toContain('Open full screen city map');
    });
});
