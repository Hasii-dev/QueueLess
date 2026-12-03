import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

import { SOCKET_URL } from "../config/env";

/**
 * Connects to the QueueLess Socket.IO server and listens for live queue updates.
 *
 * - Authenticates with the JWT stored in localStorage ("token"), exactly like
 *   the dashboards did before this logic was extracted.
 * - Does nothing when `enabled` is false or when there is no saved token.
 * - Always disconnects and removes its listeners on unmount / when disabled.
 * - The latest `onQueueUpdate` / `onConnect` / `onReconnect` callbacks are
 *   always used, but changing them does NOT reconnect the socket (only
 *   `enabled` / `errorLabel` do).
 *
 * Additive API (existing callers can ignore it):
 * - Returns `{ status }`, the real connection state of the socket:
 *   "idle" (disabled or no saved token), "connecting", "connected",
 *   "reconnecting" (connection lost, the client is retrying) or
 *   "disconnected" (closed and not retrying).
 * - `onReconnect` runs after the socket connects again following an earlier
 *   successful connection (not on the first connect), so callers can refetch
 *   data they may have missed while offline.
 *
 * @param {object}   options
 * @param {boolean}  [options.enabled=true]  Open the connection only when true.
 * @param {Function} [options.onQueueUpdate] Called with the payload of "queue:update".
 * @param {Function} [options.onConnect]     Called when the socket connects.
 * @param {Function} [options.onReconnect]   Called when the socket reconnects.
 * @param {string}   [options.errorLabel]    Prefix for the console.error on connect_error.
 * @returns {{ status: string }}
 */
function useQueueSocket({
  enabled = true,
  onQueueUpdate,
  onConnect,
  onReconnect,
  errorLabel = "Socket connection error:",
} = {}) {
  const onQueueUpdateRef = useRef(onQueueUpdate);
  const onConnectRef = useRef(onConnect);
  const onReconnectRef = useRef(onReconnect);

  const [status, setStatus] = useState(() =>
    enabled && localStorage.getItem("token") ? "connecting" : "idle",
  );

  // Keep the refs pointing at the latest callbacks (runs before the socket effect).
  useEffect(() => {
    onQueueUpdateRef.current = onQueueUpdate;
    onConnectRef.current = onConnect;
    onReconnectRef.current = onReconnect;
  });

  // Only call the "connect" handler when the caller supplied one.
  const listensForConnect = Boolean(onConnect);

  useEffect(() => {
    if (!enabled) return;

    const token = localStorage.getItem("token");
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
    });

    let hasConnected = false;

    socket.on("connect", () => {
      const isReconnect = hasConnected;
      hasConnected = true;

      setStatus("connected");

      if (listensForConnect && onConnectRef.current) onConnectRef.current();
      if (isReconnect && onReconnectRef.current) onReconnectRef.current();
    });

    socket.on("disconnect", () => {
      // socket.active is true while the client will keep trying to reconnect.
      setStatus(socket.active ? "reconnecting" : "disconnected");
    });

    socket.on("queue:update", (data) => {
      if (onQueueUpdateRef.current) onQueueUpdateRef.current(data);
    });

    socket.on("connect_error", (err) => {
      console.error(errorLabel, err.message);

      if (!socket.active) setStatus("disconnected");
      else setStatus(hasConnected ? "reconnecting" : "connecting");
    });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("queue:update");
      socket.off("connect_error");
      socket.disconnect();
    };
  }, [enabled, errorLabel, listensForConnect]);

  return { status: enabled ? status : "idle" };
}

export default useQueueSocket;
