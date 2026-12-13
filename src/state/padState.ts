import { Pad, PadPosition, createInitialControlPads, createInitialGridPads, padPositionKey } from "../models/pad";

export interface PadState {
    controlPads: Pad[];
    gridPads: Pad[];
    selectedGridIndices: number[];
}

export type PadStateEvent =
    | { type: "select-grid-pad"; index: number }
    | { type: "toggle-grid-pad"; index: number }
    | { type: "update-pads"; indices: number[]; patch: Partial<Pick<Pad, "color" | "label" | "action">> };

export function createInitialPadState(): PadState {
    return {
        controlPads: createInitialControlPads(),
        gridPads: createInitialGridPads(),
        selectedGridIndices: [],
    };
}

export function padStateReducer(state: PadState, event: PadStateEvent): PadState {
    switch (event.type) {
        case "select-grid-pad":
            return { ...state, selectedGridIndices: [event.index] };
        case "toggle-grid-pad":
            return {
                ...state,
                selectedGridIndices: state.selectedGridIndices.includes(event.index)
                    ? state.selectedGridIndices.filter((index) => index !== event.index)
                    : [...state.selectedGridIndices, event.index],
            };
        case "update-pads": {
            const selectedIndices = new Set(event.indices);
            return {
                ...state,
                gridPads: state.gridPads.map((pad, index) =>
                    selectedIndices.has(index) ? { ...pad, ...event.patch } : pad,
                ),
            };
        }
    }
}

export function getPadAtPosition(state: PadState, position: PadPosition): Pad | undefined {
    const pads = position.kind === "grid" ? state.gridPads : state.controlPads;
    const key = padPositionKey(position);
    return pads.find((pad) => padPositionKey(pad.position) === key);
}

