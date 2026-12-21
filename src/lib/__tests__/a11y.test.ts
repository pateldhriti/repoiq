import { describe, expect, it, vi } from "vitest";
import type { KeyboardEvent } from "react";
import { activateOnEnterOrSpace } from "@/lib/a11y";

function keyEvent(key: string, fromChild = false) {
    const currentTarget = {};
    const target = fromChild ? {} : currentTarget;
    return { key, target, currentTarget, preventDefault: vi.fn() } as unknown as KeyboardEvent<HTMLDivElement> & {
        preventDefault: ReturnType<typeof vi.fn>;
    };
}

describe("activateOnEnterOrSpace", () => {
    it.each(["Enter", " "])("runs the action and prevents scrolling for %j", (key) => {
        const action = vi.fn();
        const event = keyEvent(key);

        activateOnEnterOrSpace<HTMLDivElement>(action)(event);

        expect(action).toHaveBeenCalledTimes(1);
        expect(event.preventDefault).toHaveBeenCalled();
    });

    it.each(["Tab", "Escape", "a", "ArrowDown"])("ignores %j", (key) => {
        const action = vi.fn();
        const event = keyEvent(key);

        activateOnEnterOrSpace<HTMLDivElement>(action)(event);

        expect(action).not.toHaveBeenCalled();
        expect(event.preventDefault).not.toHaveBeenCalled();
    });

    it("ignores key presses that bubble up from child elements", () => {
        const action = vi.fn();
        const event = keyEvent("Enter", true);

        activateOnEnterOrSpace<HTMLDivElement>(action)(event);

        expect(action).not.toHaveBeenCalled();
        expect(event.preventDefault).not.toHaveBeenCalled();
    });
});
