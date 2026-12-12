import { ActionType } from "./action-type";

export type KeyModifier = "control" | "shift" | "alt" | "meta";

export interface KeyChord {
    modifiers: KeyModifier[];
    key: string;
}

export type PadAction =
    | { kind: "none" }
    | { kind: "keybind"; chord: KeyChord | null }
    | { kind: "soundboard"; source: string | null }
    | { kind: "command"; command: string | null };

export type GridPosition = { kind: "grid"; x: number; y: number };
export type ControlPosition = { kind: "control"; index: number };
export type PadPosition = GridPosition | ControlPosition;

export interface Pad {
    color: PadColor;
    position: PadPosition;
    label: string;
    action: PadAction;
}

export function createPad(position: PadPosition): Pad {
    return {
        color: PadColor.OFF,
        position,
        label: "",
        action: { kind: "none" },
    };
}

// TODO: Make configurable based on which model used
export function createInitialGridPads(): Pad[] {
    return Array.from({ length: 9 * 8 }, (_, index) => createPad({
        kind: "grid",
        x: index % 9,
        y: Math.floor(index / 9),
    }));
}

export function createInitialControlPads(): Pad[] {
    return Array.from({ length: 8 }, (_, index) => createPad({ kind: "control", index }));
}

export function actionTypeToAction(kind: ActionType): PadAction {
    switch (kind) {
        case "none":
            return { kind };
        case "keybind":
            return { kind, chord: null };
        case "soundboard":
            return { kind, source: null };
        case "command":
            return { kind, command: null };
    }
}

export function padPositionKey(position: PadPosition): string {
    return position.kind === "grid"
        ? `grid:${position.x}:${position.y}`
        : `control:${position.index}`;
}

export enum PadColor {
    OFF = "off",
    DIM_RED = "dim_red",
    RED = "red",
    DIM_GREEN = "dim_green",
    GREEN = "green",
    ORANGE = "orange",
    AMBER = "amber",
    YELLOW = "yellow",
}

export function padColorToCssVar(padColor: PadColor): string {
    return `var(--${padColor.toString()})`;
}

export function padColorToHex(padColor: PadColor): string {
    switch (padColor) {
        case PadColor.OFF:
            return "#000000";
        case PadColor.RED:
            return "#df2222";
        case PadColor.GREEN:
            return "#8dcc33";
        case PadColor.AMBER:
            return "#ffa012";
        case PadColor.DIM_GREEN:
            return "#73802a";
        case PadColor.DIM_RED:
            return "#830505";
        case PadColor.ORANGE:
            return "#ff7300";
        case PadColor.YELLOW:
            return "#ffaa00";
    }
}
