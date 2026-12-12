import { Pad, PadPosition, createInitialControlPads, createInitialGridPads, padPositionKey } from "../models/pad";

export interface PadState {
    controlPads: Pad[];
    gridPads: Pad[];
    selectedGridIndices: number[];
}

export type PadStateEvent =
    | { type: "select-grid-pad"; index: number }
    | { type: "deselect-grid-pad"; index: number }
    | { type: "deselect-all-pads" }
    | { type: "update-pads"; position: PadPosition; patch: Partial<Pick<Pad, "color" | "label" | "action">> };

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
            return { ...state, selectedGridIndices: [...state.selectedGridIndices, event.index] };
        case "deselect-grid-pad":
            return { ...state, selectedGridIndices: state.selectedGridIndices.filter((i) => i !== event.index) };
        case "deselect-all-pads":
            return { ...state, selectedGridIndices: [] };
        case "update-pads": {
            const update = (pads: Pad[]) => pads.map((pad) =>
                padPositionKey(pad.position) === padPositionKey(event.position)
                    ? { ...pad, ...event.patch }
                    : pad,
            );
            return event.position.kind === "grid"
                ? { ...state, gridPads: update(state.gridPads) }
                : { ...state, controlPads: update(state.controlPads) };
        }
    }
}

export function getPadAtPosition(state: PadState, position: PadPosition): Pad | undefined {
    const pads = position.kind === "grid" ? state.gridPads : state.controlPads;
    const key = padPositionKey(position);
    return pads.find((pad) => padPositionKey(pad.position) === key);
}

