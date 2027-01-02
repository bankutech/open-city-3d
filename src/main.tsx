import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/oswald/600.css';
import '@fontsource/oswald/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import './index.css';

const CompactRegionApp = lazy(() => import('./region/CompactRegionApp'));
const ClassicApp = lazy(() => import('./App').then((m) => ({ default: m.App })));
const isCompactRegion =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('region') === 'compact';

// Dev-only inspection hook: lets the local QA tooling position the player at a
// building entrance to check geometry. Stripped from production builds.
if (import.meta.env.DEV && !isCompactRegion) {
    void import('./store/useGameStore').then(({ useGameStore }) => {
        (window as unknown as { __freecityStore?: typeof useGameStore }).__freecityStore = useGameStore;
    });
}
const nativeWarn = console.warn.bind(console);
console.warn = (...args: unknown[]) => {
    if (typeof args[0] === 'string' && args[0].includes('THREE.Clock'))
        return;
    nativeWarn(...args);
};
createRoot(document.getElementById('root')!).render(<StrictMode>
    {isCompactRegion ? (
      <Suspense fallback={<div className="flex h-screen w-screen items-center justify-center bg-slate-950 font-mono text-xs uppercase tracking-widest text-slate-300">Loading Compact Region...</div>}>
        <CompactRegionApp />
      </Suspense>
    ) : (
      <Suspense fallback={null}>
        <ClassicApp />
      </Suspense>
    )}
  </StrictMode>);
