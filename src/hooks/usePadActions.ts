import { useCallback, useEffect, useMemo, useRef } from "react";
import { KeyChord, PadColor, PadPosition, padPositionKey } from "../models/pad";
import { getPadAtPosition, PadState } from "../state/padState";
import { LaunchpadConnection, LaunchpadEventListeners } from "./useLaunchpad";

interface HeldPad {
    position: PadPosition;
    chord: KeyChord | null;
    press: Promise<boolean> | null;
}

export interface PadActions {
    listeners: LaunchpadEventListeners;
    isPressed: (position: PadPosition) => boolean;
    lightPad: (position: PadPosition, color: PadColor) => void;
    releaseHeldKeybinds: () => void;
}

export default function usePadActions(launchpad: LaunchpadConnection, padState: PadState): PadActions {
    const padStateRef = useRef(padState);
    padStateRef.current = padState;
    const heldPadsRef = useRef(new Map<string, HeldPad>());

    const lightPad = useCallback((position: PadPosition, color: PadColor) => {
        if (position.kind === "grid") {
            void launchpad.lightGridPad(position.x, position.y, color);
        } else {
            void launchpad.lightControlPad(position.index, color);
        }
    }, [launchpad]);

    const handlePadPressed = useCallback((position: PadPosition) => {
        const id = padPositionKey(position);
        if (heldPadsRef.current.has(id)) return;

        const pad = getPadAtPosition(padStateRef.current, position);
        const chord = pad?.action.kind === "keybind" ? pad.action.chord : null;
        const heldPad: HeldPad = { position, chord, press: null };
        heldPadsRef.current.set(id, heldPad);
        lightPad(position, PadColor.YELLOW);
        if (chord) heldPad.press = launchpad.pressKeybind(chord);
    }, [launchpad, lightPad]);

    const handlePadReleased = useCallback((position: PadPosition) => {
        const id = padPositionKey(position);
        const heldPad = heldPadsRef.current.get(id);
        heldPadsRef.current.delete(id);
        if (heldPad?.chord) releaseKeybindWhenReady(heldPad, launchpad);

        const pad = getPadAtPosition(padStateRef.current, position);
        if (pad) lightPad(position, pad.color);
    }, [launchpad, lightPad]);

    const releaseHeldKeybinds = useCallback(() => {
        for (const heldPad of heldPadsRef.current.values()) {
            if (heldPad.chord) releaseKeybindWhenReady(heldPad, launchpad);
            lightPad(
                heldPad.position,
                getPadAtPosition(padStateRef.current, heldPad.position)?.color ?? PadColor.OFF,
            );
        }
        heldPadsRef.current.clear();
    }, [launchpad, lightPad]);

    const isPressed = useCallback((position: PadPosition) => {
        return heldPadsRef.current.has(padPositionKey(position));
    }, []);

    const listeners = useMemo<LaunchpadEventListeners>(() => ({
        onControlPressed: (index) => handlePadPressed({ kind: "control", index }),
        onControlReleased: (index) => handlePadReleased({ kind: "control", index }),
        onGridPressed: (x, y) => handlePadPressed({ kind: "grid", x, y }),
        onGridReleased: (x, y) => handlePadReleased({ kind: "grid", x, y }),
    }), [handlePadPressed, handlePadReleased]);

    useEffect(() => () => releaseHeldKeybinds(), [releaseHeldKeybinds]);

    return useMemo(() => ({ listeners, isPressed, lightPad, releaseHeldKeybinds }), [
        listeners,
        isPressed,
        lightPad,
        releaseHeldKeybinds,
    ]);
}

function releaseKeybindWhenReady(heldPad: HeldPad, launchpad: LaunchpadConnection) {
    const chord = heldPad.chord;
    if (!chord) return;
    void (heldPad.press ?? Promise.resolve(true)).then(() => launchpad.releaseKeybind(chord));
}
