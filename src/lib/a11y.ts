import { useEffect, useRef, type KeyboardEvent } from "react";

/**
 * Returns an `onKeyDown` handler that runs `action` on Enter or Space, matching how native
 * buttons behave. Use it on elements given `role="button"` so keyboard users can activate them.
 *
 * Key presses that bubble up from focusable children (e.g. a copy button inside a clickable
 * card) are ignored, so they don't trigger the container's action as well.
 */
export function activateOnEnterOrSpace<T extends Element>(action: () => void) {
    return (event: KeyboardEvent<T>) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            action();
        }
    };
}

/**
 * Calls `onEscape` when the Escape key is pressed while `active` is true.
 * Gives keyboard users the same "dismiss" action that a backdrop click gives mouse users.
 */
export function useEscapeKey(active: boolean, onEscape: () => void) {
    const handlerRef = useRef(onEscape);

    useEffect(() => {
        handlerRef.current = onEscape;
    });

    useEffect(() => {
        if (!active) return;
        const handleKeyDown = (event: globalThis.KeyboardEvent) => {
            if (event.key === "Escape") handlerRef.current();
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [active]);
}
