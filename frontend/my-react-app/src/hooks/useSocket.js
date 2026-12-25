
import { useEffect } from "react";
import { io } from "socket.io-client";

const SOCKET_URL =
    import.meta.env.VITE_SOCKET_URL ||
    import.meta.env.VITE_BACKEND_URL?.replace(/\/$/, "");

export const socket = io(SOCKET_URL, {
    transports: ["websocket"],
    withCredentials: true,
    autoConnect: false,
});
 
export function joinUserRoom(userId) {
    if (!userId) return;
    const join = () => socket.emit("joinUserRoom", String(userId));
    if (socket.connected) {
        join();
    } else {
        socket.once("connect", join);
    }
}
 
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
