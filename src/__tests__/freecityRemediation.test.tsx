import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import * as THREE from 'three';
import {
    GAME_STATE_VERSION,
    migratePersistedGameState,
    useGameStore,
} from '../store/useGameStore';
import {
    clearedLocomotionFlags,
    derivePlayerMode,
    MODE_BADGE_LABELS,
    MODE_CONTROL_HINTS,
} from '../store/playerModeMachine';
import { ModalDialog } from '../ui/shared/ModalDialog';
import { TouchControls } from '../ui/TouchControls';
import { SettingsMenu } from '../ui/SettingsMenu';
import { SpeechBubblesOverlay, syncOutdoorSpeechBubbles } from '../social/SpeechBubbles';
import { resetConversations, updateConversations } from '../social/conversationDirector';
import { livePedestrians } from '../vehicles/liveMotion';

describe('FreeCity UI/UX & architecture remediations', () => {
    afterEach(() => {
        cleanup();
        useGameStore.setState({
            introPlaying: true,
            isPaused: false,
            isMapOpen: false,
            websiteOverlay: null,
            activeExhibit: null,
            webglContextLost: false,
            activeVehicleId: null,
            activeInteriorId: null,
            activePrompt: null,
            helicopterActive: false,
            towerClimbMode: 'none',
            touchMove: [0, 0],
            touchSprint: false,
            touchBrake: false,
            touchJump: false,
            pendingJumpTrigger: 0,
        });
    });

    it('keeps high quality locked across persisted migration and quality preset requests', () => {
        expect(GAME_STATE_VERSION).toBe(2);
        const migrated = migratePersistedGameState(
            {
                quality: 'LOW',
                autoQuality: true,
                shadowsEnabled: false,
                antiAliasing: false,
                renderScale: 0.75,
            },
            1,
        );
        expect(migrated.quality).toBe('HIGH');
        expect(migrated.autoQuality).toBe(false);
        expect(migrated.shadowsEnabled).toBe(true);
        expect(migrated.antiAliasing).toBe(true);
        expect(migrated.renderScale).toBe(1);
        expect(migrated.favorites).toEqual([]);
        expect(migrated.recentPlaces).toEqual([]);

        useGameStore.getState().applyQualityPreset('LOW', true);
        const st = useGameStore.getState();
        expect(st.quality).toBe('HIGH');
        expect(st.shadowsEnabled).toBe(true);
        expect(st.antiAliasing).toBe(true);
        expect(st.renderScale).toBe(1);
        expect(st.autoQuality).toBe(false);
    });

    it('derives mutually exclusive locomotion modes and clears transient locomotion flags', () => {
        expect(
            derivePlayerMode({
                activeInteriorId: 'personal-hq',
                helicopterActive: false,
                activeVehicleId: 'car-1',
                ridingFerris: false,
                boatingActive: false,
                swimmingActive: false,
                surfingActive: false,
                slidingWaterSlide: false,
                towerClimbMode: 'none',
                activeWorkout: null,
                seatedLabel: null,
            }),
        ).toBe('interior');

        const drivingMode = derivePlayerMode({
            activeInteriorId: null,
            helicopterActive: false,
            activeVehicleId: 'car-1',
            ridingFerris: false,
            boatingActive: false,
            swimmingActive: false,
            surfingActive: false,
            slidingWaterSlide: false,
            towerClimbMode: 'none',
            activeWorkout: null,
            seatedLabel: null,
        });
        expect(drivingMode).toBe('driving');
        expect(MODE_BADGE_LABELS[drivingMode]).toBe('Driving Vehicle');
        expect(MODE_CONTROL_HINTS[drivingMode].some((h) => h.keys === 'F')).toBe(true);

        const cleared = clearedLocomotionFlags();
        expect(cleared.boatingActive).toBe(false);
        expect(cleared.swimmingActive).toBe(false);
        expect(cleared.helicopterActive).toBe(false);
        expect(cleared.towerClimbMode).toBe('none');
    });

    it('renders TouchControls with semantic joystick group, Jump, and View toggle and resets on pointer cancel', () => {
        useGameStore.setState({ introPlaying: false, isPaused: false, isMapOpen: false });
        render(<TouchControls />);

        expect(screen.getByRole('region', { name: /Touch gameplay controls/i })).toBeTruthy();
        expect(screen.getByRole('group', { name: /Movement joystick/i })).toBeTruthy();

        const jumpBtn = screen.getByRole('button', { name: /^Jump$/i });
        fireEvent.pointerDown(jumpBtn);
        expect(useGameStore.getState().touchJump).toBe(true);
        fireEvent.pointerCancel(jumpBtn);
        expect(useGameStore.getState().touchJump).toBe(false);

        const viewBtn = screen.getByRole('button', { name: /Switch camera perspective/i });
        const initialView = useGameStore.getState().cameraPerspective;
        fireEvent.click(viewBtn);
        expect(useGameStore.getState().cameraPerspective).not.toBe(initialView);
    });

    it('implements accessible modal dialog semantics and Escape dismissal in ModalDialog', () => {
        const onClose = vi.fn();
        render(
            <ModalDialog open onClose={onClose} label="Sample Inspector Dialog">
                <div>
                    <button type="button">Primary Action</button>
                </div>
            </ModalDialog>,
        );

        const dialog = screen.getByRole('dialog', { name: 'Sample Inspector Dialog' });
        expect(dialog.getAttribute('aria-modal')).toBe('true');

        fireEvent.keyDown(document, { key: 'Escape' });
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('enforces 3D-only runtime without any 2D fallback mode or switcher in SettingsMenu or store', () => {
        expect('accessible2dMode' in useGameStore.getState()).toBe(false);
        const migrated = migratePersistedGameState({ accessible2dMode: true } as unknown as Record<string, unknown>, 1);
        expect('accessible2dMode' in migrated).toBe(false);

        useGameStore.setState({ isPaused: true, introPlaying: false });
        render(<SettingsMenu />);
        expect(screen.queryByRole('button', { name: /2D/i })).toBeNull();
        expect(screen.queryByText(/2D City Mode/i)).toBeNull();
    });

    it('keeps NPC speech bubbles registered and visible across StrictMode mounts and conversation advances', () => {
        resetConversations();
        useGameStore.setState({ introPlaying: false, activeInteriorId: null });
        livePedestrians.x[0] = 0;
        livePedestrians.z[0] = 0;
        livePedestrians.knockTimer[0] = 0;
        livePedestrians.hidden[0] = 0;
        livePedestrians.x[1] = 2.0;
        livePedestrians.z[1] = 0;
        livePedestrians.knockTimer[1] = 0;
        livePedestrians.hidden[1] = 0;
        livePedestrians.x[2] = 0;
        livePedestrians.z[2] = 200;
        livePedestrians.knockTimer[2] = 0;
        livePedestrians.hidden[2] = 0;
        livePedestrians.x[3] = 2.0;
        livePedestrians.z[3] = 200;
        livePedestrians.knockTimer[3] = 0;
        livePedestrians.hidden[3] = 0;

        render(
            <StrictMode>
                <SpeechBubblesOverlay />
            </StrictMode>,
        );

        act(() => {
            updateConversations(0.6, 2, 0, 0, () => 0.1);
        });

        const cam = new THREE.PerspectiveCamera(60, 1280 / 800, 0.25, 2800);
        cam.position.set(1, 2.2, 8);
        cam.lookAt(1, 1.5, 0);
        syncOutdoorSpeechBubbles(cam, 1280, 800);

        const bubblesAfterFirst = document.querySelectorAll('.npc-bubble');
        expect(bubblesAfterFirst.length).toBeGreaterThanOrEqual(1);
        const firstRoot = bubblesAfterFirst[0].parentElement as HTMLElement;
        expect(firstRoot.style.visibility).toBe('visible');
        expect(bubblesAfterFirst[0].textContent?.trim().length).toBeGreaterThan(3);

        act(() => {
            updateConversations(0.6, 4, 0, 0, () => 0.1);
        });
        syncOutdoorSpeechBubbles(cam, 1280, 800);
        expect(firstRoot.style.visibility).toBe('visible');
    });
});
