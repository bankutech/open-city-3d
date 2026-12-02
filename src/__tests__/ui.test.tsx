import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
vi.mock('zustand', async (importOriginal) => {
    const actual = await importOriginal<typeof import('zustand')>();
    return {
        ...actual,
        create: ((...args: unknown[]) => {
            const created = (actual.create as (...a: unknown[]) => unknown)(...args);
            if (typeof created === 'function' && !('getState' in created)) {
                return (fn: unknown) => {
                    const store = (created as (f: unknown) => ((s?: (st: unknown) => unknown) => unknown) & {
                        getState: () => unknown;
                    })(fn);
                    const hook = (sel?: (st: unknown) => unknown) => typeof sel === 'function' ? sel(store.getState()) : store.getState();
                    return Object.assign(hook, store);
                };
            }
            const store = created as ((s?: (st: unknown) => unknown) => unknown) & {
                getState: () => unknown;
            };
            const hook = (sel?: (st: unknown) => unknown) => typeof sel === 'function' ? sel(store.getState()) : store.getState();
            return Object.assign(hook, store);
        }) as typeof actual.create,
    };
});
import { INITIAL_PARKED_VEHICLES } from '../config/cityLayout';
import { useGameStore } from '../store/useGameStore';
import { IntroCinematicOverlay } from '../ui/IntroCinematic';
import { HUD } from '../ui/HUD';
import { FullMapModal } from '../ui/FullMapModal';
import { SettingsMenu } from '../ui/SettingsMenu';
import { WebsiteBrowserModal } from '../ui/WebsiteBrowserModal';
import { TouchControls } from '../ui/TouchControls';
describe('UI component rendering & accessibility markup', () => {
    afterEach(() => {
        useGameStore.setState({
            introPlaying: true,
            isPaused: false,
            isMapOpen: false,
            websiteOverlay: null,
            activeVehicleId: null,
            activeInteriorId: null,
            activeNpcDialogue: null,
        });
    });
    it('renders IntroCinematicOverlay with Enter City action, landing audio controls, and accessible regions', () => {
        useGameStore.setState({ introPlaying: true });
        const html = renderToStaticMarkup(<IntroCinematicOverlay />);
        expect(html).toContain('FreeCity Introduction');
        expect(html).toContain('Enter City');
        expect(html).toContain('Enable landing soundtrack');
        expect(html).toContain('Play Music');
        expect(html).toContain('Switch soundtrack station');
        expect(html).toContain('MERIDIAN LO-FI');
        expect(html).toContain('ENTER');
        expect(html).toContain('SECTOR 01');
    });
    it('renders HUD in-city with radar button, Log button, Settings button, and driving telemetry', () => {
        useGameStore.setState({
            introPlaying: false,
            isPaused: false,
            isMapOpen: false,
            websiteOverlay: null,
            activeInteriorId: null,
            activeVehicleId: INITIAL_PARKED_VEHICLES[0].id,
            vehicleSpeedKmh: 84,
            vehicleGear: '3',
        });
        const html = renderToStaticMarkup(<HUD />);
        expect(html).toContain('Open full screen city map');
        expect(html).toContain('Open portfolio and resume');
        expect(html).toContain('Toggle city resident dialogue log');
        expect(html).toContain('Open settings and world menu');
        expect(html).toContain('84');
        expect(html).toContain('KM/H');
        expect(html).not.toContain('backdrop-blur');
    });
    it('renders FullMapModal and SettingsMenu cleanly when opened', () => {
        useGameStore.setState({ introPlaying: false, isMapOpen: true, isPaused: false });
        const mapHtml = renderToStaticMarkup(<FullMapModal />);
        expect(mapHtml).toContain('role="dialog"');
        expect(mapHtml).toContain('aria-modal="true"');
        expect(mapHtml).toContain('Search city');
        expect(mapHtml).toContain('City Districts');
        expect(mapHtml).toContain('Times Square');
        expect(mapHtml).toContain('Mega Airport');
        expect(mapHtml).toContain('Drift Raceway');
        useGameStore.setState({ isMapOpen: false, isPaused: true });
        const settingsHtml = renderToStaticMarkup(<SettingsMenu />);
        expect(settingsHtml).toContain('role="dialog"');
        expect(settingsHtml).toContain('Audio &amp; Radio');
        expect(settingsHtml).toContain('Graphics');
        expect(settingsHtml).toContain('Weather');
    });
    it('renders WebsiteBrowserModal tabs including Contact validation controls, Cinema showreels, and Soundstage', () => {
        useGameStore.setState({
            introPlaying: false,
            websiteOverlay: {
                title: 'Sagnik Mitra — HQ',
                subtitle: 'Portfolio & Engineering Hub',
                kind: 'portfolio-section',
                section: 'contact',
                url: 'https://github.com/bankutech',
            },
        });
        const contactHtml = renderToStaticMarkup(<WebsiteBrowserModal />);
        expect(contactHtml).toContain('Copy Email');
        expect(contactHtml).toContain('Submit Inquiry');
        expect(contactHtml.toLowerCase()).toContain('novalidate');
        useGameStore.setState({
            websiteOverlay: {
                title: 'Meridian IMAX Cinema',
                subtitle: 'Harbour Film House',
                kind: 'cinema',
                url: 'https://vimeo.com',
            },
        });
        const cinemaHtml = renderToStaticMarkup(<WebsiteBrowserModal />);
        expect(cinemaHtml).toContain('Meridian Waterfront Dusk Reel');
        expect(cinemaHtml).toContain('https://www.youtube.com/embed/Wb8Tq_HD4E8');
        expect(cinemaHtml).toContain('loop=1');
        expect(cinemaHtml).toContain('playlist=Wb8Tq_HD4E8');
        useGameStore.setState({
            websiteOverlay: {
                title: 'Soundstage FM',
                subtitle: 'Live City Broadcast',
                kind: 'soundstage',
                url: 'https://open.spotify.com',
            },
        });
        const soundHtml = renderToStaticMarkup(<WebsiteBrowserModal />);
        expect(soundHtml).toContain('Meridian Lo-Fi');
        const touchHtml = renderToStaticMarkup(<TouchControls />);
        expect(typeof touchHtml).toBe('string');
        useGameStore.setState({
            introPlaying: false,
            isPaused: false,
            isMapOpen: false,
            websiteOverlay: null,
            activeInteriorId: null,
            activeVehicleId: null,
            activeNpcDialogue: {
                npcIndex: 0,
                name: 'Maya',
                role: 'barista',
                mood: 'cheerful',
                isResident: true,
                text: 'Coffee is fresh on the plaza!',
                turn: 0,
            },
        });
        const npcHtml = renderToStaticMarkup(<HUD />);
        expect(npcHtml).toContain('Dialogue with Maya');
        expect(npcHtml).toContain('Area Tip');
        expect(npcHtml).toContain('Coffee is fresh on the plaza!');
    });
});
