import { useEffect, useRef, useState } from "react";
import { LaunchpadConnection, LaunchpadEventListeners } from "./useLaunchpad";

export type ConnectionStatus =
    | { kind: "disconnected" }
    | { kind: "connecting"; attempt: number }
    | { kind: "connected" }
    | { kind: "reconnecting"; attempt: number; error?: string };

const RETRY_DELAY_MS = 1000;
const HEARTBEAT_INTERVAL_MS = 500;

function wait(milliseconds: number): Promise<void> {
    return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

export default function useLaunchpadConnection(
    launchpad: LaunchpadConnection,
    listeners: LaunchpadEventListeners,
): ConnectionStatus {
    const listenersRef = useRef(listeners);
    listenersRef.current = listeners;
    const [status, setStatus] = useState<ConnectionStatus>({ kind: "disconnected" });

    useEffect(() => {
        let stopping = false;

        const forwardedListeners: LaunchpadEventListeners = {
            onControlPressed: (index) => listenersRef.current.onControlPressed(index),
            onControlReleased: (index) => listenersRef.current.onControlReleased(index),
            onGridPressed: (x, y) => listenersRef.current.onGridPressed(x, y),
            onGridReleased: (x, y) => listenersRef.current.onGridReleased(x, y),
        };

        async function superviseConnection() {
            let attempt = 0;

            while (!stopping) {
                setStatus(attempt === 0
                    ? { kind: "connecting", attempt }
                    : { kind: "reconnecting", attempt });

                try {
                    const connected = await launchpad.connect();
                    if (stopping) {
                        launchpad.deregisterListeners();
                        await launchpad.disconnect();
                        break;
                    }

                    const isConnectionAlive = connected && await launchpad.isConnected();
                    if (stopping) {
                        launchpad.deregisterListeners();
                        await launchpad.disconnect();
                        break;
                    }

                    if (!isConnectionAlive) {
                        await launchpad.disconnect();
                        attempt += 1;
                        setStatus({ kind: "reconnecting", attempt, error: "Unable to connect to the Launchpad." });
                        await wait(RETRY_DELAY_MS);
                        continue;
                    }

                    await launchpad.registerListeners(forwardedListeners);
                    if (stopping) {
                        launchpad.deregisterListeners();
                        break;
                    }

                    setStatus({ kind: "connected" });
                    let connectionAlive = true;
                    while (!stopping && connectionAlive) {
                        await wait(HEARTBEAT_INTERVAL_MS);
                        if (!stopping) connectionAlive = await launchpad.isConnected();
                    }

                    if (stopping) break;

                    launchpad.deregisterListeners();
                    await launchpad.disconnect();
                    attempt += 1;
                    setStatus({ kind: "reconnecting", attempt, error: "Launchpad connection was lost." });
                    await wait(RETRY_DELAY_MS);
                } catch (error) {
                    if (stopping) break;
                    launchpad.deregisterListeners();
                    await launchpad.disconnect();
                    attempt += 1;
                    setStatus({ kind: "reconnecting", attempt, error: String(error) });
                    await wait(RETRY_DELAY_MS);
                }
            }
        }

        void superviseConnection();
        return () => {
            stopping = true;
            launchpad.deregisterListeners();
            void launchpad.disconnect();
        };
    }, [launchpad]);

    return status;
}
