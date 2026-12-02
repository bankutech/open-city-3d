import { useEffect, useRef, type ReactNode } from 'react';

export interface ModalDialogProps {
    open: boolean;
    onClose: () => void;
    label: string;
    children: ReactNode;
    zIndexClass?: string;
    backdropClass?: string;
    containerClass?: string;
    fullScreenMobile?: boolean;
}

const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(root: HTMLElement | null): HTMLElement[] {
    if (!root) return [];
    return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => !el.hasAttribute('aria-hidden') && el.offsetParent !== null,
    );
}

export function ModalDialog({
    open,
    onClose,
    label,
    children,
    zIndexClass = 'z-40',
    backdropClass = 'bg-black/75',
    containerClass = '',
    fullScreenMobile = true,
}: ModalDialogProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const previousFocusRef = useRef<HTMLElement | null>(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    useEffect(() => {
        if (!open) return;

        previousFocusRef.current =
            typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;

        const frameId = requestAnimationFrame(() => {
            const focusables = getFocusableElements(containerRef.current);
            if (focusables.length > 0) {
                focusables[0].focus();
            } else {
                containerRef.current?.focus();
            }
        });

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                onCloseRef.current();
                return;
            }
            if (e.key === 'Tab') {
                const focusables = getFocusableElements(containerRef.current);
                if (focusables.length === 0) {
                    e.preventDefault();
                    containerRef.current?.focus();
                    return;
                }
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                const active = document.activeElement;
                if (e.shiftKey) {
                    if (active === first || !containerRef.current?.contains(active)) {
                        e.preventDefault();
                        last.focus();
                    }
                } else {
                    if (active === last || !containerRef.current?.contains(active)) {
                        e.preventDefault();
                        first.focus();
                    }
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown, true);
        return () => {
            cancelAnimationFrame(frameId);
            window.removeEventListener('keydown', handleKeyDown, true);
            const prev = previousFocusRef.current;
            previousFocusRef.current = null;
            if (prev && prev.isConnected) {
                prev.focus();
            }
        };
    }, [open]);

    if (!open) return null;

    return (
        <div
            className={`pointer-events-auto fixed inset-0 ${zIndexClass} flex items-center justify-center ${backdropClass} p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] sm:p-5 ${
                fullScreenMobile ? 'max-sm:p-0' : ''
            }`}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) {
                    onCloseRef.current();
                }
            }}
        >
            <div
                ref={containerRef}
                tabIndex={-1}
                className={`focus:outline-none ${
                    fullScreenMobile
                        ? 'max-sm:h-[100dvh] max-sm:max-h-[100dvh] max-sm:w-full max-sm:max-w-none max-sm:rounded-none'
                        : ''
                } ${containerClass}`}
            >
                {children}
            </div>
        </div>
    );
}
