import { useEffect, useReducer } from "react";
import "./App.css";
import "@fontsource-variable/instrument-sans/wdth.css";
import { Pad, PadColor } from "./models/pad";
import useLaunchpad from "./hooks/useLaunchpad";
import useLaunchpadConnection, { ConnectionStatus } from "./hooks/useLaunchpadConnection";
import usePadActions from "./hooks/usePadActions";
import { createInitialPadState, padStateReducer } from "./state/padState";
import PadButton from "./components/PadButton";
import ConfigurePanel from "./views/pad-configure/ConfigurePanel";

function App() {
  const [padState, dispatch] = useReducer(padStateReducer, undefined, createInitialPadState);
  const launchpad = useLaunchpad();
  const padActions = usePadActions(launchpad, padState);
  const connectionStatus = useLaunchpadConnection(launchpad, padActions.listeners);

  useEffect(() => {
    if (connectionStatus.kind !== "connected") padActions.releaseHeldKeybinds();
  }, [connectionStatus.kind, padActions.releaseHeldKeybinds]);

  useEffect(() => {
    if (connectionStatus.kind !== "connected") return;
    for (const pad of [...padState.controlPads, ...padState.gridPads]) {
      const color = padActions.isPressed(pad.position) ? PadColor.YELLOW : pad.color;
      padActions.lightPad(pad.position, color);
    }
  }, [padState.controlPads, padState.gridPads, connectionStatus.kind, padActions]);

  const selectedPads = padState.selectedGridIndices
    .map((index) => padState.gridPads[index])
    .filter((pad): pad is Pad => pad != null);

  function handleConfigUpdate(patch: Partial<Pick<Pad, "color" | "label" | "action">>) {
    if (selectedPads.length === 0) return;
    dispatch({ type: "update-pads", indices: padState.selectedGridIndices, patch });
  }

  function handlePadClick(index: number, event: React.MouseEvent<HTMLButtonElement>) {
    if (event.ctrlKey || event.shiftKey) {
      dispatch({ type: "toggle-grid-pad", index });
    } else {
      dispatch({ type: "select-grid-pad", index });
    }
  }

  return (
    <main className="container">
      <div className="navbar">
        <button className="navbar-button" aria-label="Navigation" />
        <button className="navbar-button" aria-label="Settings" />
      </div>
      <div className="pad-panel">
        <div className="pad-panel-topinfo">
          <h2>Launchpad Mini MK2</h2>
          <p>{connectionStatusText(connectionStatus)}</p>
        </div>
        <div className="pad-container">
          {padState.gridPads.map((pad, index) => (
            <PadButton
              key={index}
              pad={pad}
              selected={padState.selectedGridIndices.includes(index)}
              round={index % 9 === 8}
              onClick={(event) => handlePadClick(index, event)}
            />
          ))}
        </div>
      </div>
      <ConfigurePanel selectedPads={selectedPads} onConfigUpdate={handleConfigUpdate} />
    </main>
  );
}

function connectionStatusText(status: ConnectionStatus): string {
  switch (status.kind) {
    case "connected":
      return "Connected";
    case "connecting":
      return "Connecting";
    case "reconnecting":
      return "Reconnecting";
    case "disconnected":
      return "Disconnected";
  }
}

export default App;
