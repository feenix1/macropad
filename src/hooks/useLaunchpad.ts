import { useCallback, useMemo, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { KeyChord, PadColor } from "../models/pad";

export interface LaunchpadConnection {
    isConnected: () => Promise<boolean>;
    connect: () => Promise<boolean>;
    disconnect: () => Promise<boolean>;
    registerListeners: (listeners: LaunchpadEventListeners) => Promise<void>;
    deregisterListeners: () => void;
    lightControlPad: (index: number, padColor: PadColor) => Promise<boolean>;
    lightGridPad: (x: number, y: number, padColor: PadColor) => Promise<boolean>;
    pressKeybind: (chord: KeyChord) => Promise<boolean>;
    releaseKeybind: (chord: KeyChord) => Promise<boolean>;
}

export interface LaunchpadEventListeners {
    onControlPressed: (index: number) => void;
    onControlReleased: (index: number) => void;
    onGridPressed: (x: number, y: number) => void;
    onGridReleased: (x: number, y: number) => void;
}

interface ControlButtonPayload {
    index: number;
}

interface GridButtonPayload {
    x: number;
    y: number;
}

export default function useLaunchpad(): LaunchpadConnection {
    const unlisteners = useRef<UnlistenFn[]>([]);
    const listenerGeneration = useRef(0);

    const isConnected = useCallback(async (): Promise<boolean> => {
        try {
            return await invoke<boolean>("is_connected");
        } catch (error) {
            console.error("isConnected:", error);
            return false;
        }
    }, []);

    const connect = useCallback(async (): Promise<boolean> => {
        try {
            await invoke("connect_launchpad");
            return true;
        } catch (error) {
            console.error("connect:", error);
            return false;
        }
    }, []);

    const disconnect = useCallback(async (): Promise<boolean> => {
        try {
            await invoke("disconnect_launchpad");
            return true;
        } catch (error) {
            console.error("disconnect:", error);
            return false;
        }
    }, []);

    const registerListeners = useCallback(async (listeners: LaunchpadEventListeners): Promise<void> => {
        const generation = ++listenerGeneration.current;
        const results = await Promise.allSettled([
            listen<ControlButtonPayload>("control-button-pressed", (event) => {
                listeners.onControlPressed(event.payload.index);
            }),
            listen<ControlButtonPayload>("control-button-released", (event) => {
                listeners.onControlReleased(event.payload.index);
            }),
            listen<GridButtonPayload>("button-pressed", (event) => {
                listeners.onGridPressed(event.payload.x, event.payload.y);
            }),
            listen<GridButtonPayload>("button-released", (event) => {
                listeners.onGridReleased(event.payload.x, event.payload.y);
            }),
        ]);
        const pending = results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
        const failure = results.find((result) => result.status === "rejected");

        if (generation !== listenerGeneration.current || failure) {
            pending.forEach((unlisten) => unlisten());
            if (failure?.status === "rejected") throw failure.reason;
            return;
        }

        unlisteners.current.forEach((unlisten) => unlisten());
        unlisteners.current = pending;
    }, []);

    const deregisterListeners = useCallback(() => {
        listenerGeneration.current += 1;
        unlisteners.current.forEach((unlisten) => unlisten());
        unlisteners.current = [];
    }, []);

    const lightControlPad = useCallback(async (index: number, color: PadColor): Promise<boolean> => {
        try {
            await invoke("light_control_pad", { index, color: color.toString() });
            return true;
        } catch (error) {
            console.error("lightControlPad:", error);
            return false;
        }
    }, []);

    const lightGridPad = useCallback(async (x: number, y: number, color: PadColor): Promise<boolean> => {
        try {
            await invoke("light_grid_pad", { x, y, color: color.toString() });
            return true;
        } catch (error) {
            console.error("lightGridPad:", error);
            return false;
        }
    }, []);

    const pressKeybind = useCallback(async (chord: KeyChord): Promise<boolean> => {
        try {
            await invoke("press_keybind", { modifiers: chord.modifiers, key: chord.key });
            return true;
        } catch (error) {
            console.error("pressKeybind:", error);
            return false;
        }
    }, []);

    const releaseKeybind = useCallback(async (chord: KeyChord): Promise<boolean> => {
        try {
            await invoke("release_keybind", { modifiers: chord.modifiers, key: chord.key });
            return true;
        } catch (error) {
            console.error("releaseKeybind:", error);
            return false;
        }
    }, []);

    return useMemo(() => ({
        isConnected,
        connect,
        disconnect,
        registerListeners,
        deregisterListeners,
        lightControlPad,
        lightGridPad,
        pressKeybind,
        releaseKeybind,
    }), [
        isConnected,
        connect,
        disconnect,
        registerListeners,
        deregisterListeners,
        lightControlPad,
        lightGridPad,
        pressKeybind,
        releaseKeybind,
    ]);
}
