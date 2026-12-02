import { useEffect, useRef } from "react";
import { io } from "socket.io-client";

import { SOCKET_URL } from "../config/env";

/**
 * Connects to the QueueLess Socket.IO server and listens for live queue updates.
 *
 * - Authenticates with the JWT stored in localStorage ("token"), exactly like
 *   the dashboards did before this logic was extracted.
 * - Does nothing when `enabled` is false or when there is no saved token.
 * - Always disconnects and removes its listeners on unmount / when disabled.
 * - The latest `onQueueUpdate` / `onConnect` callbacks are always used, but
 *   changing them does NOT reconnect the socket (only `enabled` / `errorLabel` do).
 *
 * @param {object}   options
 * @param {boolean}  [options.enabled=true]  Open the connection only when true.
 * @param {Function} [options.onQueueUpdate] Called with the payload of "queue:update".
 * @param {Function} [options.onConnect]     Called when the socket connects.
 * @param {string}   [options.errorLabel]    Prefix for the console.error on connect_error.
 */
function useQueueSocket({
  enabled = true,
  onQueueUpdate,
  onConnect,
  errorLabel = "Socket connection error:",
} = {}) {
  const onQueueUpdateRef = useRef(onQueueUpdate);
  const onConnectRef = useRef(onConnect);

  // Keep the refs pointing at the latest callbacks (runs before the socket effect).
  useEffect(() => {
    onQueueUpdateRef.current = onQueueUpdate;
    onConnectRef.current = onConnect;
  });

  // Only listen for "connect" when the caller supplied a handler for it.
  const listensForConnect = Boolean(onConnect);

  useEffect(() => {
    if (!enabled) return;

    const token = localStorage.getItem("token");
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
    });

    if (listensForConnect) {
      socket.on("connect", () => {
        if (onConnectRef.current) onConnectRef.current();
      });
    }

    socket.on("queue:update", (data) => {
      if (onQueueUpdateRef.current) onQueueUpdateRef.current(data);
    });

    socket.on("connect_error", (err) => {
      console.error(errorLabel, err.message);
    });

    return () => {
      if (listensForConnect) socket.off("connect");
      socket.off("queue:update");
      socket.off("connect_error");
      socket.disconnect();
    };
  }, [enabled, errorLabel, listensForConnect]);
}

export default useQueueSocket;
