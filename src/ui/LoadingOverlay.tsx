import { Building2 } from 'lucide-react';

export interface LoadingOverlayProps {
    variant?: 'scene' | 'panel';
    label?: string;
}

export function LoadingOverlay({ variant = 'scene', label }: LoadingOverlayProps) {
    if (variant === 'panel') {
        return (
            <div
                role="status"
                aria-live="polite"
                className="pointer-events-none fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded border border-amber-400/35 bg-[#090d16]/95 px-4 py-2 text-xs font-medium tracking-wider text-amber-200 shadow-lg"
            >
                {label ?? 'Loading view…'}
            </div>
        );
    }

    return (
        <div
            role="status"
            aria-live="polite"
            className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#080c14] px-6 text-center text-slate-100"
        >
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-400/10 text-amber-300">
                <Building2 className="h-7 w-7 animate-pulse motion-reduce:animate-none" aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-bold tracking-[0.14em] text-white uppercase">
                FreeCity
            </h2>
            <p className="mt-2 max-w-sm text-sm text-slate-300">
                {label ?? 'Preparing streets, buildings, vehicles, and city interiors…'}
            </p>
            <div className="mt-5 h-1 w-48 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                <div className="h-full w-2/3 animate-pulse rounded-full bg-amber-400 motion-reduce:animate-none" />
            </div>
        </div>
    );
}
