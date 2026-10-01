// hooks/useSocket.js

import { useEffect } from "react";
import { io } from "socket.io-client";

const SOCKET_URL =
    import.meta.env.VITE_SOCKET_URL ||
    import.meta.env.VITE_BACKEND_URL?.replace(/\/$/, "");

// Singleton socket shared across the whole app
export const socket = io(SOCKET_URL, {
    transports: ["websocket"],
    withCredentials: true,
    autoConnect: true,
});

/**
 * Call this once (e.g. in App.jsx or a top-level layout) after the user logs in.
 * It joins the personal room `user_${userId}` so the backend can emit
 * targeted events only to this user.
 */
export function joinUserRoom(userId) {
    if (!userId) return;
    const join = () => socket.emit("joinUserRoom", String(userId));
    if (socket.connected) {
        join();
    } else {
        socket.once("connect", join);
    }
}

/**
 * useSocket(eventName, callback)
 * Subscribes to a socket event and cleans up on unmount.
 * Returns the shared socket instance.
 */
export default function useSocket(eventName, callback) {
    useEffect(() => {
        if (!eventName || !callback) return;
        socket.on(eventName, callback);
        return () => {
            socket.off(eventName, callback);
        };
    }, [eventName, callback]);

    return socket;
}
