import { useState, type CSSProperties, type ReactNode } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { resolveSafeStorage } from '../../store/safeStorage';
import './hudLayout.css';

const presets = ['Street', 'Cinematic', 'Minimal', 'Standard', 'Simulation', 'HUD off'] as const;
const widgets = ['Status', 'Map', 'Mission', 'Instruments', 'Hints', 'Prompts', 'Reticle'] as const;
type Preset = typeof presets[number];
type Widget = typeof widgets[number];
type Layout = { visible: boolean; scale: number; opacity: number; x: number; y: number };
type Overrides = Partial<Record<Widget, Layout>>;
interface Preferences {
    preset: Preset;
    overrides: Partial<Record<Preset, Overrides>>;
}

export const useHudLayout = create<Preferences>()(persist(
    (): Preferences => ({ preset: 'Street', overrides: {} }),
    { name: 'freecity-hud-v1', storage: createJSONStorage(() => resolveSafeStorage('hud-probe')) },
));

const hidden: Record<Preset, readonly Widget[]> = {
    Street: [],
    Standard: [],
    Cinematic: ['Status', 'Hints', 'Reticle'],
    Minimal: ['Mission', 'Hints', 'Reticle'],
    Simulation: ['Hints'],
    'HUD off': widgets,
};

function layout({ preset, overrides }: Preferences, name: Widget): Layout {
    return overrides[preset]?.[name] ?? {
        visible: !hidden[preset].includes(name),
        scale: preset === 'Minimal' ? 85 : 100,
        opacity: preset === 'Cinematic' ? 85 : 100,
        x: 0, y: 0,
    };
}

export function useNeedsTouchMenu() {
    const status = layout(useHudLayout(), 'Status');
    return !status.visible || status.x !== 0 || status.y !== 0 || status.scale !== 100;
}

export function HudWidget({ name, children }: { name: Widget; children: ReactNode }) {
    const item = layout(useHudLayout(), name);
    if (!item.visible) return null;
    const style = {
        '--hud-scale': item.scale / 100, '--hud-alpha': item.opacity / 100,
        '--hud-x': item.x + 'vw', '--hud-y': item.y + 'vh',
    } as CSSProperties;
    return <div className="hud-widget" data-widget={name} style={style}>{children}</div>;
}

const sliders = [
    ['scale', 'Size', 65, 125], ['opacity', 'Opacity', 20, 100],
    ['x', 'Horizontal', -40, 40], ['y', 'Vertical', -40, 40],
] as const;

export function HudEditor() {
    const state = useHudLayout();
    const { preset, overrides } = state;
    const [widget, select] = useState<Widget>('Map');
    const item = layout(state, widget);
    function change(patch: Partial<Layout>) {
        const updated = { ...overrides[preset], [widget]: { ...item, ...patch } };
        useHudLayout.setState({ overrides: { ...overrides, [preset]: updated } });
    }
    return <details className="rounded-lg border border-white/15 bg-black/20 p-4 text-sm text-slate-100">
        <summary className="cursor-pointer font-semibold">HUD layout · {preset}</summary>
        <div className="mt-4 flex flex-wrap gap-2">
            {presets.map(p => <button type="button" key={p} aria-pressed={p === preset}
                className="rounded bg-white/10 px-3 py-2 text-xs aria-pressed:bg-[#d8bc87] aria-pressed:text-black"
                onClick={() => useHudLayout.setState({ preset: p })}>{p}</button>)}
        </div>
        <div className="my-4 flex items-center justify-between">
            <select aria-label="HUD element" className="rounded bg-slate-800 p-2" value={widget}
                onChange={e => select(e.target.value as Widget)}>
                {widgets.map(w => <option key={w}>{w}</option>)}
            </select>
            <label><input className="accent-[#d8bc87]" type="checkbox" checked={item.visible}
                onChange={e => change({ visible: e.target.checked })}/> Visible</label>
        </div>
        {sliders.map(([key, label, min, max]) => (
            <label key={key} className="mb-2 grid grid-cols-[6rem_1fr_3rem] items-center gap-2 text-xs">
                {label}<input className="w-full accent-[#d8bc87]" type="range" min={min} max={max}
                    disabled={!item.visible} value={item[key]} onChange={e => change({ [key]: e.target.valueAsNumber })}/>
                <span className="text-right tabular-nums">{item[key]}%</span>
            </label>
        ))}
        <button type="button" className="mt-2 text-xs text-[#d8bc87] underline"
            onClick={() => useHudLayout.setState({ overrides: { ...overrides, [preset]: {} } })}>
            Reset {preset} layout
        </button>
    </details>;
}
