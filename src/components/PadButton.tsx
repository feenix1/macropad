import { Pad, padColorToCssVar } from "../models/pad";

export default function PadButton({ pad, selected, round, onClick }: {
    pad: Pad;
    selected: boolean;
    round: boolean;
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
}) {
    const className = `pad-button ${selected ? "selected " : ""}${round ? "round" : ""}`;
    return (
        <button className={className} style={{ backgroundColor: padColorToCssVar(pad.color) }} onClick={onClick}>
            {pad.label}
        </button>
    );
}
