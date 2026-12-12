import { ActionType } from "../../models/action-type";
import {
    actionTypeToAction,
    KeyChord,
    KeyModifier,
    Pad,
    PadAction,
    PadColor,
    padColorToCssVar,
} from "../../models/pad";

export default function ConfigurePanel({ selectedPad, onConfigUpdate }: {
    selectedPad: Pad | null;
    onConfigUpdate: (patch: Partial<Pick<Pad, "color" | "label" | "action">>) => void;
}) {
    function updateAction(action: PadAction) {
        onConfigUpdate({ action });
    }

    return (
        <div className="configure-panel">
            <h1>Configure Pad</h1>
            {selectedPad ? (
                <>
                    <div>
                        <p>Label</p>
                        <input
                            type="text"
                            value={selectedPad.label}
                            onChange={(event) => onConfigUpdate({ label: event.target.value })}
                        />
                    </div>
                    <div>
                        <p>Input Type</p>
                        <div className="input-types">
                            {(["none", "keybind", "soundboard", "command"] as ActionType[]).map((kind) => (
                                <button
                                    key={kind}
                                    className={selectedPad.action.kind === kind ? "selected" : ""}
                                    onClick={() => updateAction(actionTypeToAction(kind))}
                                >
                                    {kind === "none" ? "None" : kind[0].toUpperCase() + kind.slice(1)}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div>
                        <p>Color</p>
                        <div className="color-options">
                            {Object.values(PadColor).map((color) => {
                                if (color === PadColor.YELLOW) return null;
                                return (
                                    <ColorOption
                                        key={color}
                                        color={color}
                                        selected={selectedPad.color === color}
                                        onClick={() => onConfigUpdate({ color })}
                                    />
                                );
                            })}
                        </div>
                    </div>
                    {selectedPad.action.kind === "keybind" && (
                        <KeybindEditor
                            chord={selectedPad.action.chord}
                            onChange={(chord) => updateAction({ kind: "keybind", chord })}
                        />
                    )}
                    {selectedPad.action.kind === "soundboard" && <p>Soundboard actions are not implemented yet.</p>}
                    {selectedPad.action.kind === "command" && <p>Command actions are not implemented yet.</p>}
                </>
            ) : <p>No pad selected</p>}
        </div>
    );
}

function KeybindEditor({ chord, onChange }: { chord: KeyChord | null; onChange: (chord: KeyChord) => void }) {
    function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
        const key = normalizeKey(event.key);
        if (!key || ["control", "shift", "alt", "meta"].includes(key)) return;
        event.preventDefault();

        const modifiers: KeyModifier[] = [];
        if (event.ctrlKey) modifiers.push("control");
        if (event.shiftKey) modifiers.push("shift");
        if (event.altKey) modifiers.push("alt");
        if (event.metaKey) modifiers.push("meta");
        onChange({ modifiers, key });
    }

    return (
        <div>
            <p>Keybind</p>
            <input
                type="text"
                name="keybind"
                aria-label="Keybind"
                placeholder="Focus and press a key combination"
                value={chord ? [...chord.modifiers, chord.key].map(formatKey).join(" + ") : ""}
                onKeyDown={handleKeyDown}
                onChange={() => undefined}
            />
        </div>
    );
}

function normalizeKey(key: string): string | null {
    if (key === " ") return "space";
    if (key.startsWith("Arrow")) return key.slice("Arrow".length).toLowerCase();
    if (key.length === 1) return key.toLowerCase();
    const normalized = key.toLowerCase();
    if (["control", "shift", "alt", "meta", "capslock", "dead", "unidentified"].includes(normalized)) return null;
    return normalized;
}

function formatKey(key: string): string {
    const labels: Record<string, string> = {
        control: "Ctrl",
        shift: "Shift",
        alt: "Alt",
        meta: "Meta",
        space: "Space",
        escape: "Esc",
        enter: "Enter",
        backspace: "Backspace",
        delete: "Delete",
        up: "↑",
        down: "↓",
        left: "←",
        right: "→",
    };
    return labels[key] ?? (key.length === 1 ? key.toUpperCase() : key);
}

function ColorOption({ color, selected, onClick }: { color: PadColor; selected: boolean; onClick: () => void }) {
    return (
        <button
            className={`color-option ${selected ? "selected" : ""}`}
            style={{ backgroundColor: padColorToCssVar(color) }}
            aria-label={`Set pad color to ${color}`}
            onClick={onClick}
        />
    );
}
