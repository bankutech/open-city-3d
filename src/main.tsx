import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/oswald/600.css';
import '@fontsource/oswald/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import './index.css';
import { App } from './App';

// Dev-only inspection hook: lets the local QA tooling position the player at a
// building entrance to check geometry. Stripped from production builds.
if (import.meta.env.DEV) {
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
    <App />
  </StrictMode>);
